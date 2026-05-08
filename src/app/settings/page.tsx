import {
  Building2,
  Database,
  Mail,
  ShieldCheck,
  Truck,
  Wrench,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Settings · ClinicBridge" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Configuration"
        title="Settings"
        description="Per-clinic configuration for ClinicBridge. Connection details, document intake inboxes, lab accounts, and carrier portal credentials live here. The clinic CRM remains the source of truth for patient and billing data."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-teal-700" aria-hidden />
              Clinic profile
            </CardTitle>
            <CardDescription>Read-only display of clinic identity for the demo.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Field label="Legal name" value="Sunridge Vision Care Inc." />
            <Field label="Locations" value="YYC-NW · YYC-DT · YYC-SE" />
            <Field label="Default lab account" value="WL-CB-771 (Wink Optical Lab)" />
            <Field label="Default insurance carriers" value="TELUS · Manulife · iA · GreenShield" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-4 w-4 text-teal-700" aria-hidden />
              CRM connection
            </CardTitle>
            <CardDescription>
              CRM remains the source of truth. ClinicBridge stores patient references only.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Field label="CRM" value="Wink CRM" />
            <Field label="Connection mode" value="Mock — demo only" />
            <Field label="Last sync" value="2026-05-07 09:14" />
            <Badge variant="warning">No PHI in this build</Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-teal-700" aria-hidden />
              Document intake inboxes
            </CardTitle>
            <CardDescription>
              Email addresses ClinicBridge watches for inbound lab confirmations and feedback PDFs.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <Input defaultValue="lab-confirmations@sunridgevision.example" />
              <Input defaultValue="claim-feedback@sunridgevision.example" />
            </div>
            <p className="text-xs text-muted-foreground">
              Each inbox routes through the document intake pipeline using the configured templates.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-teal-700" aria-hidden />
              Lab accounts
            </CardTitle>
            <CardDescription>Lab portal credentials used for autofill (mock).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <CredentialRow lab="Wink Optical Lab" account="WL-CB-771" status="connected" />
            <CredentialRow lab="Vision Lab East" account="VLE-CB-220" status="connected" />
            <CredentialRow lab="Sunline Lab" account="SUN-CB-014" status="connected" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-teal-700" aria-hidden />
              Carrier portal credentials
            </CardTitle>
            <CardDescription>Used by Insurance Assist autofill demos.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <CredentialRow lab="TELUS eClaims" account="PROV-CB-001" status="connected" />
            <CredentialRow lab="Manulife" account="PROV-CB-001" status="connected" />
            <CredentialRow lab="iA" account="PROV-CB-001" status="connected" />
            <CredentialRow lab="GreenShield" account="PROV-CB-001" status="needs_refresh" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-teal-700" aria-hidden />
              Demo build notice
            </CardTitle>
            <CardDescription>What this version is and is not.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              This is the ClinicBridge demo build. It uses mock data only — no backend, no auth,
              no real PHI, no real CRM, lab, or carrier connections.
            </p>
            <p>
              ClinicBridge is <span className="font-semibold text-foreground">middleware</span> for
              optical clinics. It does not replace the clinic CRM/EMR and is not a billing system.
            </p>
            <Button variant="outline" disabled>
              Reset demo data
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="text-sm text-foreground">{value}</p>
    </div>
  );
}

function CredentialRow({
  lab,
  account,
  status,
}: {
  lab: string;
  account: string;
  status: "connected" | "needs_refresh";
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2">
      <div>
        <p className="text-sm font-medium text-foreground">{lab}</p>
        <p className="text-[11px] text-muted-foreground">Account: {account}</p>
      </div>
      {status === "connected" ? (
        <Badge variant="success">Connected</Badge>
      ) : (
        <Badge variant="danger">Needs refresh</Badge>
      )}
    </div>
  );
}
