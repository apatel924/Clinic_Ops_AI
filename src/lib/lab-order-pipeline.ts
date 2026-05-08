import type { LabOrderAutomation, RedoRemakeTask } from "@/domain/types";
import type { LabOrderMockOverlay } from "@/lib/lab-order-validation";
import {
  effectivePortalFillApproved,
  hasBlockingValidation,
  validateLabOrderAutomation,
} from "@/lib/lab-order-validation";

export type LabOrdersTab =
  | "all"
  | "needs_review"
  | "ready_portal"
  | "submitted"
  | "waiting_lab"
  | "delayed"
  | "received"
  | "ready_pickup"
  | "redos";

export function buildEffectiveLabOrder(
  base: LabOrderAutomation,
  overlay?: LabOrderMockOverlay | null,
): LabOrderAutomation {
  const submittedAt =
    base.submittedAt ??
    (overlay?.markedSubmittedToLab
      ? overlay.mockSubmittedAtIso ?? new Date().toISOString()
      : undefined);

  const labConfirmationNumber =
    base.labConfirmationNumber ??
    (overlay?.markedLabConfirmationReceived
      ? overlay.mockLabConfirmationNumber ?? `DEMO-CONF-${base.id}`
      : undefined);

  return {
    ...base,
    submittedAt,
    labConfirmationNumber,
  };
}

export function deriveLabOrderTab(
  order: LabOrderAutomation,
  overlay?: LabOrderMockOverlay | null,
): LabOrdersTab {
  const eff = buildEffectiveLabOrder(order, overlay);
  const submitted = Boolean(eff.submittedAt);
  const labAck = Boolean(eff.labConfirmationNumber);
  const automation = validateLabOrderAutomation(order, overlay);
  const blockingAuto = hasBlockingValidation(automation);
  const lowConfidencePending = automation.some(
    (i) => i.field.startsWith("extracted.") && i.severity === "warning",
  );

  const workflowNeedsReview =
    blockingAuto ||
    lowConfidencePending ||
    !order.templateRecognized ||
    order.validationIssues.some((v) => v.severity === "error");

  if (overlay?.markedReadyForPickup || order.status === "completed") return "ready_pickup";

  if (overlay?.markedReceivedByClinic) return "received";

  if (order.isDelayed) return "delayed";

  if (workflowNeedsReview) return "needs_review";

  if (!submitted) return "ready_portal";

  if (submitted && !labAck) return "submitted";

  if (submitted && labAck) return "waiting_lab";

  return "all";
}

export function nextActionLabOrder(
  order: LabOrderAutomation,
  overlay?: LabOrderMockOverlay | null,
): string {
  const eff = buildEffectiveLabOrder(order, overlay);
  const automation = validateLabOrderAutomation(order, overlay);
  const mergedBlocking =
    hasBlockingValidation(automation) ||
    order.validationIssues.some((v) => v.severity === "error");

  if (mergedBlocking) return "Resolve validation errors";

  if (order.status === "completed") return "Archive automation thread";

  if (!eff.submittedAt) {
    const approved = effectivePortalFillApproved(order, overlay);
    if (!approved) return "Approve lab portal fill";
    return "Submit via lab portal";
  }

  if (!eff.labConfirmationNumber) return "Await lab confirmation";

  if (order.isDelayed) return "Escalate lab delay";

  if (!overlay?.markedReceivedByClinic) return "Receive shipment at clinic";

  if (!overlay?.markedReadyForPickup) return "QC & notify patient pickup";

  return "Monitor lab progress";
}

export function nextActionRedo(redo: RedoRemakeTask): string {
  switch (redo.status) {
    case "draft":
    case "queued":
      return "Complete redo validation & submit";
    case "submitted":
    case "awaiting_lab":
    case "in_progress":
      return "Track lab acknowledgement";
    case "awaiting_clinic_action":
      return "Resolve clinic action items";
    case "blocked":
      return "Unblock redo workflow";
    default:
      return "Review redo task";
  }
}

export function labTimingEvents(
  order: LabOrderAutomation,
  overlay?: LabOrderMockOverlay | null,
): {
  label: string;
  date?: string;
  state: "done" | "current" | "upcoming";
}[] {
  const eff = buildEffectiveLabOrder(order, overlay);
  const submitted = Boolean(eff.submittedAt);
  const confirmed = Boolean(eff.labConfirmationNumber);
  const delay = order.isDelayed;

  return [
    {
      label: "Ready for portal",
      state: submitted ? "done" : "current",
      date: order.createdAt,
    },
    {
      label: "Submitted to lab",
      state: !submitted ? "upcoming" : confirmed ? "done" : "current",
      date: eff.submittedAt,
    },
    {
      label: "Lab confirmation",
      state: !confirmed ? "upcoming" : delay ? "current" : "done",
      date: confirmed ? order.updatedAt : undefined,
    },
    {
      label: "Expected ready",
      state:
        confirmed && order.expectedReadyAt ? (delay ? "current" : "done") : "upcoming",
      date: order.expectedReadyAt,
    },
  ];
}
