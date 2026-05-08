"use client";

import Link from "next/link";
import { useCallback, useMemo, useState, type ComponentProps, type ComponentType } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  FileText,
  Inbox,
  Loader2,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DocumentStatusBadge } from "@/components/status-badges";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, formatDateTime } from "@/lib/utils";
import { useDemoDocumentParse } from "@/context/demo-document-parse-context";
import { documentTemplates } from "@/data/documents";
import type { DocumentRecord } from "@/domain/types";
import {
  DEMO_WINK_ORDER_EXPORT_TEXT,
  WINK_DEMO_PARSE_STEPS,
  parseWinkOrderDemoDocument,
  type ParsedFieldStatus,
} from "@/lib/document-template-automation";

const KIND_LABEL: Record<DocumentRecord["kind"], string> = {
  lab_confirmation: "Lab confirmation",
  lab_invoice: "Lab invoice",
  claim_feedback: "Claim feedback",
  predetermination_response: "Predetermination response",
  rx_referral: "Rx / referral",
  frame_warranty: "Frame warranty",
};

const SOURCE_META: Record<
  DocumentRecord["source"],
  { label: string; Icon: ComponentType<{ className?: string }> }
> = {
  email_inbox: { label: "Email inbox", Icon: FileText },
  lab_portal: { label: "Lab portal", Icon: FileText },
  insurance_portal: { label: "Insurance portal", Icon: ShieldCheck },
  manual_upload: { label: "Manual upload", Icon: Upload },
};

function statusBadgeVariant(
  status: ParsedFieldStatus,
): ComponentProps<typeof Badge>["variant"] {
  if (status === "accepted") return "success";
  if (status === "needs_review") return "warning";
  return "danger";
}

export function DocumentsDemoClient() {
  const {
    mergedDocuments,
    bundlesByDocumentId,
    uploadedPlaceholders,
    commitParsedDemoResult,
    registerUploadedPlaceholder,
    resetDemoDocuments,
  } = useDemoDocumentParse();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  const [isParsing, setIsParsing] = useState(false);
  const [parseProgressStep, setParseProgressStep] = useState(0);

  const selectedBundle = selectedDocId ? bundlesByDocumentId[selectedDocId] : undefined;
  const selectedDoc = useMemo(
    () => mergedDocuments.find((d) => d.id === selectedDocId),
    [mergedDocuments, selectedDocId],
  );

  const openDrawerFor = (docId: string) => {
    setSelectedDocId(docId);
    setDrawerOpen(true);
  };

  const runWinkPdfDemoParse = useCallback(async () => {
    setIsParsing(true);
    setParseProgressStep(0);
    const delaysMs = 420;
    for (let i = 0; i < WINK_DEMO_PARSE_STEPS.length; i++) {
      await new Promise((r) => setTimeout(r, delaysMs));
      setParseProgressStep(i + 1);
    }

    const base = Date.now();
    const docId = `doc_demo_${base}`;
    const labId = `lab_demo_${base}`;
    const receivedAt = new Date().toISOString();

    const result = parseWinkOrderDemoDocument({
      text: DEMO_WINK_ORDER_EXPORT_TEXT,
      templates: documentTemplates,
      documentId: docId,
      labOrderId: labId,
      fileName: `wink-order-demo-${base}.pdf`,
      receivedAt,
    });

    if (result) {
      commitParsedDemoResult(result);
      openDrawerFor(docId);
    }

    setIsParsing(false);
  }, [commitParsedDemoResult]);

  const onDropUpload = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f?.name) registerUploadedPlaceholder(f.name);
  };

  const unmatchedCount = mergedDocuments.filter(
    (d) => d.status === "unmatched" || d.status === "needs_review",
  ).length;

  return (
    <>
      <PageHeader
        eyebrow="Document intake"
        title="Documents"
        description="Inbound PDFs from labs, carriers, and email inboxes. Parsing is simulated in this demo — Run Wink PDF Demo Parse uses deterministic template detection on synthetic export text."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => resetDemoDocuments()}>
              Reset demo data
            </Button>
            <Button disabled={isParsing} onClick={() => void runWinkPdfDemoParse()}>
              {isParsing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Parsing…
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4" aria-hidden />
                  Run Wink PDF Demo Parse
                </>
              )}
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Upload documents</CardTitle>
            <CardDescription>
              PDF ingestion is not wired yet — drops register a placeholder row only.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <label
              className={cn(
                "flex min-h-[140px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-muted/30 px-4 py-8 text-center transition-colors hover:border-teal-400/60 hover:bg-teal-50/40",
                isParsing && "pointer-events-none opacity-60",
              )}
              onDragOver={(e) => e.preventDefault()}
              onDrop={onDropUpload}
            >
              <Upload className="mb-2 h-8 w-8 text-muted-foreground" aria-hidden />
              <p className="text-sm font-medium text-foreground">
                Drag & drop PDFs here or choose file
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Demo only — files are not parsed or uploaded.
              </p>
              <input
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f?.name) registerUploadedPlaceholder(f.name);
                  e.target.value = "";
                }}
              />
            </label>

            {uploadedPlaceholders.length > 0 ? (
              <ul className="mt-4 space-y-2 border-t border-border pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Queued (placeholder)
                </p>
                {uploadedPlaceholders.map((u) => (
                  <li
                    key={u.id}
                    className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-sm"
                  >
                    <span className="truncate font-medium">{u.fileName}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(u.receivedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}

            {isParsing ? (
              <div className="mt-6 rounded-xl border border-border bg-card p-4">
                <p className="text-sm font-semibold text-foreground">Parsing progress</p>
                <ol className="mt-3 space-y-2">
                  {WINK_DEMO_PARSE_STEPS.map((label, i) => (
                    <li key={label} className="flex items-center gap-2 text-sm">
                      {i < parseProgressStep ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                      ) : i === parseProgressStep && isParsing ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-teal-700" aria-hidden />
                      ) : (
                        <span className="h-4 w-4 shrink-0 rounded-full border border-border" />
                      )}
                      <span
                        className={cn(
                          i < parseProgressStep ? "text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {label}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <SummaryCard
            icon={FileText}
            label="Documents tracked"
            value={mergedDocuments.length}
            hint={`${documentTemplates.length} templates active`}
          />
          <SummaryCard
            icon={Inbox}
            label="Unmatched / needs review"
            value={unmatchedCount}
            hint="Pending reviewer to link"
          />
          <SummaryCard
            icon={ShieldCheck}
            label="Matched to a task"
            value={mergedDocuments.filter((d) => d.status === "matched").length}
            hint="Includes demo parses"
          />
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Document list</CardTitle>
            <CardDescription>Select a row to review extraction details when available.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Document</TableHead>
                <TableHead>Kind</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Template</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Matched task</TableHead>
                <TableHead>Received</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {mergedDocuments.map((doc) => {
                const sourceMeta = SOURCE_META[doc.source];
                const SourceIcon = sourceMeta.Icon;
                const template = documentTemplates.find((t) => t.id === doc.templateId);
                const hasBundle = Boolean(bundlesByDocumentId[doc.id]);
                return (
                  <TableRow
                    key={doc.id}
                    className={cn("cursor-pointer hover:bg-muted/50", hasBundle && "bg-teal-50/30")}
                    onClick={() => openDrawerFor(doc.id)}
                  >
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground">{doc.fileName}</span>
                        <span className="text-[11px] text-muted-foreground">
                          {doc.id} · {doc.pageCount} page{doc.pageCount === 1 ? "" : "s"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{KIND_LABEL[doc.kind]}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                        <SourceIcon className="h-3.5 w-3.5" aria-hidden />
                        {sourceMeta.label}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {template ? (
                        <Badge variant="outline" className="font-mono text-[11px]">
                          {template.code}
                        </Badge>
                      ) : (
                        <span className="text-xs">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <DocumentStatusBadge status={doc.status} />
                    </TableCell>
                    <TableCell>
                      {doc.matchedTaskId ? (
                        <Link
                          href={hrefForTask(doc.matchedTaskId)}
                          className="inline-flex items-center gap-1 text-sm text-teal-700 hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {doc.matchedTaskId}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                        </Link>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDateTime(doc.receivedAt)}
                    </TableCell>
                    <TableCell>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>How document intake works</CardTitle>
          <CardDescription>
            Production flow matches PDF text against templates (`detectTemplateFromText`), extracts
            fields (`extractFieldsFromTemplate`), normalizes Wink exports (`normalizeWinkOrderFields`),
            then materializes a lab-order automation (`createLabOrderFromParsedDocument`).
          </CardDescription>
        </CardHeader>
      </Card>

      {drawerOpen ? (
        <>
          <button
            type="button"
            aria-label="Close document review"
            className="fixed inset-0 z-40 bg-slate-900/40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            className="fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-lg flex-col border-l border-border bg-card shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="doc-review-title"
          >
            <div className="flex items-start justify-between gap-2 border-b border-border px-5 py-4">
              <div>
                <p id="doc-review-title" className="text-lg font-semibold text-foreground">
                  Document review
                </p>
                <p className="text-xs text-muted-foreground">
                  {selectedDoc?.fileName ?? selectedDocId}
                </p>
              </div>
              <Button variant="ghost" size="icon" aria-label="Close" onClick={() => setDrawerOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {!selectedDoc ? (
                <p className="text-sm text-muted-foreground">No document selected.</p>
              ) : !selectedBundle ? (
                <div className="space-y-3 text-sm text-muted-foreground">
                  <p>
                    This document has no demo parse bundle yet (seed data). Use{" "}
                    <strong className="text-foreground">Run Wink PDF Demo Parse</strong> or open the
                    matched lab task from the list.
                  </p>
                  {selectedDoc.matchedTaskId ? (
                    <Button asChild>
                      <Link href={hrefForTask(selectedDoc.matchedTaskId)}>
                        Open matched task
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-6">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Template
                    </p>
                    <Badge variant="outline" className="mt-1 font-mono">
                      WINK_ORDER_V1
                    </Badge>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Extracted fields
                    </p>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Label</TableHead>
                          <TableHead>Value</TableHead>
                          <TableHead className="text-right">Conf.</TableHead>
                          <TableHead>Section</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedBundle.displayFields.map((row) => (
                          <TableRow key={row.key}>
                            <TableCell className="max-w-[100px] text-xs font-medium">{row.label}</TableCell>
                            <TableCell className="max-w-[120px] truncate text-xs">{row.value || "—"}</TableCell>
                            <TableCell className="text-right text-xs">
                              {Math.round(row.confidence * 100)}%
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">{row.sourceSection}</TableCell>
                            <TableCell>
                              <Badge variant={statusBadgeVariant(row.status)} className="text-[10px] capitalize">
                                {row.status.replace("_", " ")}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Validation (automation)
                    </p>
                    {selectedBundle.validationIssues.length === 0 ? (
                      <p className="mt-2 text-sm text-muted-foreground">No blocking automation checks.</p>
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {selectedBundle.validationIssues.map((issue) => (
                          <li
                            key={issue.id}
                            className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm"
                          >
                            <Badge
                              variant={
                                issue.severity === "error"
                                  ? "danger"
                                  : issue.severity === "warning"
                                    ? "warning"
                                    : "info"
                              }
                              className="mb-1"
                            >
                              {issue.severity}
                            </Badge>
                            <p className="text-foreground">{issue.message}</p>
                            <code className="text-[11px] text-muted-foreground">{issue.field}</code>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <Button className="w-full" asChild>
                    <Link href={`/lab-orders/${selectedBundle.labOrder.id}`}>
                      Review lab order
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          </aside>
        </>
      ) : null}
    </>
  );
}

function hrefForTask(taskId: string) {
  if (taskId.startsWith("lab_") || taskId.startsWith("redo_")) return `/lab-orders/${taskId}`;
  if (taskId.startsWith("ins_")) return `/insurance-assist/${taskId}`;
  return `/workflow-tasks`;
}

interface SummaryCardProps {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: number | string;
  hint?: string;
}
function SummaryCard({ icon: Icon, label, value, hint }: SummaryCardProps) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex items-start justify-between">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-50 text-teal-700 ring-1 ring-teal-100">
            <Icon className="h-4 w-4" aria-hidden />
          </span>
        </div>
        <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground">{value}</p>
        {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}
