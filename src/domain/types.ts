/**
 * ClinicBridge — domain types.
 *
 * ClinicBridge is **middleware** for optical clinics. It does NOT replace the
 * clinic CRM/EMR. The CRM remains the source of truth for patients, visits,
 * appointments, and billing.
 *
 * These types describe **external** clinic workflows that ClinicBridge
 * automates around the CRM (lab orders, redos, insurance assist, document
 * intake, portal autofill, audit log).
 *
 * Important rules encoded in these types:
 *  - There is NO Patient, Visit, Appointment or Billing model. Patients are
 *    represented as `PatientReference` only — a thin handle to the CRM record.
 *  - The core unit of work is `ExternalWorkflowTask`. Lab/insurance/redo
 *    objects are typed specializations of an external workflow task.
 *  - Insurance work is "Insurance Assist", never "billing".
 */

export type IsoDate = string;

export type WorkflowKind =
  | "lab_order"
  | "lab_redo"
  | "insurance_assist"
  | "document_intake"
  | "portal_autofill";

export type WorkflowStatus =
  | "draft"
  | "queued"
  | "submitted"
  | "in_progress"
  | "awaiting_lab"
  | "awaiting_portal"
  | "awaiting_clinic_action"
  | "completed"
  | "cancelled"
  | "blocked";

export type Priority = "low" | "normal" | "high" | "urgent";

/**
 * Thin pointer to a patient that lives in the clinic CRM.
 * ClinicBridge intentionally does NOT store the full patient record.
 */
export interface PatientReference {
  id: string;
  externalCrmId: string;
  displayName: string;
  dobMasked: string;
  preferredContact: "email" | "phone" | "sms";
  clinicLocationCode: string;
}

export interface TimelineEvent {
  id: string;
  taskId: string;
  at: IsoDate;
  actor: string;
  channel: "system" | "automation" | "clinic_user" | "lab_portal" | "insurance_portal";
  title: string;
  detail?: string;
}

export interface ValidationIssue {
  id: string;
  field: string;
  severity: "info" | "warning" | "error";
  message: string;
  suggestedFix?: string;
}

export interface AutomationLog {
  id: string;
  at: IsoDate;
  taskId?: string;
  surface: "lab_portal" | "insurance_portal" | "document_intake" | "system";
  action: string;
  outcome: "ok" | "retry" | "failed" | "needs_review";
  durationMs: number;
  notes?: string;
}

/**
 * Base shape of any external clinic workflow handled by ClinicBridge.
 * Specialized workflows (lab order, insurance assist, redo) extend this.
 */
export interface ExternalWorkflowTask {
  id: string;
  kind: WorkflowKind;
  title: string;
  patientRef: PatientReference;
  status: WorkflowStatus;
  priority: Priority;
  ownerInitials: string;
  createdAt: IsoDate;
  updatedAt: IsoDate;
  dueAt?: IsoDate;
  externalReference?: string;
  tags: string[];
  notes?: string;
  validationIssues: ValidationIssue[];
  timeline: TimelineEvent[];
}

/* ----------------------------- Lab Orders --------------------------------- */

export type LensType = "single_vision" | "progressive" | "bifocal" | "office" | "sun";
export type LabSubmissionMethod = "portal_autofill" | "pdf_email" | "fax" | "manual";

/** Lens job vs frame-only send-out (no Rx lenses). */
export type LabOrderCategory = "lens_order" | "frame_only";

/** SLA / timing risk for ops queues (separate from `isDelayed` breach flag). */
export type DelayRisk = "low" | "medium" | "high";

export interface LensPrescriptionSnapshot {
  od: { sphere: number; cylinder: number; axis: number; add?: number };
  os: { sphere: number; cylinder: number; axis: number; add?: number };
  /** Required for lens orders unless `category === "frame_only"`. */
  pd?: number;
}

/** Physical / fitting measurements captured for lab submission. */
export interface LabMeasurementsSnapshot {
  fittingHeightMm?: number;
  segmentHeightMm?: number;
  monoPdOdMm?: number;
  monoPdOsMm?: number;
  bridgeMm?: number;
  lensHeightBoxMm?: number;
}

/** Parsed fields from the CRM export / intake PDF before clinician review. */
export interface LabExtractedOrderField {
  key: string;
  label: string;
  value: string;
  confidence: number; // 0–1
}

export interface LabOrderAutomation extends ExternalWorkflowTask {
  kind: "lab_order";
  /** CRM-side optical order id (source of truth lives in CRM). */
  crmOrderReference: string;
  /** Lab-side tracking number after submission (may match `externalReference`). */
  labOrderNumber?: string;
  category: LabOrderCategory;
  delayRisk: DelayRisk;
  labName: string;
  labAccountCode: string;
  frameSku: string;
  frameDescription: string;
  lensType: LensType;
  lensCoatings: string[];
  /**
   * Frozen Rx for lens orders. Omitted or incomplete when frame-only or intake pending.
   */
  rxSnapshot?: LensPrescriptionSnapshot;
  measurements: LabMeasurementsSnapshot;
  extractedFields: LabExtractedOrderField[];
  /** Source PDF / export matched to this automation (document intake). */
  sourceDocumentId?: string;
  /** Template used to parse `sourceDocumentId`, when recognized. */
  sourceTemplateCode?: DocumentTemplate["code"];
  /** False when parser could not match a known template version. */
  templateRecognized: boolean;
  submissionMethod: LabSubmissionMethod;
  submittedAt?: IsoDate;
  expectedReadyAt?: IsoDate;
  labConfirmationNumber?: string;
  matchedConfirmationDocumentId?: string;
  isDelayed: boolean;
}

/* --------------------------- Insurance Assist ----------------------------- */

export type InsuranceCarrier = "TELUS_eClaims" | "iA" | "Manulife" | "Sun_Life" | "GreenShield";
export type InsurancePortalAction =
  | "eligibility_check"
  | "predetermination"
  | "claim_submission"
  | "claim_status_check"
  | "feedback_review";

export interface ClaimFeedbackIssue {
  code: string;
  description: string;
  resolutionHint: string;
}

/** CRM-side invoice / billing reference (source of truth remains in CRM). */
export interface InsuranceClaimLine {
  id: string;
  description: string;
  amountCad: number;
}

/** Parsed or keyed values ClinicBridge would push into a carrier portal mapping. */
export interface InsurancePortalField {
  key: string;
  label: string;
  value: string;
  confidence: number;
  required: boolean;
}

/** Demo portal mapping codes wired in `portal-mappings.ts`. */
export type InsurancePortalMappingCode =
  | "DEMO_TELUS_INSURANCE_ASSIST_V1"
  | "DEMO_INSURANCE_LEGACY_V1";

export interface InsuranceAssistTask extends ExternalWorkflowTask {
  kind: "insurance_assist";
  /** Draft intake — validation requires a carrier before portal prep. */
  carrier?: InsuranceCarrier;
  policyNumberMasked: string;
  groupNumberMasked?: string;
  portalAction: InsurancePortalAction;
  /** CRM invoice ID — recommended for claim reconciliation (not billing execution here). */
  crmInvoiceReference?: string;
  claimLines: InsuranceClaimLine[];
  portalMappingCode: InsurancePortalMappingCode;
  extractedPortalFields: InsurancePortalField[];
  estimatedCoverageCad?: number;
  feedbackIssues: ClaimFeedbackIssue[];
  lastPortalSyncAt?: IsoDate;
}

/* ------------------------------ Redo / Remake ----------------------------- */

export type RedoReason =
  | "rx_mismatch"
  | "frame_damaged"
  | "lens_chip"
  | "patient_adaptation"
  | "lab_error"
  | "wrong_coating";

export interface RedoRemakeTask extends ExternalWorkflowTask {
  kind: "lab_redo";
  originalLabOrderId: string;
  reason: RedoReason;
  labCoversCost: boolean;
  remakeNumber: number;
  rootCauseNotes?: string;
}

/* ------------------------------ Documents --------------------------------- */

export type DocumentKind =
  | "lab_confirmation"
  | "lab_invoice"
  | "claim_feedback"
  | "predetermination_response"
  | "rx_referral"
  | "frame_warranty";

export type DocumentStatus = "received" | "parsing" | "parsed" | "matched" | "unmatched" | "needs_review";

export interface ExtractedField {
  key: string;
  value: string;
  confidence: number;
}

export interface DocumentRecord {
  id: string;
  kind: DocumentKind;
  fileName: string;
  receivedAt: IsoDate;
  source: "email_inbox" | "lab_portal" | "insurance_portal" | "manual_upload";
  status: DocumentStatus;
  templateId?: string;
  matchedTaskId?: string;
  extractedFields: ExtractedField[];
  pageCount: number;
}

/* ---------------------- Document Templates / Rules ------------------------ */

export interface ExtractionRule {
  id: string;
  fieldKey: string;
  label: string;
  strategy: "regex" | "anchor_offset" | "table_column" | "keyword_lookup";
  pattern: string;
  required: boolean;
  exampleValue?: string;
}

export interface DocumentTemplate {
  id: string;
  code: "WINK_ORDER_V1" | "LAB_CONFIRMATION_V1" | "CLAIM_FEEDBACK_V1";
  name: string;
  description: string;
  appliesTo: DocumentKind[];
  rules: ExtractionRule[];
  updatedAt: IsoDate;
}

/* ------------------------- Portal Mappings -------------------------------- */

export type PortalSurface = "lab" | "insurance";
export type PortalFieldSourceKind =
  | "patient_reference"
  | "rx_snapshot"
  | "frame_catalog"
  | "lab_account"
  | "insurance_policy"
  | "constant"
  | "computed";

export interface PortalFieldMapping {
  id: string;
  portalFieldKey: string;
  portalFieldLabel: string;
  sourceKind: PortalFieldSourceKind;
  sourcePath: string;
  transform?: "uppercase" | "lowercase" | "mask_dob" | "trim" | "round_2dp";
  required: boolean;
  notes?: string;
}

export interface PortalMapping {
  id: string;
  code: "DEMO_WINK_LAB_ORDER_V1" | "DEMO_TELUS_INSURANCE_ASSIST_V1" | "DEMO_INSURANCE_LEGACY_V1";
  name: string;
  surface: PortalSurface;
  portalUrlDemoPath: string;
  workflowKinds: WorkflowKind[];
  fields: PortalFieldMapping[];
  updatedAt: IsoDate;
  /** When false, ClinicBridge blocks autofill until the mapping is revised. */
  active?: boolean;
}

/* ---------------------------- Convenience --------------------------------- */

export type AnyExternalWorkflowTask =
  | ExternalWorkflowTask
  | LabOrderAutomation
  | InsuranceAssistTask
  | RedoRemakeTask;
