import Link from "next/link";
import { ArrowLeft, Send } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DemoPortalFrame } from "@/components/demo-portals/demo-portal-frame";
import { AutofilledField } from "@/components/demo-portals/autofilled-field";

import { getInsuranceTask, getPortalMapping } from "@/data";

export const metadata = { title: "TELUS eClaims demo portal · ClinicBridge" };

interface PageProps {
  searchParams?: Record<string, string | string[] | undefined>;
}

export default function TelusDemoPage({ searchParams }: PageProps) {
  const raw = searchParams?.task;
  const taskId = typeof raw === "string" ? raw : "ins_002";
  const task = getInsuranceTask(taskId) ?? getInsuranceTask("ins_002")!;
  const mapping = getPortalMapping("DEMO_TELUS_INSURANCE_ASSIST_V1")!;

  const fieldValues: Record<string, string> = {
    policy_number: task.policyNumberMasked,
    group_number: task.groupNumberMasked ?? "—",
    patient_dob: task.patientRef.dobMasked,
    service_code: "EYE-EXAM",
    amount_cad: task.estimatedCoverageCad
      ? task.estimatedCoverageCad.toFixed(2)
      : "—",
    provider_id: "PROV-CB-001",
  };

  return (
    <>
      <div className="mb-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/portal-mappings">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to portal mappings
          </Link>
        </Button>
      </div>

      <PageHeader
        eyebrow="Demo portal"
        title="TELUS eClaims — insurance assist autofill"
        description="Static visualization of how ClinicBridge populates the TELUS eClaims portal for an insurance assist task using DEMO_TELUS_INSURANCE_ASSIST_V1. No real submission is made."
      />

      <DemoPortalFrame
        portalName="TELUS eClaims Provider Portal"
        portalSubtitle="Submit & track vision claims · sandbox tenant"
        portalUrl="https://demo.eclaims.telus.example/claim/new"
        mappingCode="DEMO_TELUS_INSURANCE_ASSIST_V1"
      >
        <form className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {mapping.fields.map((field) => (
            <AutofilledField
              key={field.id}
              label={field.portalFieldLabel}
              value={fieldValues[field.portalFieldKey] ?? "—"}
              sourcePath={field.sourcePath}
              required={field.required}
            />
          ))}

          <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
            <p className="text-xs text-slate-500">
              Carrier:{" "}
              <span className="font-medium text-slate-700">{task.carrier ?? "—"}</span> · Action:{" "}
              <span className="font-medium text-slate-700">{task.portalAction.replace(/_/g, " ")}</span>
            </p>
            <div className="flex gap-2">
              <Button variant="outline" type="button">
                Save draft
              </Button>
              <Button type="button">
                <Send className="h-4 w-4" aria-hidden />
                Submit claim (demo)
              </Button>
            </div>
          </div>
        </form>
      </DemoPortalFrame>

      <Card className="mt-6">
        <CardContent className="pt-5 text-sm text-muted-foreground">
          <p>
            <span className="font-medium text-foreground">Insurance Assist, not billing.</span>{" "}
            ClinicBridge does not run the clinic&apos;s billing — the CRM owns invoices and
            patient charges. ClinicBridge only assists with the carrier portal flow:
            eligibility, predetermination, claim submission, status checks, and feedback review.
          </p>
        </CardContent>
      </Card>
    </>
  );
}
