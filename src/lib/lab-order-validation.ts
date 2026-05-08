import type {
  LabOrderAutomation,
  RedoRemakeTask,
  ValidationIssue,
} from "@/domain/types";

/** Confidence below this threshold requires explicit reviewer sign-off. */
export const LOW_CONFIDENCE_THRESHOLD = 0.85;

export interface LabOrderMockOverlay {
  reviewedExtractedFieldKeys: string[];
  /** When null, infer default from whether the order already left draft (see `defaultPortalFillApproved`). */
  portalFillApproved: boolean | null;
  markedSubmittedToLab: boolean;
  markedLabConfirmationReceived: boolean;
  markedReceivedByClinic: boolean;
  markedReadyForPickup: boolean;
  mockSubmittedAtIso?: string;
  mockLabConfirmationNumber?: string;
}

export const EMPTY_LAB_OVERLAY: LabOrderMockOverlay = {
  reviewedExtractedFieldKeys: [],
  portalFillApproved: null,
  markedSubmittedToLab: false,
  markedLabConfirmationReceived: false,
  markedReceivedByClinic: false,
  markedReadyForPickup: false,
};

export function defaultPortalFillApproved(order: LabOrderAutomation): boolean {
  if (order.submittedAt) return true;
  if (order.status === "draft") return false;
  if (order.status === "queued") return false;
  return true;
}

export function effectivePortalFillApproved(
  order: LabOrderAutomation,
  overlay?: LabOrderMockOverlay | null,
): boolean {
  if (overlay?.portalFillApproved != null) return overlay.portalFillApproved;
  return defaultPortalFillApproved(order);
}

/**
 * ClinicBridge automation validation — distinct from CRM/lab rejection messages
 * stored on `ExternalWorkflowTask.validationIssues`.
 */
export function validateLabOrderAutomation(
  order: LabOrderAutomation,
  overlay?: LabOrderMockOverlay | null,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  let counter = 0;
  const vid = () => `cb-val-${order.id}-${++counter}`;

  const reviewed = new Set(overlay?.reviewedExtractedFieldKeys ?? []);

  if (!order.labName?.trim() || !order.labAccountCode?.trim()) {
    issues.push({
      id: vid(),
      field: "labName",
      severity: "error",
      message: "Select a lab before running portal autofill.",
      suggestedFix: "Pick an integrated lab account in Settings or this order detail.",
    });
  }

  if (!order.templateRecognized) {
    issues.push({
      id: vid(),
      field: "sourceTemplateCode",
      severity: "error",
      message: "Source document template version must be recognized.",
      suggestedFix: "Re-export from CRM using WINK_ORDER_V1 or remap the PDF layout.",
    });
  }

  for (const ex of order.extractedFields) {
    if (ex.confidence < LOW_CONFIDENCE_THRESHOLD && !reviewed.has(ex.key)) {
      issues.push({
        id: vid(),
        field: `extracted.${ex.key}`,
        severity: "warning",
        message: `Low-confidence extraction (${Math.round(ex.confidence * 100)}%) — review required.`,
        suggestedFix: "Open the field row and mark reviewed once values match the CRM.",
      });
    }
  }

  if (order.category === "lens_order") {
    if (!order.rxSnapshot?.od || !order.rxSnapshot?.os) {
      issues.push({
        id: vid(),
        field: "rxSnapshot",
        severity: "error",
        message: "Lens orders require a prescription snapshot.",
        suggestedFix: "Pull Rx from CRM or attach an Rx document.",
      });
    } else if (order.rxSnapshot.pd == null || Number.isNaN(order.rxSnapshot.pd)) {
      issues.push({
        id: vid(),
        field: "rxSnapshot.pd",
        severity: "error",
        message: "PD is required unless this order is marked frame-only.",
        suggestedFix: "Capture mono or binocular PD from measurements.",
      });
    }
  }

  if (order.lensType === "progressive") {
    const fh = order.measurements.fittingHeightMm;
    if (fh == null || fh <= 0) {
      issues.push({
        id: vid(),
        field: "measurements.fittingHeightMm",
        severity: "error",
        message: "Progressive lens orders require fitting height.",
        suggestedFix: "Dot frame and record fitting height before submitting to lab.",
      });
    }
  }

  return issues;
}

export function validateRedoRemakeTask(redo: RedoRemakeTask): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  let counter = 0;
  const vid = () => `cb-val-${redo.id}-${++counter}`;

  if (!redo.originalLabOrderId?.trim()) {
    issues.push({
      id: vid(),
      field: "originalLabOrderId",
      severity: "error",
      message: "Redo orders must link to the original lab order.",
    });
  }

  if (!redo.reason) {
    issues.push({
      id: vid(),
      field: "redo.reason",
      severity: "error",
      message: "Redo orders must include a redo reason.",
    });
  }

  return issues;
}

export function mergeValidationPanels(
  automationIssues: ValidationIssue[],
  externalIssues: ValidationIssue[],
): ValidationIssue[] {
  const keys = new Set(automationIssues.map((i) => i.field));
  const merged = [...automationIssues];
  for (const ext of externalIssues) {
    if (!keys.has(ext.field)) merged.push(ext);
  }
  return merged;
}

export function hasBlockingValidation(issues: ValidationIssue[]): boolean {
  return issues.some((i) => i.severity === "error");
}
