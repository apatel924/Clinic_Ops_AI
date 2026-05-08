"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  PackageCheck,
  RotateCcw,
  Send,
  Sparkles,
  Truck,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { AutofilledField } from "@/components/demo-portals/autofilled-field";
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
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLabOrdersMock } from "@/context/lab-orders-mock-context";
import { useDemoDocumentParse } from "@/context/demo-document-parse-context";
import { documentRecords } from "@/data/documents";
import { getPortalMapping } from "@/data/portal-mappings";
import type { LabOrderAutomation, RedoRemakeTask } from "@/domain/types";
import { cn, formatDate, formatDateTime } from "@/lib/utils";
import {
  buildEffectiveLabOrder,
  labTimingEvents,
  nextActionLabOrder,
} from "@/lib/lab-order-pipeline";
import {
  LOW_CONFIDENCE_THRESHOLD,
  effectivePortalFillApproved,
  mergeValidationPanels,
  validateLabOrderAutomation,
  validateRedoRemakeTask,
} from "@/lib/lab-order-validation";

interface LabOrderDetailClientProps {
  labOrderId?: string;
  redoId?: string;
}

export function LabOrderDetailClient({ labOrderId, redoId }: LabOrderDetailClientProps) {
  const {
    getPatch,
    markExtractedFieldReviewed,
    setPortalFillApproved,
    markSubmittedToLab,
    markLabConfirmationReceived,
    markReceivedByClinic,
    markReadyForPickup,
    createRedoFromOrder,
    allRedos,
  } = useLabOrdersMock();

  const { getLabOrderMerged } = useDemoDocumentParse();

  const redo = redoId ? allRedos.find((r) => r.id === redoId) : undefined;
  const labOrder = labOrderId ? getLabOrderMerged(labOrderId) : undefined;

  const [redoNotice, setRedoNotice] = useState<string | null>(null);

  if (redo) {
    return <RedoDetailView redo={redo} redoNotice={redoNotice} resolveLabOrder={getLabOrderMerged} />;
  }

  if (!labOrder) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">Lab order not found.</div>
    );
  }

  return (
    <LabOrderBody
      resolvedLab={labOrder}
      getPatch={getPatch}
      markExtractedFieldReviewed={markExtractedFieldReviewed}
      setPortalFillApproved={setPortalFillApproved}
      markSubmittedToLab={markSubmittedToLab}
      markLabConfirmationReceived={markLabConfirmationReceived}
      markReceivedByClinic={markReceivedByClinic}
      markReadyForPickup={markReadyForPickup}
      createRedoFromOrder={createRedoFromOrder}
      allRedos={allRedos}
      redoNotice={redoNotice}
      setRedoNotice={setRedoNotice}
    />
  );
}

function LabOrderBody({
  resolvedLab,
  getPatch,
  markExtractedFieldReviewed,
  setPortalFillApproved,
  markSubmittedToLab,
  markLabConfirmationReceived,
  markReceivedByClinic,
  markReadyForPickup,
  createRedoFromOrder,
  allRedos,
  redoNotice,
  setRedoNotice,
}: {
  resolvedLab: LabOrderAutomation;
  getPatch: ReturnType<typeof useLabOrdersMock>["getPatch"];
  markExtractedFieldReviewed: ReturnType<typeof useLabOrdersMock>["markExtractedFieldReviewed"];
  setPortalFillApproved: ReturnType<typeof useLabOrdersMock>["setPortalFillApproved"];
  markSubmittedToLab: ReturnType<typeof useLabOrdersMock>["markSubmittedToLab"];
  markLabConfirmationReceived: ReturnType<typeof useLabOrdersMock>["markLabConfirmationReceived"];
  markReceivedByClinic: ReturnType<typeof useLabOrdersMock>["markReceivedByClinic"];
  markReadyForPickup: ReturnType<typeof useLabOrdersMock>["markReadyForPickup"];
  createRedoFromOrder: ReturnType<typeof useLabOrdersMock>["createRedoFromOrder"];
  allRedos: RedoRemakeTask[];
  redoNotice: string | null;
  setRedoNotice: (s: string | null) => void;
}) {
  const patch = getPatch(resolvedLab.id);
  const overlay = patch.overlay;
  const eff = buildEffectiveLabOrder(resolvedLab, overlay);
  const automationIssues = validateLabOrderAutomation(resolvedLab, overlay);
  const validationIssues = mergeValidationPanels(automationIssues, resolvedLab.validationIssues);
  const timelineMerged = [...resolvedLab.timeline, ...patch.extraTimeline].sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime(),
  );
  const timing = labTimingEvents(resolvedLab, overlay);
  const linkedRedos = allRedos.filter((r) => r.originalLabOrderId === resolvedLab.id);
  const sourceDoc = resolvedLab.sourceDocumentId
    ? documentRecords.find((d) => d.id === resolvedLab.sourceDocumentId)
    : undefined;
  const matchedConfirmation = resolvedLab.matchedConfirmationDocumentId
    ? documentRecords.find((d) => d.id === resolvedLab.matchedConfirmationDocumentId)
    : undefined;

  const mapping = getPortalMapping("DEMO_WINK_LAB_ORDER_V1");
  const portalPreviewValues: Record<string, string> = {
    account_code: resolvedLab.labAccountCode || "—",
    patient_ref: resolvedLab.patientRef.externalCrmId,
    frame_sku: (resolvedLab.frameSku || "").toUpperCase(),
    lens_type: resolvedLab.lensType,
    od_sphere:
      resolvedLab.rxSnapshot?.od != null ? resolvedLab.rxSnapshot.od.sphere.toFixed(2) : "—",
    os_sphere:
      resolvedLab.rxSnapshot?.os != null ? resolvedLab.rxSnapshot.os.sphere.toFixed(2) : "—",
    pd: resolvedLab.rxSnapshot?.pd != null ? String(resolvedLab.rxSnapshot.pd) : "—",
    coatings: resolvedLab.lensCoatings.join(","),
  };

  const portalApproved = effectivePortalFillApproved(resolvedLab, overlay);

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/lab-orders">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Lab orders
          </Link>
        </Button>
      </div>

      <PageHeader
        eyebrow="External lab automation"
        title={resolvedLab.title}
        description={`Next step: ${nextActionLabOrder(resolvedLab, overlay)} · ${resolvedLab.labName || "Lab not selected"}`}
        actions={
          <Badge variant="outline" className="font-mono text-[11px]">
            {resolvedLab.crmOrderReference}
          </Badge>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2 rounded-2xl border border-border bg-muted/30 p-3">
        <Button
          size="sm"
          variant={portalApproved ? "secondary" : "default"}
          onClick={() => setPortalFillApproved(resolvedLab.id, !portalApproved)}
        >
          <ClipboardCheck className="h-4 w-4" aria-hidden />
          {portalApproved ? "Revoke portal approval" : "Approve lab portal fill"}
        </Button>
        <Button size="sm" variant="outline" onClick={() => markSubmittedToLab(resolvedLab.id)}>
          <Send className="h-4 w-4" aria-hidden />
          Mark submitted to lab
        </Button>
        <Button size="sm" variant="outline" onClick={() => markLabConfirmationReceived(resolvedLab.id)}>
          <CheckCircle2 className="h-4 w-4" aria-hidden />
          Lab confirmation received
        </Button>
        <Button size="sm" variant="outline" onClick={() => markReceivedByClinic(resolvedLab.id)}>
          <Truck className="h-4 w-4" aria-hidden />
          Received by clinic
        </Button>
        <Button size="sm" variant="outline" onClick={() => markReadyForPickup(resolvedLab.id)}>
          <PackageCheck className="h-4 w-4" aria-hidden />
          Ready for pickup
        </Button>
        <Button
          size="sm"
          variant="subtle"
          onClick={() => {
            const id = createRedoFromOrder(resolvedLab.id);
            setRedoNotice(id ? `Created redo ${id}` : "Could not create redo");
          }}
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
          Create redo
        </Button>
      </div>
      {redoNotice ? (
        <p className="mb-4 text-xs text-teal-800">{redoNotice}</p>
      ) : null}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <div className="flex flex-wrap gap-2">
            <WorkflowKindBadge kind={resolvedLab.kind} />
            <WorkflowStatusBadge status={resolvedLab.status} />
            <PriorityBadge priority={resolvedLab.priority} />
            {resolvedLab.isDelayed ? <Badge variant="danger">SLA overdue</Badge> : null}
            <Badge variant={resolvedLab.category === "frame_only" ? "secondary" : "outline"}>
              {resolvedLab.category === "frame_only" ? "Frame only" : "Lens order"}
            </Badge>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Patient reference</CardTitle>
              <CardDescription>
                Thin CRM pointer — ClinicBridge does not store full patient records.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PatientRefCell patientRef={resolvedLab.patientRef} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>CRM reference</CardTitle>
              <CardDescription>
                Optical order identifiers maintained by the clinic CRM (source of truth).
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <DetailKV label="CRM order reference" value={resolvedLab.crmOrderReference} />
              <DetailKV label="Patient CRM ID" value={resolvedLab.patientRef.externalCrmId} mono />
              <DetailKV label="Clinic location" value={resolvedLab.patientRef.clinicLocationCode} />
              <DetailKV label="Middleware task id" value={resolvedLab.id} mono />
              <DetailKV
                label="Lab order / carrier ref"
                value={resolvedLab.labOrderNumber ?? eff.labConfirmationNumber ?? "—"}
                mono
              />
              <DetailKV label="External reference" value={resolvedLab.externalReference ?? "—"} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Source document</CardTitle>
              <CardDescription>CRM export or intake PDF tied to this automation thread.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <DetailKV label="Document id" value={resolvedLab.sourceDocumentId ?? "—"} mono />
              <DetailKV
                label="Template"
                value={
                  resolvedLab.templateRecognized && resolvedLab.sourceTemplateCode
                    ? resolvedLab.sourceTemplateCode
                    : "Unrecognized"
                }
              />
              {sourceDoc ? (
                <p className="text-xs text-muted-foreground">
                  Linked inbox record: <span className="font-medium">{sourceDoc.fileName}</span>
                </p>
              ) : resolvedLab.sourceDocumentId ? (
                <p className="text-xs text-muted-foreground">
                  Synthetic export id — not present in the demo Documents inbox index.
                </p>
              ) : null}
              {matchedConfirmation ? (
                <p className="text-xs text-muted-foreground">
                  Confirmation PDF matched:{" "}
                  <span className="font-medium">{matchedConfirmation.fileName}</span>
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Extracted order fields</CardTitle>
              <CardDescription>
                Parser output — fields below {Math.round(LOW_CONFIDENCE_THRESHOLD * 100)}% confidence
                must be reviewed before portal fill.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Field</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Confidence</TableHead>
                    <TableHead className="text-right">Review</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resolvedLab.extractedFields.map((f) => {
                    const reviewed = overlay.reviewedExtractedFieldKeys.includes(f.key);
                    const low = f.confidence < LOW_CONFIDENCE_THRESHOLD;
                    return (
                      <TableRow key={f.key}>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">{f.label}</span>
                            <code className="text-[11px] text-muted-foreground">{f.key}</code>
                          </div>
                        </TableCell>
                        <TableCell>{f.value}</TableCell>
                        <TableCell>
                          <Badge variant={low ? "warning" : "success"}>
                            {Math.round(f.confidence * 100)}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {low ? (
                            reviewed ? (
                              <Badge variant="muted">Reviewed</Badge>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => markExtractedFieldReviewed(resolvedLab.id, f.key)}
                              >
                                Mark reviewed
                              </Button>
                            )
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Prescription snapshot</CardTitle>
              <CardDescription>Frozen when the automation thread opened.</CardDescription>
            </CardHeader>
            <CardContent>
              {resolvedLab.category === "frame_only" ? (
                <p className="text-sm text-muted-foreground">
                  Frame-only job — no Rx lenses submitted through ClinicBridge.
                </p>
              ) : resolvedLab.rxSnapshot ? (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Eye</TableHead>
                        <TableHead>Sphere</TableHead>
                        <TableHead>Cylinder</TableHead>
                        <TableHead>Axis</TableHead>
                        <TableHead>Add</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell className="font-medium">OD</TableCell>
                        <TableCell>{resolvedLab.rxSnapshot.od.sphere.toFixed(2)}</TableCell>
                        <TableCell>{resolvedLab.rxSnapshot.od.cylinder.toFixed(2)}</TableCell>
                        <TableCell>{resolvedLab.rxSnapshot.od.axis}</TableCell>
                        <TableCell>{resolvedLab.rxSnapshot.od.add?.toFixed(2) ?? "—"}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">OS</TableCell>
                        <TableCell>{resolvedLab.rxSnapshot.os.sphere.toFixed(2)}</TableCell>
                        <TableCell>{resolvedLab.rxSnapshot.os.cylinder.toFixed(2)}</TableCell>
                        <TableCell>{resolvedLab.rxSnapshot.os.axis}</TableCell>
                        <TableCell>{resolvedLab.rxSnapshot.os.add?.toFixed(2) ?? "—"}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                  <p className="mt-3 text-xs text-muted-foreground">
                    PD: {resolvedLab.rxSnapshot.pd != null ? `${resolvedLab.rxSnapshot.pd} mm` : "—"}
                  </p>
                </>
              ) : (
                <p className="text-sm text-destructive">Missing Rx snapshot for lens order.</p>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Frame selection</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <DetailKV label="SKU" value={resolvedLab.frameSku} mono />
                <p className="text-muted-foreground">{resolvedLab.frameDescription}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Lens selection</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <DetailKV label="Lens design" value={resolvedLab.lensType.replace(/_/g, " ")} />
                <DetailKV
                  label="Coatings / options"
                  value={resolvedLab.lensCoatings.join(", ") || "—"}
                />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Measurements</CardTitle>
              <CardDescription>Fitting heights, PD breakdown, and frame boxing.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-2">
              <DetailKV
                label="Fitting height"
                value={
                  resolvedLab.measurements.fittingHeightMm != null
                    ? `${resolvedLab.measurements.fittingHeightMm} mm`
                    : "—"
                }
              />
              <DetailKV
                label="Segment height"
                value={
                  resolvedLab.measurements.segmentHeightMm != null
                    ? `${resolvedLab.measurements.segmentHeightMm} mm`
                    : "—"
                }
              />
              <DetailKV
                label="Mono PD (OD / OS)"
                value={
                  resolvedLab.measurements.monoPdOdMm != null &&
                  resolvedLab.measurements.monoPdOsMm != null
                    ? `${resolvedLab.measurements.monoPdOdMm} / ${resolvedLab.measurements.monoPdOsMm} mm`
                    : "—"
                }
              />
              <DetailKV
                label="Bridge"
                value={
                  resolvedLab.measurements.bridgeMm != null
                    ? `${resolvedLab.measurements.bridgeMm} mm`
                    : "—"
                }
              />
              <DetailKV
                label="Box / lens height"
                value={
                  resolvedLab.measurements.lensHeightBoxMm != null
                    ? `${resolvedLab.measurements.lensHeightBoxMm} mm`
                    : "—"
                }
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden />
                Validation
              </CardTitle>
              <CardDescription>
                Automation checks plus CRM/lab messages blocking external submission.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {validationIssues.length === 0 ? (
                <p className="text-sm text-muted-foreground">No open validation issues.</p>
              ) : (
                validationIssues.map((issue) => (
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
                      <p className="mt-1 text-xs text-muted-foreground">{issue.suggestedFix}</p>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Lab timing timeline</CardTitle>
              <CardDescription>
                Middleware SLA checkpoints — not the CRM appointment schedule.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3">
                {timing.map((step) => (
                  <li key={step.label} className="flex gap-3">
                    <span
                      className={cn(
                        "mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full",
                        step.state === "done"
                          ? "bg-emerald-500"
                          : step.state === "current"
                            ? "bg-amber-500"
                            : "bg-border",
                      )}
                    />
                    <div>
                      <p className="text-sm font-medium text-foreground">{step.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {step.date ? formatDateTime(step.date) : "Pending"}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              <Separator className="my-4" />
              <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                <span>Submitted (effective): {formatDateTime(eff.submittedAt)}</span>
                <span>Expected ready: {formatDate(resolvedLab.expectedReadyAt)}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Redo / remake</CardTitle>
              <CardDescription>Open remakes spawned from this lab automation.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {linkedRedos.length === 0 ? (
                <p className="text-sm text-muted-foreground">No linked redos.</p>
              ) : (
                linkedRedos.map((r) => (
                  <Link
                    key={r.id}
                    href={`/lab-orders/${r.id}`}
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2 hover:bg-muted/40"
                  >
                    <span className="text-sm font-medium">{r.title}</span>
                    <WorkflowStatusBadge status={r.status} />
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-teal-700" aria-hidden />
                Portal autofill preview
              </CardTitle>
              <CardDescription>
                Read-only projection of DEMO_WINK_LAB_ORDER_V1 — actual submission happens in the demo
                portal.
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
                <p className="text-sm text-muted-foreground">Mapping not found.</p>
              )}
              <Button className="mt-4" variant="outline" size="sm" asChild>
                <Link href="/demo-portals/wink-lab">
                  Open Wink Lab demo portal
                  <ExternalLink className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Automation activity</CardTitle>
              <CardDescription>Combined CRM/lab/automation audit trail.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm">
                {timelineMerged.map((ev) => (
                  <li key={ev.id} className="border-l-2 border-border pl-3">
                    <p className="font-medium text-foreground">{ev.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(ev.at)} · {ev.actor} · {ev.channel.replace("_", " ")}
                    </p>
                    {ev.detail ? <p className="text-xs text-muted-foreground">{ev.detail}</p> : null}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Submission</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <DetailKV label="Method" value={resolvedLab.submissionMethod.replace(/_/g, " ")} />
              <DetailKV label="Lab account" value={resolvedLab.labAccountCode || "—"} mono />
              <DetailKV label="Portal approval" value={portalApproved ? "Approved" : "Pending"} />
              <DetailKV label="Submitted (effective)" value={formatDateTime(eff.submittedAt)} />
              <DetailKV label="Lab confirmation #" value={eff.labConfirmationNumber ?? "—"} mono />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick PDF</CardTitle>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full">
                <FileText className="h-4 w-4" aria-hidden />
                Generate lab PDF (demo)
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function DetailKV({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={cn("mt-0.5 text-sm text-foreground", mono && "font-mono text-xs")}>{value}</p>
    </div>
  );
}

function RedoDetailView({
  redo,
  redoNotice,
  resolveLabOrder,
}: {
  redo: RedoRemakeTask;
  redoNotice: string | null;
  resolveLabOrder: (id: string) => LabOrderAutomation | undefined;
}) {
  const orig = resolveLabOrder(redo.originalLabOrderId);
  const issues = validateRedoRemakeTask(redo);

  return (
    <>
      <div className="mb-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/lab-orders">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Lab orders
          </Link>
        </Button>
      </div>
      <PageHeader eyebrow="Redo / remake" title={redo.title} description={redo.rootCauseNotes ?? ""} />
      {redoNotice ? <p className="mb-4 text-xs text-teal-800">{redoNotice}</p> : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Patient reference</CardTitle>
          </CardHeader>
          <CardContent>
            <PatientRefCell patientRef={redo.patientRef} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Status</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <WorkflowKindBadge kind={redo.kind} />
            <WorkflowStatusBadge status={redo.status} />
            <PriorityBadge priority={redo.priority} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>CRM / original order</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <DetailKV label="Original lab automation" value={redo.originalLabOrderId} mono />
            <DetailKV label="CRM reference (from original)" value={orig?.crmOrderReference ?? "—"} mono />
            <DetailKV label="Redo reason" value={redo.reason.replace(/_/g, " ")} />
            <DetailKV label="Remake #" value={`${redo.remakeNumber}`} />
            <DetailKV label="Lab covers cost" value={redo.labCoversCost ? "Yes" : "No"} />
            <Button variant="outline" size="sm" className="justify-self-start" asChild>
              <Link href={`/lab-orders/${redo.originalLabOrderId}`}>Open original lab order</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Redo validation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {issues.length === 0 ? (
              <p className="text-sm text-muted-foreground">Redo linkage validated.</p>
            ) : (
              issues.map((i) => (
                <div key={i.id} className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">
                  {i.message}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {redo.timeline.map((ev) => (
                <li key={ev.id}>
                  <span className="font-medium">{ev.title}</span>
                  <span className="text-muted-foreground"> · {formatDateTime(ev.at)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
