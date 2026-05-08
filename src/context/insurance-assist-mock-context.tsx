"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { ClaimFeedbackIssue, InsuranceAssistTask, TimelineEvent } from "@/domain/types";
import {
  insuranceAssistTasks,
  getInsuranceTask,
} from "@/data/insurance-assist";
import type { InsuranceAssistMockOverlay } from "@/lib/insurance-assist-validation";
import { EMPTY_INSURANCE_OVERLAY } from "@/lib/insurance-assist-validation";
import { buildEffectiveInsuranceAssistTask } from "@/lib/insurance-assist-pipeline";

const STORAGE_KEY = "clinicbridge_insurance_assist_mock_v1";

interface PersistedState {
  overlays: Record<string, InsuranceAssistMockOverlay>;
  appendedFeedback: Record<string, ClaimFeedbackIssue[]>;
  extraTimeline: Record<string, TimelineEvent[]>;
}

function emptyPersisted(): PersistedState {
  return { overlays: {}, appendedFeedback: {}, extraTimeline: {} };
}

/** Demo defaults merged when no persisted overlay exists for a task id. */
const SEED_OVERLAYS: Record<string, InsuranceAssistMockOverlay> = {
  ins_008: {
    ...EMPTY_INSURANCE_OVERLAY,
    portalFillApproved: true,
    portalFilled: true,
  },
};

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

function normalizeOverlay(raw?: Partial<InsuranceAssistMockOverlay>): InsuranceAssistMockOverlay {
  return {
    reviewedPortalFieldKeys: raw?.reviewedPortalFieldKeys ?? EMPTY_INSURANCE_OVERLAY.reviewedPortalFieldKeys,
    portalFillApproved: raw?.portalFillApproved ?? EMPTY_INSURANCE_OVERLAY.portalFillApproved,
    portalFilled: raw?.portalFilled ?? EMPTY_INSURANCE_OVERLAY.portalFilled,
    confirmationNumber: raw?.confirmationNumber,
    needsCorrection: raw?.needsCorrection ?? EMPTY_INSURANCE_OVERLAY.needsCorrection,
    markedCompleted: raw?.markedCompleted ?? EMPTY_INSURANCE_OVERLAY.markedCompleted,
  };
}

function overlayFor(id: string, overlays: Record<string, InsuranceAssistMockOverlay>): InsuranceAssistMockOverlay {
  const seed = SEED_OVERLAYS[id];
  const stored = overlays[id];
  if (stored) return normalizeOverlay(stored);
  if (seed) return normalizeOverlay(seed);
  return normalizeOverlay(undefined);
}

interface InsuranceAssistMockContextValue {
  mergedTasks: InsuranceAssistTask[];
  getMergedTask: (id: string) => InsuranceAssistTask | undefined;
  getOverlay: (id: string) => InsuranceAssistMockOverlay;
  markPortalFieldReviewed: (taskId: string, fieldKey: string) => void;
  approvePortalFill: (taskId: string, approved: boolean) => void;
  markPortalFilled: (taskId: string) => void;
  recordConfirmationNumber: (taskId: string, confirmation: string) => void;
  attachFeedback: (taskId: string, issue: ClaimFeedbackIssue) => void;
  markNeedsCorrection: (taskId: string) => void;
  completeTask: (taskId: string) => void;
  resetInsuranceAssistDemo: () => void;
}

const InsuranceAssistMockContext = createContext<InsuranceAssistMockContextValue | null>(null);

export function InsuranceAssistMockProvider({ children }: { children: React.ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedState>(emptyPersisted);

  useEffect(() => {
    setPersisted(loadPersisted());
  }, []);

  const syncPersist = useCallback((next: PersistedState) => {
    setPersisted(next);
    if (typeof window !== "undefined") {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  }, []);

  const getOverlay = useCallback(
    (id: string) => overlayFor(id, persisted.overlays),
    [persisted.overlays],
  );

  const getMergedTask = useCallback(
    (id: string) => {
      const base = getInsuranceTask(id);
      if (!base) return undefined;
      const ov = overlayFor(id, persisted.overlays);
      const fb = persisted.appendedFeedback[id] ?? [];
      const tl = persisted.extraTimeline[id] ?? [];
      return buildEffectiveInsuranceAssistTask(base, ov, fb, tl);
    },
    [persisted],
  );

  const mergedTasks = useMemo(() => {
    return insuranceAssistTasks.map((base) => {
      const ov = overlayFor(base.id, persisted.overlays);
      const fb = persisted.appendedFeedback[base.id] ?? [];
      const tl = persisted.extraTimeline[base.id] ?? [];
      return buildEffectiveInsuranceAssistTask(base, ov, fb, tl);
    });
  }, [persisted]);

  const markPortalFieldReviewed = useCallback((taskId: string, fieldKey: string) => {
    setPersisted((prev) => {
      const curOv = overlayFor(taskId, prev.overlays);
      const ev: TimelineEvent = {
        id: `ins_mock_${taskId}_${Date.now()}`,
        taskId,
        at: new Date().toISOString(),
        actor: "Clinic user",
        channel: "clinic_user",
        title: "Portal intake field marked reviewed",
        detail: fieldKey,
      };
      const next: PersistedState = {
        ...prev,
        overlays: {
          ...prev.overlays,
          [taskId]: {
            ...curOv,
            reviewedPortalFieldKeys: Array.from(new Set([...curOv.reviewedPortalFieldKeys, fieldKey])),
          },
        },
        extraTimeline: {
          ...prev.extraTimeline,
          [taskId]: [...(prev.extraTimeline[taskId] ?? []), ev],
        },
      };
      if (typeof window !== "undefined") {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const approvePortalFill = useCallback((taskId: string, approved: boolean) => {
    setPersisted((prev) => {
      const curOv = overlayFor(taskId, prev.overlays);
      const ev: TimelineEvent = {
        id: `ins_mock_${taskId}_${Date.now()}`,
        taskId,
        at: new Date().toISOString(),
        actor: "Clinic user",
        channel: "clinic_user",
        title: approved ? "Portal autofill preview approved" : "Portal autofill approval cleared",
      };
      const next: PersistedState = {
        ...prev,
        overlays: {
          ...prev.overlays,
          [taskId]: { ...curOv, portalFillApproved: approved },
        },
        extraTimeline: {
          ...prev.extraTimeline,
          [taskId]: [...(prev.extraTimeline[taskId] ?? []), ev],
        },
      };
      if (typeof window !== "undefined") {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const markPortalFilled = useCallback((taskId: string) => {
    setPersisted((prev) => {
      const curOv = overlayFor(taskId, prev.overlays);
      const ev: TimelineEvent = {
        id: `ins_mock_${taskId}_${Date.now()}`,
        taskId,
        at: new Date().toISOString(),
        actor: "Clinic user",
        channel: "clinic_user",
        title: "Marked portal filled (demo)",
      };
      const next: PersistedState = {
        ...prev,
        overlays: {
          ...prev.overlays,
          [taskId]: { ...curOv, portalFilled: true },
        },
        extraTimeline: {
          ...prev.extraTimeline,
          [taskId]: [...(prev.extraTimeline[taskId] ?? []), ev],
        },
      };
      if (typeof window !== "undefined") {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const recordConfirmationNumber = useCallback((taskId: string, confirmation: string) => {
    const trimmed = confirmation.trim();
    setPersisted((prev) => {
      const curOv = overlayFor(taskId, prev.overlays);
      const ev: TimelineEvent = {
        id: `ins_mock_${taskId}_${Date.now()}`,
        taskId,
        at: new Date().toISOString(),
        actor: "Clinic user",
        channel: "clinic_user",
        title: "Recorded confirmation / reference number",
        detail: trimmed,
      };
      const next: PersistedState = {
        ...prev,
        overlays: {
          ...prev.overlays,
          [taskId]: { ...curOv, confirmationNumber: trimmed },
        },
        extraTimeline: {
          ...prev.extraTimeline,
          [taskId]: [...(prev.extraTimeline[taskId] ?? []), ev],
        },
      };
      if (typeof window !== "undefined") {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const attachFeedback = useCallback((taskId: string, issue: ClaimFeedbackIssue) => {
    setPersisted((prev) => {
      const curOv = overlayFor(taskId, prev.overlays);
      const ev: TimelineEvent = {
        id: `ins_mock_${taskId}_${Date.now()}`,
        taskId,
        at: new Date().toISOString(),
        actor: "Clinic user",
        channel: "clinic_user",
        title: "Carrier feedback recorded — correction suggested",
        detail: `${issue.code}: ${issue.description}`,
      };
      const next: PersistedState = {
        ...prev,
        appendedFeedback: {
          ...prev.appendedFeedback,
          [taskId]: [...(prev.appendedFeedback[taskId] ?? []), issue],
        },
        overlays: {
          ...prev.overlays,
          [taskId]: { ...curOv, needsCorrection: true },
        },
        extraTimeline: {
          ...prev.extraTimeline,
          [taskId]: [...(prev.extraTimeline[taskId] ?? []), ev],
        },
      };
      if (typeof window !== "undefined") {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const markNeedsCorrection = useCallback((taskId: string) => {
    setPersisted((prev) => {
      const curOv = overlayFor(taskId, prev.overlays);
      const ev: TimelineEvent = {
        id: `ins_mock_${taskId}_${Date.now()}`,
        taskId,
        at: new Date().toISOString(),
        actor: "Clinic user",
        channel: "clinic_user",
        title: "Marked needs correction",
      };
      const next: PersistedState = {
        ...prev,
        overlays: {
          ...prev.overlays,
          [taskId]: { ...curOv, needsCorrection: true },
        },
        extraTimeline: {
          ...prev.extraTimeline,
          [taskId]: [...(prev.extraTimeline[taskId] ?? []), ev],
        },
      };
      if (typeof window !== "undefined") {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const completeTask = useCallback((taskId: string) => {
    setPersisted((prev) => {
      const curOv = overlayFor(taskId, prev.overlays);
      const ev: TimelineEvent = {
        id: `ins_mock_${taskId}_${Date.now()}`,
        taskId,
        at: new Date().toISOString(),
        actor: "Clinic user",
        channel: "clinic_user",
        title: "Insurance assist task completed (demo)",
      };
      const next: PersistedState = {
        ...prev,
        overlays: {
          ...prev.overlays,
          [taskId]: { ...curOv, markedCompleted: true },
        },
        extraTimeline: {
          ...prev.extraTimeline,
          [taskId]: [...(prev.extraTimeline[taskId] ?? []), ev],
        },
      };
      if (typeof window !== "undefined") {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const resetInsuranceAssistDemo = useCallback(() => {
    syncPersist(emptyPersisted());
  }, [syncPersist]);

  const value = useMemo<InsuranceAssistMockContextValue>(
    () => ({
      mergedTasks,
      getMergedTask,
      getOverlay,
      markPortalFieldReviewed,
      approvePortalFill,
      markPortalFilled,
      recordConfirmationNumber,
      attachFeedback,
      markNeedsCorrection,
      completeTask,
      resetInsuranceAssistDemo,
    }),
    [
      mergedTasks,
      getMergedTask,
      getOverlay,
      markPortalFieldReviewed,
      approvePortalFill,
      markPortalFilled,
      recordConfirmationNumber,
      attachFeedback,
      markNeedsCorrection,
      completeTask,
      resetInsuranceAssistDemo,
    ],
  );

  return (
    <InsuranceAssistMockContext.Provider value={value}>{children}</InsuranceAssistMockContext.Provider>
  );
}

export function useInsuranceAssistMock() {
  const ctx = useContext(InsuranceAssistMockContext);
  if (!ctx) throw new Error("useInsuranceAssistMock must be used within InsuranceAssistMockProvider");
  return ctx;
}
