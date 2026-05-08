import type { PatientReference } from "@/domain/types";

/**
 * Thin pointers to patient records that live in the clinic CRM.
 * ClinicBridge does NOT store full patient data — only what is needed to
 * route a workflow task back to the CRM.
 */
export const patientReferences: PatientReference[] = [
  {
    id: "pat_001",
    externalCrmId: "WINK-48211",
    displayName: "Aaliyah Chen",
    dobMasked: "****-03-12",
    preferredContact: "email",
    clinicLocationCode: "YYC-NW",
  },
  {
    id: "pat_002",
    externalCrmId: "WINK-48270",
    displayName: "Marcus Devlin",
    dobMasked: "****-07-04",
    preferredContact: "phone",
    clinicLocationCode: "YYC-NW",
  },
  {
    id: "pat_003",
    externalCrmId: "WINK-48312",
    displayName: "Priya Raman",
    dobMasked: "****-11-29",
    preferredContact: "sms",
    clinicLocationCode: "YYC-DT",
  },
  {
    id: "pat_004",
    externalCrmId: "WINK-48344",
    displayName: "Jonas Berg",
    dobMasked: "****-01-19",
    preferredContact: "email",
    clinicLocationCode: "YYC-DT",
  },
  {
    id: "pat_005",
    externalCrmId: "WINK-48390",
    displayName: "Sofía Martín",
    dobMasked: "****-06-22",
    preferredContact: "email",
    clinicLocationCode: "YYC-NW",
  },
  {
    id: "pat_006",
    externalCrmId: "WINK-48402",
    displayName: "Daniel O'Connor",
    dobMasked: "****-09-08",
    preferredContact: "phone",
    clinicLocationCode: "YYC-SE",
  },
  {
    id: "pat_007",
    externalCrmId: "WINK-48450",
    displayName: "Hana Suzuki",
    dobMasked: "****-04-15",
    preferredContact: "sms",
    clinicLocationCode: "YYC-SE",
  },
  {
    id: "pat_008",
    externalCrmId: "WINK-48477",
    displayName: "Kwame Boateng",
    dobMasked: "****-12-02",
    preferredContact: "email",
    clinicLocationCode: "YYC-DT",
  },
  {
    id: "pat_009",
    externalCrmId: "WINK-48512",
    displayName: "Riya Kapoor",
    dobMasked: "****-08-27",
    preferredContact: "email",
    clinicLocationCode: "YYC-NW",
  },
  {
    id: "pat_010",
    externalCrmId: "WINK-48560",
    displayName: "Eleanor Whitfield",
    dobMasked: "****-02-11",
    preferredContact: "phone",
    clinicLocationCode: "YYC-SE",
  },
];

export function getPatientRef(id: string): PatientReference {
  const found = patientReferences.find((p) => p.id === id);
  if (!found) throw new Error(`Unknown patient reference: ${id}`);
  return found;
}

export function findPatientByExternalCrmId(externalCrmId: string): PatientReference | undefined {
  return patientReferences.find((p) => p.externalCrmId === externalCrmId.trim());
}
