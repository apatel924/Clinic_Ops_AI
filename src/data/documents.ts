import type { DocumentRecord, DocumentTemplate } from "@/domain/types";

export const documentRecords: DocumentRecord[] = [
  {
    id: "doc_001",
    kind: "lab_confirmation",
    fileName: "VLE-2026-3110_confirmation.pdf",
    receivedAt: "2026-04-29T11:40:00Z",
    source: "email_inbox",
    status: "matched",
    templateId: "tpl_lab_confirmation_v1",
    matchedTaskId: "lab_007",
    pageCount: 1,
    extractedFields: [
      { key: "labConfirmationNumber", value: "VLE-2026-3110", confidence: 0.99 },
      { key: "expectedReadyDate", value: "2026-05-01", confidence: 0.96 },
      { key: "patientReference", value: "WINK-48512", confidence: 0.93 },
    ],
  },
  {
    id: "doc_002",
    kind: "lab_confirmation",
    fileName: "WL-CONF-99281.pdf",
    receivedAt: "2026-05-06T09:30:00Z",
    source: "lab_portal",
    status: "matched",
    templateId: "tpl_lab_confirmation_v1",
    matchedTaskId: "lab_001",
    pageCount: 1,
    extractedFields: [
      { key: "labConfirmationNumber", value: "WL-CONF-99281", confidence: 0.98 },
      { key: "expectedReadyDate", value: "2026-05-12", confidence: 0.94 },
      { key: "patientReference", value: "WINK-48211", confidence: 0.95 },
    ],
  },
  {
    id: "doc_003",
    kind: "claim_feedback",
    fileName: "manulife_feedback_2026_05_06.pdf",
    receivedAt: "2026-05-06T15:38:00Z",
    source: "insurance_portal",
    status: "parsed",
    templateId: "tpl_claim_feedback_v1",
    matchedTaskId: "ins_003",
    pageCount: 2,
    extractedFields: [
      { key: "carrier", value: "Manulife", confidence: 0.99 },
      { key: "feedbackCodes", value: "MAN-204; MAN-117", confidence: 0.91 },
      { key: "policyNumber", value: "POL-****-4410", confidence: 0.97 },
    ],
  },
  {
    id: "doc_004",
    kind: "lab_invoice",
    fileName: "wink_lab_invoice_apr.pdf",
    receivedAt: "2026-05-02T08:00:00Z",
    source: "email_inbox",
    status: "parsed",
    pageCount: 4,
    extractedFields: [
      { key: "invoiceNumber", value: "WL-INV-22041", confidence: 0.98 },
      { key: "invoiceTotalCad", value: "1,842.10", confidence: 0.92 },
    ],
  },
  {
    id: "doc_005",
    kind: "lab_confirmation",
    fileName: "unknown_lab_confirmation_88.pdf",
    receivedAt: "2026-05-07T07:20:00Z",
    source: "email_inbox",
    status: "unmatched",
    templateId: "tpl_lab_confirmation_v1",
    pageCount: 1,
    extractedFields: [
      { key: "labConfirmationNumber", value: "UNK-77881", confidence: 0.78 },
      { key: "patientReference", value: "WINK-99999", confidence: 0.42 },
    ],
  },
  {
    id: "doc_006",
    kind: "predetermination_response",
    fileName: "ia_predetermination_response.pdf",
    receivedAt: "2026-05-06T16:02:00Z",
    source: "insurance_portal",
    status: "needs_review",
    matchedTaskId: "ins_004",
    pageCount: 3,
    extractedFields: [
      { key: "carrier", value: "iA", confidence: 0.99 },
      { key: "approvedAmountCad", value: "350.00", confidence: 0.88 },
      { key: "notes", value: "Subject to annual maximum verification.", confidence: 0.66 },
    ],
  },
];

export const documentTemplates: DocumentTemplate[] = [
  {
    id: "tpl_wink_order_v1",
    code: "WINK_ORDER_V1",
    name: "Wink CRM lab order export",
    description:
      "Parses lab order PDFs exported from the Wink CRM so ClinicBridge can use them to populate lab portal autofill.",
    appliesTo: ["rx_referral", "lab_invoice"],
    updatedAt: "2026-04-12T10:00:00Z",
    rules: [
      {
        id: "rule_wink_1",
        fieldKey: "patientReference",
        label: "Patient reference (CRM ID)",
        strategy: "anchor_offset",
        pattern: "Patient ID:",
        required: true,
        exampleValue: "WINK-48211",
      },
      {
        id: "rule_wink_2",
        fieldKey: "frameSku",
        label: "Frame SKU",
        strategy: "anchor_offset",
        pattern: "Frame SKU:",
        required: true,
        exampleValue: "OAK-OX8156-04",
      },
      {
        id: "rule_wink_3",
        fieldKey: "lensType",
        label: "Lens type",
        strategy: "keyword_lookup",
        pattern: "Single Vision | Progressive | Bifocal | Office | Sun",
        required: true,
        exampleValue: "Progressive",
      },
      {
        id: "rule_wink_4",
        fieldKey: "rxTable",
        label: "Rx table (OD/OS sphere/cylinder/axis/add)",
        strategy: "table_column",
        pattern: "Sphere|Cyl|Axis|Add",
        required: true,
      },
    ],
  },
  {
    id: "tpl_lab_confirmation_v1",
    code: "LAB_CONFIRMATION_V1",
    name: "Lab confirmation PDF",
    description:
      "Extracts confirmation number, expected ready date, and patient reference from lab confirmation PDFs so ClinicBridge can match them to a workflow task.",
    appliesTo: ["lab_confirmation"],
    updatedAt: "2026-04-22T14:30:00Z",
    rules: [
      {
        id: "rule_conf_1",
        fieldKey: "labConfirmationNumber",
        label: "Lab confirmation number",
        strategy: "regex",
        pattern: "(?:Confirmation|Order)\\s*#?\\s*([A-Z0-9-]{6,})",
        required: true,
        exampleValue: "WL-CONF-99281",
      },
      {
        id: "rule_conf_2",
        fieldKey: "expectedReadyDate",
        label: "Expected ready date",
        strategy: "regex",
        pattern: "Ready by:?\\s*(\\d{4}-\\d{2}-\\d{2})",
        required: true,
        exampleValue: "2026-05-12",
      },
      {
        id: "rule_conf_3",
        fieldKey: "patientReference",
        label: "Patient reference",
        strategy: "anchor_offset",
        pattern: "Patient Ref:",
        required: true,
        exampleValue: "WINK-48211",
      },
    ],
  },
  {
    id: "tpl_claim_feedback_v1",
    code: "CLAIM_FEEDBACK_V1",
    name: "Insurance claim feedback",
    description:
      "Parses claim feedback PDFs from carriers, extracts feedback codes and resolution hints to drive Insurance Assist follow-ups.",
    appliesTo: ["claim_feedback", "predetermination_response"],
    updatedAt: "2026-04-30T09:00:00Z",
    rules: [
      {
        id: "rule_fb_1",
        fieldKey: "carrier",
        label: "Carrier name",
        strategy: "keyword_lookup",
        pattern: "TELUS | Manulife | Sun Life | iA | GreenShield",
        required: true,
        exampleValue: "Manulife",
      },
      {
        id: "rule_fb_2",
        fieldKey: "feedbackCodes",
        label: "Feedback codes",
        strategy: "regex",
        pattern: "([A-Z]{2,4}-\\d{2,4})",
        required: true,
        exampleValue: "MAN-204",
      },
      {
        id: "rule_fb_3",
        fieldKey: "policyNumber",
        label: "Policy number",
        strategy: "anchor_offset",
        pattern: "Policy #:",
        required: true,
        exampleValue: "POL-****-4410",
      },
    ],
  },
];

export function getDocument(id: string) {
  return documentRecords.find((d) => d.id === id);
}

export function getTemplate(code: string) {
  return documentTemplates.find((t) => t.code === code);
}
