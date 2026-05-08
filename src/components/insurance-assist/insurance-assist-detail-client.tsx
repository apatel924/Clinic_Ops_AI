"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";

import { AutofilledField } from "@/components/demo-portals/autofilled-field";
import { PageHeader } from "@/components/page-header";
import { PatientRefCell } from "@/components/patient-ref-cell";
import {
  PriorityBadge,
  WorkflowKindBadge,
  WorkflowStatusBadge,
} from "@/components/status-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Timeline } from "@/components/timeline";
import { useInsuranceAssistMock } from "@/context/insurance-assist-mock-context";
import type { ClaimFeedbackIssue } from "@/domain/types";
import { getPortalMapping } from "@/data/portal-mappings";
import {
  LOW_CONFIDENCE_INSURANCE_THRESHOLD,
  effectivePortalFillApproved,
  resolveInsurancePortalFieldValue,
  validateInsuranceAssistTask,
} from "@/lib/insurance-assist-validation";
import {
  deriveInsuranceAssistTab,
  nextActionInsuranceAssist,
} from "@/lib/insurance-assist-pipeline";
import { cn, formatDateTime } from "@/lib/utils";

const ACTION_LABEL: Record<string, string> = {
  eligibility_check: "Eligibility check",
  predetermination: "Predetermination",
  claim_submission: "Claim submission",
  claim_status_check: "Claim status check",
  feedback_review: "Feedback review",
};

interface InsuranceAssistDetailClientProps {
  taskId: string;
}

export function InsuranceAssistDetailClient({ taskId }: InsuranceAssistDetailClientProps) {
  const {
    getMergedTask,
    getOverlay,
    markPortalFieldReviewed,
    approvePortalFill,
    markPortalFilled,
    recordConfirmationNumber,
    attachFeedback,
    markNeedsCorrection,
    completeTask,
  } = useInsuranceAssistMock();

  const task = getMergedTask(taskId);
  const overlay = getOverlay(taskId);

  const [confirmInput, setConfirmInput] = useState("");
  const [fbCode, setFbCode] = useState("DEMO-FB");
  const [fbDesc, setFbDesc] = useState("");
  const [fbHint, setFbHint] = useState("");

  const mapping = useMemo(
    () => (task ? getPortalMapping(task.portalMappingCode) : undefined),
    [task],
  );

  const automationIssues = useMemo(
    () => (task ? validateInsuranceAssistTask(task, overlay) : []),
    [task, overlay],
  );

  const portalPreviewValues = useMemo(() => {
    if (!task || !mapping) return {};
    const rec: Record<string, string> = {};
    for (const f of mapping.fields) {
      rec[f.portalFieldKey] = resolveInsurancePortalFieldValue(task, f) || "—";
    }
    return rec;
  }, [task, mapping]);

  if (!task) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">
        Insurance assist task not found.
      </div>
    );
  }

  const approved = effectivePortalFillApproved(task, overlay);
  const queueTab = deriveInsuranceAssistTab(task, overlay);
  const next = nextActionInsuranceAssist(task, overlay);
  const mappingActive = mapping?.active !== false;

  const submitFeedback = () => {
    if (!fbDesc.trim()) return;
    const issue: ClaimFeedbackIssue = {
      code: fbCode.trim() || "DEMO-FB",
      description: fbDesc.trim(),
      resolutionHint: fbHint.trim() || "Review CRM invoice and attachments.",
    };
    attachFeedback(task.id, issue);
    setFbDesc("");
    setFbHint("");
  };

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/insurance-assist">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Insurance Assist
          </Link>
        </Button>
        <Badge variant="outline" className="text-[11px]">
          Queue: {queueTab.replace(/_/g, " ")}
        </Badge>
      </div>

      <PageHeader
        eyebrow="Insurance assist"
        title={task.title}
        description={`${task.carrier ?? "Insurer not selected"} · ${ACTION_LABEL[task.portalAction]} · Policy ${task.policyNumberMasked}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href={`/demo-portals/telus?task=${task.id}`}>
                <ExternalLink className="h-4 w-4" aria-hidden />
                Open demo TELUS portal
              </Link>
            </Button>
            <Button variant={approved ? "secondary" : "default"} size="sm" onClick={() => approvePortalFill(task.id, !approved)}>
              <ClipboardCheck className="h-4 w-4" aria-hidden />
              {approved ? "Revoke portal approval" : "Approve portal fill"}
            </Button>
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2 rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm">
        <span className="font-medium text-foreground">Next action:</span>
        <span className="text-muted-foreground">{next}</span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center gap-2 space-y-0">
              <WorkflowStatusBadge status={task.status} />
              <WorkflowKindBadge kind={task.kind} />
              <PriorityBadge priority={task.priority} />
              {overlay.portalFilled ? (
                <Badge variant="success">
                  <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden />
                  Portal filled
                </Badge>
              ) : null}
              {overlay.needsCorrection ? <Badge variant="warning">Needs correction</Badge> : null}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="CRM invoice / reference" value={task.crmInvoiceReference ?? "—"} mono />
                <Field label="Confirmation # (CRM / carrier)" value={task.externalReference ?? "—"} mono />
                <Field label="Estimated coverage (CAD)" value={task.estimatedCoverageCad != null ? `$${task.estimatedCoverageCad}` : "—"} />
                <Field label="Last portal sync" value={task.lastPortalSyncAt ? formatDateTime(task.lastPortalSyncAt) : "—"} />
              </div>
              {task.notes ? (
                <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Notes: </span>
                  {task.notes}
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Insurer portal target</CardTitle>
              <CardDescription>Portal mapping version must be active before autofill runs.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {mapping ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-foreground">{mapping.name}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">{mapping.code}</p>
                    </div>
                    <Badge variant={mappingActive ? "success" : "danger"}>
                      {mappingActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={mapping.portalUrlDemoPath}>
                      Open mapped demo URL
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                  </Button>
                </>
              ) : (
                <p className="text-sm text-red-700">Mapping not found for this task.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Claim line summary</CardTitle>
              <CardDescription>Line amounts mirror CRM billing export — ClinicBridge does not post invoices.</CardDescription>
            </CardHeader>
            <CardContent className="px-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Line</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Amount (CAD)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {task.claimLines.map((line) => (
                    <TableRow key={line.id}>
                      <TableCell className="font-mono text-xs">{line.id}</TableCell>
                      <TableCell>{line.description}</TableCell>
                      <TableCell className="text-right tabular-nums">{line.amountCad.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {task.claimLines.length === 0 ? (
                <p className="px-6 py-4 text-sm text-muted-foreground">No claim lines yet.</p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Required portal fields</CardTitle>
              <CardDescription>
                Review parsed values before opening the carrier portal. Mark low-confidence rows reviewed.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {task.extractedPortalFields.length === 0 ? (
                <p className="text-sm text-muted-foreground">No extracted portal fields on this task.</p>
              ) : (
                task.extractedPortalFields.map((row) => {
                  const reviewed = overlay.reviewedPortalFieldKeys.includes(row.key);
                  const low = row.confidence < LOW_CONFIDENCE_INSURANCE_THRESHOLD && row.value.trim();
                  return (
                    <div
                      key={row.key}
                      className={cn(
                        "flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between",
                        low && !reviewed ? "border-amber-300 bg-amber-50/40" : "bg-card",
                      )}
                    >
                      <div>
                        <p className="text-xs font-semibold text-foreground">
                          {row.label}
                          {row.required ? <span className="text-red-600"> *</span> : null}
                        </p>
                        <p className="font-mono text-sm text-muted-foreground">{row.value || "—"}</p>
                        <p className="text-[11px] text-muted-foreground">
                          Confidence {Math.round(row.confidence * 100)}%
                          {reviewed ? " · reviewed" : ""}
                        </p>
                      </div>
                      {low ? (
                        <Button
                          variant={reviewed ? "secondary" : "outline"}
                          size="sm"
                          disabled={reviewed}
                          onClick={() => markPortalFieldReviewed(task.id, row.key)}
                        >
                          Mark reviewed
                        </Button>
                      ) : null}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden />
                Validation
              </CardTitle>
              <CardDescription>Rules: insurer selected; CRM invoice recommended; portal mapping active; lines & portal fields complete.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {automationIssues.length === 0 ? (
                <p className="text-sm text-muted-foreground">No automation validation issues.</p>
              ) : (
                automationIssues.map((issue) => (
                  <div key={issue.id} className="rounded-lg border border-border bg-card p-3 shadow-soft">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          issue.severity === "error"
                            ? "danger"
                            : issue.severity === "warning"
                              ? "warning"
                              : "info"
                        }
                      >
                        {issue.severity}
                      </Badge>
                      <code className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                        {issue.field}
                      </code>
                    </div>
                    <p className="mt-2 text-sm text-foreground">{issue.message}</p>
                    {issue.suggestedFix ? (
                      <p className="mt-1 text-xs text-muted-foreground">Suggested fix: {issue.suggestedFix}</p>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Portal autofill preview</CardTitle>
              <CardDescription>
                Resolved values for <span className="font-mono">{mapping?.code ?? task.portalMappingCode}</span>
              </CardDescription>
            </CardHeader>
            <CardContent>
              {mapping ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {mapping.fields.map((field) => (
                    <AutofilledField
                      key={field.id}
                      label={field.portalFieldLabel}
                      value={portalPreviewValues[field.portalFieldKey] ?? "—"}
                      sourcePath={field.sourcePath}
                      required={field.required}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No mapping fields to preview.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Claim feedback</CardTitle>
              <CardDescription>
                Attach carrier feedback to suggest a correction workflow (demo). Feedback issues do not change CRM billing.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {task.feedbackIssues.length === 0 ? (
                <p className="text-sm text-muted-foreground">No feedback issues on file.</p>
              ) : (
                <ul className="space-y-3">
                  {task.feedbackIssues.map((fb) => (
                    <li key={fb.code + fb.description} className="rounded-lg border border-border p-3">
                      <Badge variant="warning" className="font-mono text-[11px]">
                        {fb.code}
                      </Badge>
                      <p className="mt-1 text-sm font-medium text-foreground">{fb.description}</p>
                      <p className="text-xs text-muted-foreground">Hint: {fb.resolutionHint}</p>
                    </li>
                  ))}
                </ul>
              )}
              <Separator />
              <div className="grid gap-2 sm:grid-cols-3">
                <Input placeholder="Code" value={fbCode} onChange={(e) => setFbCode(e.target.value)} />
                <Input
                  className="sm:col-span-2"
                  placeholder="Description"
                  value={fbDesc}
                  onChange={(e) => setFbDesc(e.target.value)}
                />
                <Input
                  className="sm:col-span-3"
                  placeholder="Resolution hint"
                  value={fbHint}
                  onChange={(e) => setFbHint(e.target.value)}
                />
              </div>
              <Button type="button" variant="outline" onClick={submitFeedback}>
                Attach feedback (demo)
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Workflow timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <Timeline events={task.timeline} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Patient reference</CardTitle>
              <CardDescription>Thin CRM pointer — patient record lives in the CRM.</CardDescription>
            </CardHeader>
            <CardContent>
              <PatientRefCell patientRef={task.patientRef} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ops actions</CardTitle>
              <CardDescription>Demo-only state transitions (sessionStorage).</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/demo-portals/telus?task=${task.id}`}>
                  <ShieldCheck className="h-4 w-4" aria-hidden />
                  Open demo TELUS portal
                </Link>
              </Button>
              <Button variant="outline" size="sm" disabled={overlay.portalFilled} onClick={() => markPortalFilled(task.id)}>
                Mark portal filled
              </Button>
              <div className="flex gap-2">
                <Input
                  placeholder="Confirmation #"
                  value={confirmInput}
                  onChange={(e) => setConfirmInput(e.target.value)}
                />
                <Button type="button" onClick={() => recordConfirmationNumber(task.id, confirmInput)}>
                  Save
                </Button>
              </div>
              <Button variant="outline" size="sm" onClick={() => markNeedsCorrection(task.id)}>
                Mark needs correction
              </Button>
              <Button size="sm" onClick={() => completeTask(task.id)}>
                Complete task
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tags</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {task.tags.map((tag) => (
                  <Badge key={tag} variant="outline">
                    #{tag}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className={cn("mt-1 text-sm text-foreground", mono && "font-mono text-xs")}>{value}</dd>
    </div>
  );
}
