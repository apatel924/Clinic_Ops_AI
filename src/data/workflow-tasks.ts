import type {
  AnyExternalWorkflowTask,
  ExternalWorkflowTask,
  TimelineEvent,
} from "@/domain/types";
import { getPatientRef } from "./patients";
import { labOrderAutomations } from "./lab-orders";
import { redoRemakeTasks } from "./redos";
import { insuranceAssistTasks } from "./insurance-assist";

const tl = (
  id: string,
  taskId: string,
  at: string,
  title: string,
  detail?: string,
  channel: TimelineEvent["channel"] = "automation",
  actor = "ClinicBridge",
): TimelineEvent => ({ id, taskId, at, actor, channel, title, detail });

/**
 * Stand-alone document intake / portal autofill workflow tasks.
 * (Lab and Insurance specializations are pulled in below.)
 */
const otherWorkflowTasks: ExternalWorkflowTask[] = [
  {
    id: "wf_di_001",
    kind: "document_intake",
    title: "Match unmatched lab confirmation",
    patientRef: getPatientRef("pat_006"),
    status: "awaiting_clinic_action",
    priority: "high",
    ownerInitials: "RS",
    createdAt: "2026-05-07T07:25:00Z",
    updatedAt: "2026-05-07T08:00:00Z",
    dueAt: "2026-05-09T17:00:00Z",
    tags: ["unmatched", "lab-confirmation"],
    notes: "Confirmation document low-confidence patient match (42%).",
    validationIssues: [
      {
        id: "vi_di_1",
        field: "matchedTaskId",
        severity: "warning",
        message: "Low confidence patient reference on document doc_005.",
        suggestedFix: "Reviewer should confirm the patient and link manually.",
      },
    ],
    timeline: [
      tl("wf_di_001_1", "wf_di_001", "2026-05-07T07:25:00Z", "Document received", "Source: email_inbox"),
      tl("wf_di_001_2", "wf_di_001", "2026-05-07T07:26:00Z", "Parsed via LAB_CONFIRMATION_V1"),
      tl("wf_di_001_3", "wf_di_001", "2026-05-07T08:00:00Z", "Routed for clinic review", "No matching workflow task.", "system"),
    ],
  },
  {
    id: "wf_pa_001",
    kind: "portal_autofill",
    title: "TELUS portal demo run — eligibility batch",
    patientRef: getPatientRef("pat_010"),
    status: "in_progress",
    priority: "low",
    ownerInitials: "AT",
    createdAt: "2026-05-06T11:00:00Z",
    updatedAt: "2026-05-06T11:05:00Z",
    tags: ["telus", "demo", "batch"],
    validationIssues: [],
    timeline: [
      tl("wf_pa_001_1", "wf_pa_001", "2026-05-06T11:00:00Z", "Demo autofill batch started", "Mapping: DEMO_TELUS_INSURANCE_ASSIST_V1"),
      tl("wf_pa_001_2", "wf_pa_001", "2026-05-06T11:05:00Z", "Step 1/3 complete", "Policy field filled."),
    ],
  },
];

/**
 * Single union list of every external workflow task ClinicBridge tracks.
 * The dashboard and /workflow-tasks page both pull from here.
 */
export const externalWorkflowTasks: AnyExternalWorkflowTask[] = [
  ...labOrderAutomations,
  ...redoRemakeTasks,
  ...insuranceAssistTasks,
  ...otherWorkflowTasks,
];

export function getTaskById(id: string) {
  return externalWorkflowTasks.find((t) => t.id === id);
}
