import type { PatientReference } from "@/domain/types";

interface PatientRefCellProps {
  patientRef: PatientReference;
  showCrmId?: boolean;
}

export function PatientRefCell({ patientRef, showCrmId = true }: PatientRefCellProps) {
  return (
    <div className="flex flex-col leading-tight">
      <span className="text-sm font-medium text-foreground">{patientRef.displayName}</span>
      <span className="text-[11px] text-muted-foreground">
        {showCrmId ? `${patientRef.externalCrmId} · ` : ""}
        {patientRef.clinicLocationCode} · DOB {patientRef.dobMasked}
      </span>
    </div>
  );
}
