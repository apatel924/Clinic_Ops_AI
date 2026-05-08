import { Badge } from "@/components/ui/badge";
import type {
  Priority,
  WorkflowKind,
  WorkflowStatus,
  DocumentStatus,
} from "@/domain/types";

const STATUS_LABEL: Record<WorkflowStatus, string> = {
  draft: "Draft",
  queued: "Queued",
  submitted: "Submitted",
  in_progress: "In progress",
  awaiting_lab: "Awaiting lab",
  awaiting_portal: "Awaiting portal",
  awaiting_clinic_action: "Clinic action",
  completed: "Completed",
  cancelled: "Cancelled",
  blocked: "Blocked",
};

const STATUS_VARIANT: Record<WorkflowStatus, React.ComponentProps<typeof Badge>["variant"]> = {
  draft: "muted",
  queued: "secondary",
  submitted: "info",
  in_progress: "info",
  awaiting_lab: "warning",
  awaiting_portal: "warning",
  awaiting_clinic_action: "warning",
  completed: "success",
  cancelled: "muted",
  blocked: "danger",
};

export function WorkflowStatusBadge({ status }: { status: WorkflowStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{STATUS_LABEL[status]}</Badge>;
}

const KIND_LABEL: Record<WorkflowKind, string> = {
  lab_order: "Lab order",
  lab_redo: "Redo / remake",
  insurance_assist: "Insurance assist",
  document_intake: "Document intake",
  portal_autofill: "Portal autofill",
};

export function WorkflowKindBadge({ kind }: { kind: WorkflowKind }) {
  return <Badge variant="outline">{KIND_LABEL[kind]}</Badge>;
}

const PRIORITY_VARIANT: Record<Priority, React.ComponentProps<typeof Badge>["variant"]> = {
  low: "muted",
  normal: "secondary",
  high: "warning",
  urgent: "danger",
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <Badge variant={PRIORITY_VARIANT[priority]} className="capitalize">
      {priority}
    </Badge>
  );
}

const DOC_STATUS_VARIANT: Record<DocumentStatus, React.ComponentProps<typeof Badge>["variant"]> = {
  received: "secondary",
  parsing: "info",
  parsed: "info",
  matched: "success",
  unmatched: "warning",
  needs_review: "danger",
};

const DOC_STATUS_LABEL: Record<DocumentStatus, string> = {
  received: "Received",
  parsing: "Parsing",
  parsed: "Parsed",
  matched: "Matched",
  unmatched: "Unmatched",
  needs_review: "Needs review",
};

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  return <Badge variant={DOC_STATUS_VARIANT[status]}>{DOC_STATUS_LABEL[status]}</Badge>;
}
