import type {
  DocumentRecord,
  DocumentTemplate,
  ExtractedField,
  LabExtractedOrderField,
  LabOrderAutomation,
  LensType,
  PatientReference,
  ValidationIssue,
} from "@/domain/types";
import { findPatientByExternalCrmId, getPatientRef } from "@/data/patients";
import { validateLabOrderAutomation, EMPTY_LAB_OVERLAY } from "@/lib/lab-order-validation";

/** Deterministic synthetic “PDF text” for the demo — no file I/O. */
export const DEMO_WINK_ORDER_EXPORT_TEXT = `
WINK LAB ORDER EXPORT v1
========================
CRM Order Ref: CRM-LAB-DEMO-PARSE-001
Patient ID: WINK-48211
Location: YYC-NW

PRESCRIPTION (distance)
Sphere Cylinder Axis Add
OD -2.50 -0.75 180 —
OS -2.25 -0.50 175 —
PD binocular mm: 62
Corridor preference note: shorter corridor preferred

FRAME / LENS
Frame SKU: OAK-OX8156-04
Frame Description: Oakley OX8156 Holbrook RX, Satin Black, 54-18
Lens Type: progressive
Coatings: AR, UV

MEASUREMENTS
Fitting height mm: 17.5
Bridge mm: 18
Segment height mm: 16
`.trim();

export type ParsedFieldStatus = "accepted" | "needs_review" | "missing";

export interface TemplateDetectionResult {
  template: DocumentTemplate | null;
  confidence: number;
  reason: string;
}

/** Raw extraction row before normalization into CRM/lab fields. */
export interface ExtractedTemplateField {
  key: string;
  label: string;
  value: string;
  confidence: number;
  /** Logical region of the synthetic PDF text (for reviewer UI). */
  sourceSection: string;
}

export interface NormalizedWinkOrderFields {
  patientCrmId: string;
  crmOrderReference: string;
  frameSku: string;
  frameDescription: string;
  lensType: LensType;
  lensCoatings: string[];
  rxOd: { sphere: number; cylinder: number; axis: number; add?: number };
  rxOs: { sphere: number; cylinder: number; axis: number; add?: number };
  pd?: number;
  fittingHeightMm?: number;
  segmentHeightMm?: number;
  bridgeMm?: number;
  corridorNote?: string;
}

export interface DocumentParsedFieldRow {
  key: string;
  label: string;
  value: string;
  confidence: number;
  sourceSection: string;
  status: ParsedFieldStatus;
}

export interface ParsedDocumentAutomationResult {
  document: DocumentRecord;
  labOrder: LabOrderAutomation;
  displayFields: DocumentParsedFieldRow[];
  validationIssues: ValidationIssue[];
}

function lineValue(text: string, label: string): string {
  const lines = text.split(/\r?\n/);
  const prefix = `${label}:`;
  const hit = lines.find((l) => l.trimStart().startsWith(prefix));
  if (!hit) return "";
  return hit.slice(hit.indexOf(":") + 1).trim();
}

function rxTriplet(line: string): { sphere: number; cylinder: number; axis: number; add?: number } | null {
  const parts = line.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 3) return null;
  const sphere = parseFloat(parts[0]);
  const cylinder = parseFloat(parts[1]);
  const axis = parseInt(parts[2], 10);
  const add = parts[3] && parts[3] !== "—" ? parseFloat(parts[3]) : undefined;
  if ([sphere, cylinder, axis].some((n) => Number.isNaN(n))) return null;
  return { sphere, cylinder, axis, add };
}

/**
 * Deterministic template routing: scans synthetic text for known export markers.
 */
export function detectTemplateFromText(
  text: string,
  templates: DocumentTemplate[],
): TemplateDetectionResult {
  const normalized = text.trim();
  if (normalized.includes("WINK LAB ORDER EXPORT v1")) {
    const template = templates.find((t) => t.code === "WINK_ORDER_V1") ?? null;
    return {
      template,
      confidence: template ? 1 : 0,
      reason: template
        ? "Header marker WINK LAB ORDER EXPORT v1 matched WINK_ORDER_V1"
        : "Marker found but WINK_ORDER_V1 template missing from catalog",
    };
  }
  return { template: null, confidence: 0, reason: "No WINK_ORDER_V1 header marker in text" };
}

/**
 * Deterministic field extraction — regex/anchor simulation without real PDF parsing.
 */
export function extractFieldsFromTemplate(text: string, template: DocumentTemplate): ExtractedTemplateField[] {
  void template;
  const odLine =
    text.split(/\r?\n/).find((l) => l.trimStart().startsWith("OD "))?.trim() ?? "";
  const osLine =
    text.split(/\r?\n/).find((l) => l.trimStart().startsWith("OS "))?.trim() ?? "";

  const od = rxTriplet(odLine.replace(/^OD\s+/, ""));
  const os = rxTriplet(osLine.replace(/^OS\s+/, ""));

  const patientId = lineValue(text, "Patient ID");
  const crmOrder = lineValue(text, "CRM Order Ref");
  const frameSku = lineValue(text, "Frame SKU");
  const frameDesc = lineValue(text, "Frame Description");
  const lensTypeRaw = lineValue(text, "Lens Type");
  const coatingsRaw = lineValue(text, "Coatings");
  const pdRaw = lineValue(text, "PD binocular mm");
  const fhRaw = lineValue(text, "Fitting height mm");
  const bridgeRaw = lineValue(text, "Bridge mm");
  const segRaw = lineValue(text, "Segment height mm");
  const corridorRaw = lineValue(text, "Corridor preference note");

  const fields: ExtractedTemplateField[] = [
    {
      key: "patientReference",
      label: "Patient reference (CRM ID)",
      value: patientId,
      confidence: patientId ? 0.99 : 0,
      sourceSection: "Header",
    },
    {
      key: "crmOrderReference",
      label: "CRM order reference",
      value: crmOrder,
      confidence: crmOrder ? 0.98 : 0,
      sourceSection: "Header",
    },
    {
      key: "rx_od",
      label: "Rx OD (sphere cyl axis)",
      value: od ? `${od.sphere} ${od.cylinder} ${od.axis}` : "",
      confidence: od ? 0.96 : 0,
      sourceSection: "Prescription table",
    },
    {
      key: "rx_os",
      label: "Rx OS (sphere cyl axis)",
      value: os ? `${os.sphere} ${os.cylinder} ${os.axis}` : "",
      confidence: os ? 0.96 : 0,
      sourceSection: "Prescription table",
    },
    {
      key: "pd",
      label: "Binocular PD (mm)",
      value: pdRaw,
      confidence: pdRaw ? 0.94 : 0,
      sourceSection: "Prescription table",
    },
    {
      key: "frameSku",
      label: "Frame SKU",
      value: frameSku,
      confidence: frameSku ? 0.97 : 0,
      sourceSection: "Frame / lens",
    },
    {
      key: "frameDescription",
      label: "Frame description",
      value: frameDesc,
      confidence: frameDesc ? 0.95 : 0,
      sourceSection: "Frame / lens",
    },
    {
      key: "lensType",
      label: "Lens type",
      value: lensTypeRaw,
      confidence: lensTypeRaw ? 0.93 : 0,
      sourceSection: "Frame / lens",
    },
    {
      key: "coatings",
      label: "Lens coatings",
      value: coatingsRaw,
      confidence: coatingsRaw ? 0.9 : 0,
      sourceSection: "Frame / lens",
    },
    {
      key: "fittingHeightMm",
      label: "Fitting height (mm)",
      value: fhRaw,
      confidence: fhRaw ? 0.92 : 0,
      sourceSection: "Measurements",
    },
    {
      key: "bridgeMm",
      label: "Bridge (mm)",
      value: bridgeRaw,
      confidence: bridgeRaw ? 0.89 : 0,
      sourceSection: "Measurements",
    },
    {
      key: "segmentHeightMm",
      label: "Segment height (mm)",
      value: segRaw,
      confidence: segRaw ? 0.88 : 0,
      sourceSection: "Measurements",
    },
    {
      key: "corridorNote",
      label: "Corridor / design note",
      value: corridorRaw,
      confidence: corridorRaw ? 0.72 : 0,
      sourceSection: "Prescription notes",
    },
  ];

  return fields;
}

/** Maps raw extraction keys to typed fields used for lab automation. */
export function normalizeWinkOrderFields(
  extracted: ExtractedTemplateField[],
): NormalizedWinkOrderFields {
  const map = Object.fromEntries(extracted.map((e) => [e.key, e.value])) as Record<string, string>;

  const lensRaw = (map.lensType ?? "").toLowerCase();
  const lensType: LensType =
    lensRaw.includes("progressive")
      ? "progressive"
      : lensRaw.includes("bifocal")
        ? "bifocal"
        : lensRaw.includes("office")
          ? "office"
          : lensRaw.includes("sun")
            ? "sun"
            : "single_vision";

  const coatings = (map.coatings ?? "")
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const parseRx = (key: "rx_od" | "rx_os") => {
    const raw = map[key] ?? "";
    const parts = raw.split(/\s+/).filter(Boolean);
    return {
      sphere: parseFloat(parts[0] ?? "0"),
      cylinder: parseFloat(parts[1] ?? "0"),
      axis: parseInt(parts[2] ?? "0", 10),
    };
  };

  const od = parseRx("rx_od");
  const os = parseRx("rx_os");
  const pd = map.pd ? parseFloat(map.pd) : undefined;
  const fh = map.fittingHeightMm ? parseFloat(map.fittingHeightMm) : undefined;
  const bridge = map.bridgeMm ? parseFloat(map.bridgeMm) : undefined;
  const seg = map.segmentHeightMm ? parseFloat(map.segmentHeightMm) : undefined;

  return {
    patientCrmId: map.patientReference ?? "",
    crmOrderReference: map.crmOrderReference ?? "",
    frameSku: map.frameSku ?? "",
    frameDescription: map.frameDescription ?? "",
    lensType,
    lensCoatings: coatings.length ? coatings : ["AR"],
    rxOd: od,
    rxOs: os,
    pd,
    fittingHeightMm: fh,
    bridgeMm: bridge,
    segmentHeightMm: seg,
    corridorNote: map.corridorNote,
  };
}

function fieldRowStatus(confidence: number, value: string): ParsedFieldStatus {
  const v = value.trim();
  if (!v) return "missing";
  if (confidence < 0.85) return "needs_review";
  return "accepted";
}

function toDocumentExtractedFields(rows: DocumentParsedFieldRow[]): ExtractedField[] {
  return rows.map((r) => ({
    key: r.key,
    value: r.value,
    confidence: r.confidence,
  }));
}

function toLabExtractedFields(rows: DocumentParsedFieldRow[]): LabExtractedOrderField[] {
  return rows.map((r) => ({
    key: r.key,
    label: r.label,
    value: r.value,
    confidence: r.confidence,
  }));
}

/**
 * Builds `DocumentRecord`, `LabOrderAutomation` (`kind: lab_order`), display rows, and validation.
 */
export function createLabOrderFromParsedDocument(args: {
  parsedFields: ExtractedTemplateField[];
  normalized: NormalizedWinkOrderFields;
  template: DocumentTemplate;
  documentId: string;
  labOrderId: string;
  fileName: string;
  receivedAt: string;
  patientRef: PatientReference;
}): ParsedDocumentAutomationResult {
  const displayFields: DocumentParsedFieldRow[] = args.parsedFields.map((f) => ({
    key: f.key,
    label: f.label,
    value: f.value,
    confidence: f.confidence,
    sourceSection: f.sourceSection,
    status: fieldRowStatus(f.confidence, f.value),
  }));

  const document: DocumentRecord = {
    id: args.documentId,
    kind: "rx_referral",
    fileName: args.fileName,
    receivedAt: args.receivedAt,
    source: "manual_upload",
    status: "matched",
    templateId: args.template.id,
    matchedTaskId: args.labOrderId,
    extractedFields: toDocumentExtractedFields(displayFields),
    pageCount: 3,
  };

  const labOrder: LabOrderAutomation = {
    id: args.labOrderId,
    kind: "lab_order",
    title: `Lab order from document ${args.documentId}`,
    patientRef: args.patientRef,
    status: "queued",
    priority: "normal",
    ownerInitials: "JM",
    createdAt: args.receivedAt,
    updatedAt: args.receivedAt,
    tags: ["document-intake", "wink-export-demo"],
    notes: args.normalized.corridorNote
      ? `Parsed note: ${args.normalized.corridorNote}`
      : undefined,
    validationIssues: [],
    timeline: [
      {
        id: `${args.labOrderId}_tl_1`,
        taskId: args.labOrderId,
        at: args.receivedAt,
        actor: "ClinicBridge",
        channel: "automation",
        title: "Lab order created from parsed document",
        detail: `Template ${args.template.code} · ${args.documentId}`,
      },
    ],
    crmOrderReference: args.normalized.crmOrderReference || "CRM-LAB-DEMO-PARSE-001",
    category: "lens_order",
    delayRisk: "low",
    labName: "Wink Optical Lab",
    labAccountCode: "WL-CB-771",
    frameSku: args.normalized.frameSku,
    frameDescription: args.normalized.frameDescription,
    lensType: args.normalized.lensType,
    lensCoatings: args.normalized.lensCoatings,
    rxSnapshot: {
      od: args.normalized.rxOd,
      os: args.normalized.rxOs,
      pd: args.normalized.pd,
    },
    measurements: {
      fittingHeightMm: args.normalized.fittingHeightMm,
      segmentHeightMm: args.normalized.segmentHeightMm,
      bridgeMm: args.normalized.bridgeMm,
    },
    extractedFields: toLabExtractedFields(displayFields),
    sourceDocumentId: args.documentId,
    sourceTemplateCode: "WINK_ORDER_V1",
    templateRecognized: true,
    submissionMethod: "portal_autofill",
    expectedReadyAt: undefined,
    isDelayed: false,
  };

  const automationIssues = validateLabOrderAutomation(labOrder, EMPTY_LAB_OVERLAY);

  return {
    document,
    labOrder,
    displayFields,
    validationIssues: automationIssues,
  };
}

/** Full deterministic pipeline for the Wink export demo text. */
export function parseWinkOrderDemoDocument(args: {
  text: string;
  templates: DocumentTemplate[];
  documentId: string;
  labOrderId: string;
  fileName: string;
  receivedAt: string;
}): ParsedDocumentAutomationResult | null {
  const detected = detectTemplateFromText(args.text, args.templates);
  if (!detected.template) {
    return null;
  }

  const extracted = extractFieldsFromTemplate(args.text, detected.template);
  const normalized = normalizeWinkOrderFields(extracted);

  const patient =
    findPatientByExternalCrmId(normalized.patientCrmId) ??
    findPatientByExternalCrmId("WINK-48211") ??
    getPatientRef("pat_001");

  return createLabOrderFromParsedDocument({
    parsedFields: extracted,
    normalized,
    template: detected.template,
    documentId: args.documentId,
    labOrderId: args.labOrderId,
    fileName: args.fileName,
    receivedAt: args.receivedAt,
    patientRef: patient,
  });
}

export const WINK_DEMO_PARSE_STEPS = [
  "Reading document text",
  "Detecting template",
  "Matched WINK_ORDER_V1",
  "Extracting patient reference",
  "Extracting Rx",
  "Extracting frame/lens details",
  "Extracting measurements",
  "Creating lab order task",
] as const;
