import type {
  InsuranceAssistTask,
  PortalFieldMapping,
  PortalMapping,
  ValidationIssue,
} from "@/domain/types";
import { getPortalMapping } from "@/data/portal-mappings";

export const LOW_CONFIDENCE_INSURANCE_THRESHOLD = 0.85;

export interface InsuranceAssistMockOverlay {
  reviewedPortalFieldKeys: string[];
  portalFillApproved: boolean;
  portalFilled: boolean;
  confirmationNumber?: string;
  needsCorrection: boolean;
  markedCompleted: boolean;
}

export const EMPTY_INSURANCE_OVERLAY: InsuranceAssistMockOverlay = {
  reviewedPortalFieldKeys: [],
  portalFillApproved: false,
  portalFilled: false,
  needsCorrection: false,
  markedCompleted: false,
};

export function effectivePortalFillApproved(
  task: InsuranceAssistTask,
  overlay?: InsuranceAssistMockOverlay | null,
): boolean {
  return overlay?.portalFillApproved ?? false;
}

/** Resolve a portal mapping field to a display string for previews / validation. */
export function resolveInsurancePortalFieldValue(
  task: InsuranceAssistTask,
  field: PortalFieldMapping,
): string {
  const fromExtracted = task.extractedPortalFields.find((f) => f.key === field.portalFieldKey);
  if (fromExtracted?.value.trim()) return fromExtracted.value;

  switch (field.sourceKind) {
    case "patient_reference": {
      const path = field.sourcePath;
      if (path === "dobMasked") return task.patientRef.dobMasked;
      if (path === "externalCrmId") return task.patientRef.externalCrmId;
      if (path === "displayName") return task.patientRef.displayName;
      return "";
    }
    case "insurance_policy": {
      if (field.sourcePath === "policyNumberMasked") return task.policyNumberMasked;
      if (field.sourcePath === "groupNumberMasked") return task.groupNumberMasked ?? "";
      return "";
    }
    case "computed": {
      if (field.sourcePath === "estimatedCoverageCad") {
        return task.estimatedCoverageCad != null ? task.estimatedCoverageCad.toFixed(2) : "";
      }
      return "";
    }
    case "constant":
      return field.sourcePath;
    default:
      return "";
  }
}

function mappingActive(mapping: PortalMapping | undefined): boolean {
  return mapping != null && mapping.active !== false;
}

export function validateInsuranceAssistTask(
  task: InsuranceAssistTask,
  overlay?: InsuranceAssistMockOverlay | null,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [...task.validationIssues];

  if (!task.carrier) {
    issues.push({
      id: `va_${task.id}_carrier`,
      field: "carrier",
      severity: "error",
      message: "Select an insurer before preparing the portal.",
    });
  }

  if (!task.crmInvoiceReference?.trim()) {
    issues.push({
      id: `va_${task.id}_crm_invoice`,
      field: "crmInvoiceReference",
      severity: "warning",
      message: "CRM invoice / reference is missing — link one for claim reconciliation.",
      suggestedFix: "Paste CRM invoice ID from your billing export.",
    });
  }

  const mapping = getPortalMapping(task.portalMappingCode);
  if (!mapping) {
    issues.push({
      id: `va_${task.id}_mapping`,
      field: "portalMappingCode",
      severity: "error",
      message: `Unknown portal mapping "${task.portalMappingCode}".`,
    });
  } else if (!mappingActive(mapping)) {
    issues.push({
      id: `va_${task.id}_mapping_inactive`,
      field: "portalMappingCode",
      severity: "error",
      message: `Portal mapping "${mapping.code}" is not active — update mapping version before autofill.`,
      suggestedFix: "Switch task to an active mapping or retire this carrier workflow.",
    });
  }

  if (!task.claimLines.length) {
    issues.push({
      id: `va_${task.id}_lines`,
      field: "claimLines",
      severity: "error",
      message: "Add at least one claim line with amount and description.",
    });
  }

  for (const line of task.claimLines) {
    if (!line.description.trim()) {
      issues.push({
        id: `va_${task.id}_line_${line.id}_desc`,
        field: `claimLines.${line.id}.description`,
        severity: "error",
        message: "Claim line description is required.",
      });
    }
    if (!(line.amountCad > 0) && line.amountCad !== 0) {
      issues.push({
        id: `va_${task.id}_line_${line.id}_amt`,
        field: `claimLines.${line.id}.amountCad`,
        severity: "error",
        message: "Claim line amount must be a valid number.",
      });
    }
  }

  if (mapping && mappingActive(mapping)) {
    for (const f of mapping.fields) {
      if (!f.required) continue;
      const val = resolveInsurancePortalFieldValue(task, f).trim();
      if (!val) {
        issues.push({
          id: `va_${task.id}_portal_${f.portalFieldKey}`,
          field: `portal.${f.portalFieldKey}`,
          severity: "error",
          message: `Required portal field "${f.portalFieldLabel}" is missing.`,
        });
      }
    }
  }

  for (const ef of task.extractedPortalFields) {
    if (!ef.required) continue;
    if (!ef.value.trim()) {
      issues.push({
        id: `va_${task.id}_ext_${ef.key}`,
        field: `extracted.${ef.key}`,
        severity: "error",
        message: `Required field "${ef.label}" is empty.`,
      });
    }
    if (
      ef.value.trim() &&
      ef.confidence < LOW_CONFIDENCE_INSURANCE_THRESHOLD &&
      !(overlay?.reviewedPortalFieldKeys ?? []).includes(ef.key)
    ) {
      issues.push({
        id: `va_${task.id}_review_${ef.key}`,
        field: `extracted.${ef.key}`,
        severity: "warning",
        message: `Low confidence on "${ef.label}" — mark reviewed before portal submission.`,
      });
    }
  }

  return issues;
}

export function hasBlockingInsuranceValidation(issues: ValidationIssue[]): boolean {
  return issues.some((i) => i.severity === "error");
}
