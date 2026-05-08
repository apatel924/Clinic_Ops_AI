"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  LayoutGrid,
  Rows3,
  Search,
  ShieldCheck,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PatientRefCell } from "@/components/patient-ref-cell";
import {
  PriorityBadge,
  WorkflowKindBadge,
  WorkflowStatusBadge,
} from "@/components/status-badges";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useInsuranceAssistMock } from "@/context/insurance-assist-mock-context";
import type { InsuranceAssistTask } from "@/domain/types";
import {
  deriveInsuranceAssistTab,
  feedbackSummary,
  nextActionInsuranceAssist,
  type InsuranceAssistTab,
} from "@/lib/insurance-assist-pipeline";
import { cn, formatDateTime } from "@/lib/utils";

const TAB_LABELS: { id: InsuranceAssistTab; label: string }[] = [
  { id: "draft", label: "Draft" },
  { id: "needs_review", label: "Needs Review" },
  { id: "ready_portal", label: "Ready for Portal" },
  { id: "portal_filled", label: "Portal Filled" },
  { id: "feedback_received", label: "Feedback Received" },
  { id: "needs_correction", label: "Needs Correction" },
  { id: "completed", label: "Completed" },
];

const ACTION_LABEL: Record<InsuranceAssistTask["portalAction"], string> = {
  eligibility_check: "Eligibility",
  predetermination: "Predetermination",
  claim_submission: "Claim submission",
  claim_status_check: "Claim status",
  feedback_review: "Feedback review",
};

type LayoutMode = "table" | "cards";

function matchesSearch(task: InsuranceAssistTask, q: string): boolean {
  if (!q.trim()) return true;
  const s = q.trim().toLowerCase();
  const parts = [
    task.patientRef.displayName,
    task.patientRef.externalCrmId,
    task.crmInvoiceReference,
    task.carrier,
    task.externalReference,
    task.id,
    task.policyNumberMasked,
  ];
  return parts.some((p) => p?.toLowerCase().includes(s));
}

export function InsuranceAssistModule() {
  const { mergedTasks, getOverlay, resetInsuranceAssistDemo } = useInsuranceAssistMock();
  const [tab, setTab] = useState<InsuranceAssistTab>("ready_portal");
  const [search, setSearch] = useState("");
  const [layout, setLayout] = useState<LayoutMode>("table");

  const sorted = useMemo(
    () =>
      [...mergedTasks].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    [mergedTasks],
  );

  const tabCounts = useMemo(() => {
    const counts: Record<InsuranceAssistTab, number> = {
      draft: 0,
      needs_review: 0,
      ready_portal: 0,
      portal_filled: 0,
      feedback_received: 0,
      needs_correction: 0,
      completed: 0,
    };
    for (const task of mergedTasks) {
      const t = deriveInsuranceAssistTab(task, getOverlay(task.id));
      counts[t] += 1;
    }
    return counts;
  }, [mergedTasks, getOverlay]);

  const filtered = useMemo(() => {
    return sorted.filter((task) => {
      const bucket = deriveInsuranceAssistTab(task, getOverlay(task.id));
      if (bucket !== tab) return false;
      return matchesSearch(task, search);
    });
  }, [sorted, tab, search, getOverlay]);

  const feedbackOpen = mergedTasks.reduce((n, t) => n + t.feedbackIssues.length, 0);

  return (
    <>
      <PageHeader
        eyebrow="Carrier portal automation"
        title="Insurance Assist"
        description="Prepare and autofill external insurance portals using manual entry, CRM exports, or parsed PDFs. This module does not bill patients or replace CRM invoices — billing stays in the CRM."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => resetInsuranceAssistDemo()}>
              Reset demo state
            </Button>
            <Button>
              <ShieldCheck className="h-4 w-4" aria-hidden />
              New assist task
            </Button>
          </div>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Active tasks" value={mergedTasks.filter((t) => t.status !== "completed").length} />
        <Stat label="Feedback lines open" value={feedbackOpen} tone="danger" />
        <Stat label="Carriers in dataset" value={new Set(mergedTasks.map((t) => t.carrier).filter(Boolean)).size} />
      </div>

      <div className="mb-4 flex flex-wrap gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {TAB_LABELS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              tab === t.id
                ? "border-teal-700 bg-teal-700 text-white"
                : "border-border bg-card text-muted-foreground hover:bg-muted/60",
            )}
          >
            {t.label}
            <span className="ml-1.5 rounded-full bg-black/10 px-1.5 py-px text-[10px] tabular-nums dark:bg-white/15">
              {tabCounts[t.id]}
            </span>
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative min-w-[200px] flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Patient, CRM invoice, insurer, confirmation #…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search insurance assist"
          />
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant={layout === "table" ? "secondary" : "outline"}
            size="sm"
            onClick={() => setLayout("table")}
          >
            <Rows3 className="mr-1 h-4 w-4" aria-hidden />
            Table
          </Button>
          <Button
            type="button"
            variant={layout === "cards" ? "secondary" : "outline"}
            size="sm"
            onClick={() => setLayout("cards")}
          >
            <LayoutGrid className="mr-1 h-4 w-4" aria-hidden />
            Cards
          </Button>
        </div>
      </div>

      {layout === "table" ? (
        <Card>
          <CardContent className="px-0 pb-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Insurer</TableHead>
                  <TableHead>Claim type</TableHead>
                  <TableHead>CRM invoice</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Next action</TableHead>
                  <TableHead>Feedback</TableHead>
                  <TableHead className="text-right">Open</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((task) => (
                  <InsuranceRow key={task.id} task={task} overlayFn={getOverlay} />
                ))}
              </TableBody>
            </Table>
            {filtered.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-muted-foreground">
                No tasks in this queue match your search.
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((task) => (
            <InsuranceCard key={task.id} task={task} overlayFn={getOverlay} />
          ))}
          {filtered.length === 0 ? (
            <p className="col-span-full py-10 text-center text-sm text-muted-foreground">
              No tasks in this queue match your search.
            </p>
          ) : null}
        </div>
      )}
    </>
  );
}

function InsuranceRow({
  task,
  overlayFn,
}: {
  task: InsuranceAssistTask;
  overlayFn: (id: string) => import("@/lib/insurance-assist-validation").InsuranceAssistMockOverlay;
}) {
  const overlay = overlayFn(task.id);
  const next = nextActionInsuranceAssist(task, overlay);
  const fb = feedbackSummary(task);

  return (
    <TableRow className="hover:bg-muted/40">
      <TableCell className="max-w-[200px]">
        <PatientRefCell patientRef={task.patientRef} />
      </TableCell>
      <TableCell>
        <Badge variant="outline" className="font-mono text-[11px]">
          {task.carrier ?? "—"}
        </Badge>
      </TableCell>
      <TableCell className="text-muted-foreground">{ACTION_LABEL[task.portalAction]}</TableCell>
      <TableCell className="font-mono text-xs text-muted-foreground">
        {task.crmInvoiceReference ?? "—"}
      </TableCell>
      <TableCell>
        <div className="flex flex-col gap-1">
          <WorkflowStatusBadge status={task.status} />
          <WorkflowKindBadge kind={task.kind} />
        </div>
      </TableCell>
      <TableCell className="max-w-[220px] text-xs text-muted-foreground">{next}</TableCell>
      <TableCell className="max-w-[200px] text-xs">
        {fb ? <span className="text-amber-900">{fb}</span> : <span className="text-muted-foreground">—</span>}
      </TableCell>
      <TableCell className="text-right">
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/insurance-assist/${task.id}`}>
            Open
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Button>
      </TableCell>
    </TableRow>
  );
}

function InsuranceCard({
  task,
  overlayFn,
}: {
  task: InsuranceAssistTask;
  overlayFn: (id: string) => import("@/lib/insurance-assist-validation").InsuranceAssistMockOverlay;
}) {
  const overlay = overlayFn(task.id);
  const next = nextActionInsuranceAssist(task, overlay);
  const fb = feedbackSummary(task);

  return (
    <Card className="shadow-soft">
      <CardContent className="space-y-3 pt-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <Badge variant="outline" className="font-mono text-[11px]">
            {task.carrier ?? "Draft"}
          </Badge>
          <WorkflowStatusBadge status={task.status} />
        </div>
        <PatientRefCell patientRef={task.patientRef} />
        <div className="grid gap-1 text-xs">
          <p>
            <span className="text-muted-foreground">Claim type: </span>
            <span className="font-medium text-foreground">{ACTION_LABEL[task.portalAction]}</span>
          </p>
          <p>
            <span className="text-muted-foreground">CRM invoice: </span>
            <span className="font-mono text-foreground">{task.crmInvoiceReference ?? "—"}</span>
          </p>
          <p>
            <span className="text-muted-foreground">Updated: </span>
            {formatDateTime(task.updatedAt)}
          </p>
        </div>
        <p className="border-t border-border pt-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Next: </span>
          {next}
        </p>
        {fb ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] text-amber-950">
            {fb}
          </p>
        ) : null}
        <Button size="sm" className="w-full" asChild>
          <Link href={`/insurance-assist/${task.id}`}>
            Open task
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function Stat({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number | string;
  tone?: "default" | "danger";
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-2 text-3xl font-semibold tracking-tight",
          tone === "danger" ? "text-red-700" : "text-foreground",
        )}
      >
        {value}
      </p>
    </div>
  );
}
