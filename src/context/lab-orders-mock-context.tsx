"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { LabOrderAutomation, RedoRemakeTask, RedoReason, TimelineEvent } from "@/domain/types";
import { getLabOrder } from "@/data/lab-orders";
import { useDemoDocumentParse } from "@/context/demo-document-parse-context";
import { redoRemakeTasks as seedRedos } from "@/data/redos";
import {
  EMPTY_LAB_OVERLAY,
  type LabOrderMockOverlay,
} from "@/lib/lab-order-validation";

const STORAGE_KEY = "clinicbridge_lab_orders_mock_v1";

export interface PersistedLabOrderPatch {
  overlay: LabOrderMockOverlay;
  extraTimeline: TimelineEvent[];
}

interface PersistedState {
  orderPatches: Record<string, PersistedLabOrderPatch>;
  extraRedos: RedoRemakeTask[];
}

function emptyPersisted(): PersistedState {
  return { orderPatches: {}, extraRedos: [] };
}

function loadPersisted(): PersistedState {
  if (typeof window === "undefined") return emptyPersisted();
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyPersisted();
    return JSON.parse(raw) as PersistedState;
  } catch {
    return emptyPersisted();
  }
}

function normalizeOverlay(raw?: Partial<LabOrderMockOverlay>): LabOrderMockOverlay {
  return {
    reviewedExtractedFieldKeys: raw?.reviewedExtractedFieldKeys ?? EMPTY_LAB_OVERLAY.reviewedExtractedFieldKeys,
    portalFillApproved: raw?.portalFillApproved ?? EMPTY_LAB_OVERLAY.portalFillApproved,
    markedSubmittedToLab: raw?.markedSubmittedToLab ?? EMPTY_LAB_OVERLAY.markedSubmittedToLab,
    markedLabConfirmationReceived:
      raw?.markedLabConfirmationReceived ?? EMPTY_LAB_OVERLAY.markedLabConfirmationReceived,
    markedReceivedByClinic: raw?.markedReceivedByClinic ?? EMPTY_LAB_OVERLAY.markedReceivedByClinic,
    markedReadyForPickup: raw?.markedReadyForPickup ?? EMPTY_LAB_OVERLAY.markedReadyForPickup,
    mockSubmittedAtIso: raw?.mockSubmittedAtIso,
    mockLabConfirmationNumber: raw?.mockLabConfirmationNumber,
  };
}

interface LabOrdersMockContextValue {
  getPatch: (orderId: string) => PersistedLabOrderPatch;
  /** Reviewer cleared low-confidence flag for extracted field key. */
  markExtractedFieldReviewed: (orderId: string, fieldKey: string) => void;
  setPortalFillApproved: (orderId: string, approved: boolean) => void;
  markSubmittedToLab: (orderId: string) => void;
  markLabConfirmationReceived: (orderId: string) => void;
  markReceivedByClinic: (orderId: string) => void;
  markReadyForPickup: (orderId: string) => void;
  createRedoFromOrder: (originalLabOrderId: string, reason?: RedoReason) => string | null;
  resetDemoState: () => void;
  allRedos: RedoRemakeTask[];
}

const LabOrdersMockContext = createContext<LabOrdersMockContextValue | null>(null);

export function LabOrdersMockProvider({ children }: { children: React.ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedState>(emptyPersisted);
  const { getLabOrderMerged } = useDemoDocumentParse();

  useEffect(() => {
    setPersisted(loadPersisted());
  }, []);

  const persist = useCallback((next: PersistedState) => {
    setPersisted(next);
    if (typeof window !== "undefined") {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  }, []);

  const getPatch = useCallback(
    (orderId: string): PersistedLabOrderPatch => {
      const p = persisted.orderPatches[orderId];
      return {
        overlay: normalizeOverlay(p?.overlay),
        extraTimeline: p?.extraTimeline ?? [],
      };
    },
    [persisted.orderPatches],
  );

  const patchOrder = useCallback(
    (orderId: string, fn: (prev: PersistedLabOrderPatch) => PersistedLabOrderPatch) => {
      persist({
        ...persisted,
        orderPatches: {
          ...persisted.orderPatches,
          [orderId]: fn(getPatch(orderId)),
        },
      });
    },
    [persist, persisted, getPatch],
  );

  const appendTimeline = useCallback(
    (orderId: string, title: string, detail?: string) => {
      const ev: TimelineEvent = {
        id: `mock_${orderId}_${Date.now()}`,
        taskId: orderId,
        at: new Date().toISOString(),
        actor: "Clinic user",
        channel: "clinic_user",
        title,
        detail,
      };
      patchOrder(orderId, (prev) => ({
        ...prev,
        extraTimeline: [...prev.extraTimeline, ev],
      }));
    },
    [patchOrder],
  );

  const markExtractedFieldReviewed = useCallback(
    (orderId: string, fieldKey: string) => {
      patchOrder(orderId, (prev) => ({
        ...prev,
        overlay: {
          ...prev.overlay,
          reviewedExtractedFieldKeys: Array.from(
            new Set([...prev.overlay.reviewedExtractedFieldKeys, fieldKey]),
          ),
        },
      }));
      appendTimeline(orderId, "Extracted field marked reviewed", fieldKey);
    },
    [patchOrder, appendTimeline],
  );

  const setPortalFillApproved = useCallback(
    (orderId: string, approved: boolean) => {
      patchOrder(orderId, (prev) => ({
        ...prev,
        overlay: { ...prev.overlay, portalFillApproved: approved },
      }));
      appendTimeline(
        orderId,
        approved ? "Lab portal fill approved" : "Lab portal fill approval cleared",
      );
    },
    [patchOrder, appendTimeline],
  );

  const markSubmittedToLab = useCallback(
    (orderId: string) => {
      const ts = new Date().toISOString();
      patchOrder(orderId, (prev) => ({
        ...prev,
        overlay: {
          ...prev.overlay,
          markedSubmittedToLab: true,
          mockSubmittedAtIso: prev.overlay.mockSubmittedAtIso ?? ts,
        },
      }));
      appendTimeline(orderId, "Marked submitted to lab (demo)");
    },
    [patchOrder, appendTimeline],
  );

  const markLabConfirmationReceived = useCallback(
    (orderId: string) => {
      patchOrder(orderId, (prev) => ({
        ...prev,
        overlay: {
          ...prev.overlay,
          markedLabConfirmationReceived: true,
          mockLabConfirmationNumber:
            prev.overlay.mockLabConfirmationNumber ?? `DEMO-CONF-${orderId}`,
        },
      }));
      appendTimeline(orderId, "Lab confirmation received (demo)");
    },
    [patchOrder, appendTimeline],
  );

  const markReceivedByClinic = useCallback(
    (orderId: string) => {
      patchOrder(orderId, (prev) => ({
        ...prev,
        overlay: { ...prev.overlay, markedReceivedByClinic: true },
      }));
      appendTimeline(orderId, "Marked received by clinic (demo)");
    },
    [patchOrder, appendTimeline],
  );

  const markReadyForPickup = useCallback(
    (orderId: string) => {
      patchOrder(orderId, (prev) => ({
        ...prev,
        overlay: { ...prev.overlay, markedReadyForPickup: true },
      }));
      appendTimeline(orderId, "Marked ready for patient pickup (demo)");
    },
    [patchOrder, appendTimeline],
  );

  const createRedoFromOrder = useCallback(
    (originalLabOrderId: string, reason: RedoReason = "patient_adaptation") => {
      const orig: LabOrderAutomation | undefined =
        getLabOrderMerged(originalLabOrderId) ?? getLabOrder(originalLabOrderId);
      if (!orig) return null;

      const id = `redo_local_${Date.now()}`;
      const redo: RedoRemakeTask = {
        id,
        kind: "lab_redo",
        title: `Redo — linked to ${originalLabOrderId}`,
        patientRef: orig.patientRef,
        status: "queued",
        priority: "normal",
        ownerInitials: "JM",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        tags: ["redo", "demo-local"],
        validationIssues: [],
        originalLabOrderId,
        reason,
        labCoversCost: false,
        remakeNumber: 1,
        timeline: [
          {
            id: `${id}_t1`,
            taskId: id,
            at: new Date().toISOString(),
            actor: "Clinic user",
            channel: "clinic_user",
            title: "Redo created from lab order (demo)",
            detail: originalLabOrderId,
          },
        ],
      };

      setPersisted((prev) => {
        const next = { ...prev, extraRedos: [...prev.extraRedos, redo] };
        if (typeof window !== "undefined") {
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        }
        return next;
      });
      return id;
    },
    [getLabOrderMerged],
  );

  const resetDemoState = useCallback(() => {
    persist(emptyPersisted());
  }, [persist]);

  const allRedos = useMemo(
    () => [...seedRedos, ...persisted.extraRedos],
    [persisted.extraRedos],
  );

  const value = useMemo<LabOrdersMockContextValue>(
    () => ({
      getPatch,
      markExtractedFieldReviewed,
      setPortalFillApproved,
      markSubmittedToLab,
      markLabConfirmationReceived,
      markReceivedByClinic,
      markReadyForPickup,
      createRedoFromOrder,
      resetDemoState,
      allRedos,
    }),
    [
      getPatch,
      markExtractedFieldReviewed,
      setPortalFillApproved,
      markSubmittedToLab,
      markLabConfirmationReceived,
      markReceivedByClinic,
      markReadyForPickup,
      createRedoFromOrder,
      resetDemoState,
      allRedos,
    ],
  );

  return (
    <LabOrdersMockContext.Provider value={value}>{children}</LabOrdersMockContext.Provider>
  );
}

export function useLabOrdersMock() {
  const ctx = useContext(LabOrdersMockContext);
  if (!ctx) throw new Error("useLabOrdersMock must be used within LabOrdersMockProvider");
  return ctx;
}
