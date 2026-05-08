import type { ClaimFeedbackIssue, InsuranceAssistTask, TimelineEvent } from "@/domain/types";
import type { InsuranceAssistMockOverlay } from "@/lib/insurance-assist-validation";
import {
  effectivePortalFillApproved,
  hasBlockingInsuranceValidation,
  validateInsuranceAssistTask,
} from "@/lib/insurance-assist-validation";

export type InsuranceAssistTab =
  | "draft"
  | "needs_review"
  | "ready_portal"
  | "portal_filled"
  | "feedback_received"
  | "needs_correction"
  | "completed";

/** Merge persisted overlay effects into the seed task for UI + validation. */
export function buildEffectiveInsuranceAssistTask(
  base: InsuranceAssistTask,
  overlay?: InsuranceAssistMockOverlay | null,
  appendedFeedback: ClaimFeedbackIssue[] = [],
  extraTimeline: TimelineEvent[] = [],
): InsuranceAssistTask {
  const mergedFeedback = [...base.feedbackIssues, ...appendedFeedback];
  const confirmation = overlay?.confirmationNumber ?? base.externalReference;

  return {
    ...base,
    status: overlay?.markedCompleted ? "completed" : base.status,
    externalReference: confirmation,
    feedbackIssues: mergedFeedback,
    timeline: [...base.timeline, ...extraTimeline],
  };
}

export function deriveInsuranceAssistTab(
  task: InsuranceAssistTask,
  overlay?: InsuranceAssistMockOverlay | null,
): InsuranceAssistTab {
  const automation = validateInsuranceAssistTask(task, overlay);
  const blocking = hasBlockingInsuranceValidation(automation);
  const pendingLowConfidenceReview = automation.some(
    (i) => i.field.startsWith("extracted.") && i.severity === "warning" && i.message.includes("confidence"),
  );

  if (overlay?.markedCompleted || task.status === "completed") return "completed";

  if (task.status === "draft" || !task.carrier) return "draft";

  if (overlay?.needsCorrection || task.status === "awaiting_clinic_action") return "needs_correction";

  const hasFeedback = task.feedbackIssues.length > 0;
  if (hasFeedback && (task.portalAction === "feedback_review" || task.status === "in_progress")) {
    return "feedback_received";
  }

  if (overlay?.portalFilled) return "portal_filled";

  if (
    blocking ||
    pendingLowConfidenceReview ||
    task.validationIssues.some((v) => v.severity === "error")
  ) {
    return "needs_review";
  }

  const portalApproved = effectivePortalFillApproved(task, overlay);
  const mayEnterPortal =
    portalApproved ||
    task.status === "awaiting_portal" ||
    task.status === "in_progress" ||
    task.status === "queued";

  if (!overlay?.portalFilled && mayEnterPortal) return "ready_portal";

  return "needs_review";
}

export function feedbackSummary(task: InsuranceAssistTask): string | undefined {
  if (!task.feedbackIssues.length) return undefined;
  return task.feedbackIssues.map((f) => f.description).join(" · ");
}

export function nextActionInsuranceAssist(
  task: InsuranceAssistTask,
  overlay?: InsuranceAssistMockOverlay | null,
): string {
  const automation = validateInsuranceAssistTask(task, overlay);
  const blocking = hasBlockingInsuranceValidation(automation);
  const tab = deriveInsuranceAssistTab(task, overlay);

  if (tab === "completed") return "Archive assist thread";

  if (tab === "draft") return "Select insurer and complete intake";

  if (tab === "needs_correction") return "Resolve carrier feedback / corrections";

  if (tab === "feedback_received") return "Review claim feedback and attach documents";

  if (blocking) return "Fix validation blockers";

  if (tab === "needs_review") {
    const pendingReview = automation.some((i) => i.message.includes("confidence"));
    if (pendingReview) return "Mark low-confidence fields reviewed";
    return "Complete required fields & CRM references";
  }

  if (tab === "ready_portal") {
    if (!effectivePortalFillApproved(task, overlay)) return "Approve portal autofill preview";
    return "Open carrier portal and submit (demo)";
  }

  if (tab === "portal_filled") {
    return overlay?.confirmationNumber
      ? "Wait for carrier adjudication"
      : "Record confirmation / reference number";
  }

  return "Continue insurance assist";
}
