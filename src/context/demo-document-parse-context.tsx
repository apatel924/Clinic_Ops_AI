"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { DocumentRecord, LabOrderAutomation } from "@/domain/types";
import { documentRecords as seedDocuments } from "@/data/documents";
import { labOrderAutomations as seedLabOrders, getLabOrder } from "@/data/lab-orders";
import type { ParsedDocumentAutomationResult } from "@/lib/document-template-automation";

const STORAGE_KEY = "clinicbridge_demo_document_parse_v1";

interface UploadedPlaceholder {
  id: string;
  fileName: string;
  receivedAt: string;
}

interface PersistedShape {
  documents: DocumentRecord[];
  labOrders: LabOrderAutomation[];
  bundles: Record<string, ParsedDocumentAutomationResult>;
  uploads: UploadedPlaceholder[];
}

function emptyPersisted(): PersistedShape {
  return { documents: [], labOrders: [], bundles: {}, uploads: [] };
}

function loadPersisted(): PersistedShape {
  if (typeof window === "undefined") return emptyPersisted();
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyPersisted();
    return JSON.parse(raw) as PersistedShape;
  } catch {
    return emptyPersisted();
  }
}

interface DemoDocumentParseContextValue {
  mergedDocuments: DocumentRecord[];
  mergedLabOrders: LabOrderAutomation[];
  bundlesByDocumentId: Record<string, ParsedDocumentAutomationResult>;
  uploadedPlaceholders: UploadedPlaceholder[];
  getLabOrderMerged: (id: string) => LabOrderAutomation | undefined;
  commitParsedDemoResult: (result: ParsedDocumentAutomationResult) => void;
  registerUploadedPlaceholder: (fileName: string) => void;
  resetDemoDocuments: () => void;
}

const DemoDocumentParseContext = createContext<DemoDocumentParseContextValue | null>(null);

export function DemoDocumentParseProvider({ children }: { children: React.ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedShape>(emptyPersisted);

  useEffect(() => {
    setPersisted(loadPersisted());
  }, []);

  const mergedDocuments = useMemo(() => {
    const merged = [...persisted.documents, ...seedDocuments];
    merged.sort((a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime());
    return merged;
  }, [persisted.documents]);

  const mergedLabOrders = useMemo(() => [...persisted.labOrders, ...seedLabOrders], [persisted.labOrders]);

  const getLabOrderMerged = useCallback(
    (id: string) => persisted.labOrders.find((o) => o.id === id) ?? getLabOrder(id),
    [persisted.labOrders],
  );

  const commitParsedDemoResult = useCallback((result: ParsedDocumentAutomationResult) => {
    setPersisted((prev) => {
      const next: PersistedShape = {
        documents: [result.document, ...prev.documents],
        labOrders: [result.labOrder, ...prev.labOrders],
        bundles: { ...prev.bundles, [result.document.id]: result },
        uploads: prev.uploads,
      };
      if (typeof window !== "undefined") {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const registerUploadedPlaceholder = useCallback((fileName: string) => {
    const row: UploadedPlaceholder = {
      id: `upl_${Date.now()}`,
      fileName,
      receivedAt: new Date().toISOString(),
    };
    setPersisted((prev) => {
      const next: PersistedShape = {
        ...prev,
        uploads: [row, ...prev.uploads],
      };
      if (typeof window !== "undefined") {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const resetDemoDocuments = useCallback(() => {
    const next = emptyPersisted();
    setPersisted(next);
    if (typeof window !== "undefined") {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  }, []);

  const value = useMemo<DemoDocumentParseContextValue>(
    () => ({
      mergedDocuments,
      mergedLabOrders,
      bundlesByDocumentId: persisted.bundles,
      uploadedPlaceholders: persisted.uploads,
      getLabOrderMerged,
      commitParsedDemoResult,
      registerUploadedPlaceholder,
      resetDemoDocuments,
    }),
    [
      mergedDocuments,
      mergedLabOrders,
      persisted.bundles,
      persisted.uploads,
      getLabOrderMerged,
      commitParsedDemoResult,
      registerUploadedPlaceholder,
      resetDemoDocuments,
    ],
  );

  return (
    <DemoDocumentParseContext.Provider value={value}>{children}</DemoDocumentParseContext.Provider>
  );
}

export function useDemoDocumentParse() {
  const ctx = useContext(DemoDocumentParseContext);
  if (!ctx) throw new Error("useDemoDocumentParse must be used within DemoDocumentParseProvider");
  return ctx;
}
