"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  LayoutGrid,
  Plus,
  Rows3,
  Search,
  SlidersHorizontal,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLabOrdersMock } from "@/context/lab-orders-mock-context";
import type { PersistedLabOrderPatch } from "@/context/lab-orders-mock-context";
import { useDemoDocumentParse } from "@/context/demo-document-parse-context";
import { labDirectoryLabels } from "@/data/lab-orders";
import type { LabOrderAutomation, RedoRemakeTask, WorkflowStatus } from "@/domain/types";
import { cn, formatDate } from "@/lib/utils";
import {
  buildEffectiveLabOrder,
  deriveLabOrderTab,
  nextActionLabOrder,
  nextActionRedo,
  type LabOrdersTab,
} from "@/lib/lab-order-pipeline";
import { LOW_CONFIDENCE_THRESHOLD } from "@/lib/lab-order-validation";
import { WorkflowStatusBadge } from "@/components/status-badges";

const TAB_LABELS: { id: LabOrdersTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "needs_review", label: "Needs Review" },
  { id: "ready_portal", label: "Ready for Lab Portal" },
  { id: "submitted", label: "Submitted" },
  { id: "waiting_lab", label: "Waiting on Lab" },
  { id: "delayed", label: "Delayed" },
  { id: "received", label: "Received" },
  { id: "ready_pickup", label: "Ready for Pickup" },
  { id: "redos", label: "Redos" },
];

type OrderTypeFilter =
  | "all"
  | "frame_only"
  | "lens_sv"
  | "lens_pr"
  | "lens_other";

type LayoutMode = "split" | "cards";

function matchesOrderType(order: LabOrderAutomation, f: OrderTypeFilter): boolean {
  if (f === "all") return true;
  if (f === "frame_only") return order.category === "frame_only";
  if (f === "lens_sv") return order.category === "lens_order" && order.lensType === "single_vision";
  if (f === "lens_pr") return order.category === "lens_order" && order.lensType === "progressive";
  return (
    order.category === "lens_order" &&
    order.lensType !== "single_vision" &&
    order.lensType !== "progressive"
  );
}

function matchesSearch(order: LabOrderAutomation, q: string): boolean {
  if (!q.trim()) return true;
  const s = q.trim().toLowerCase();
  const parts = [
    order.patientRef.displayName,
    order.patientRef.externalCrmId,
    order.crmOrderReference,
    order.labOrderNumber,
    order.externalReference,
    order.id,
  ];
  return parts.some((p) => p?.toLowerCase().includes(s));
}

function matchesSearchRedo(
  redo: RedoRemakeTask,
  q: string,
  resolveLabOrder: (id: string) => LabOrderAutomation | undefined,
): boolean {
  if (!q.trim()) return true;
  const s = q.trim().toLowerCase();
  const orig = resolveLabOrder(redo.originalLabOrderId);
  const parts = [
    redo.patientRef.displayName,
    redo.patientRef.externalCrmId,
    redo.id,
    redo.originalLabOrderId,
    orig?.crmOrderReference,
    orig?.labOrderNumber,
  ];
  return parts.some((p) => p?.toLowerCase().includes(s));
}

function delayRiskLabel(order: LabOrderAutomation): string {
  if (order.isDelayed) return "Overdue";
  if (order.delayRisk === "high") return "High";
  if (order.delayRisk === "medium") return "Medium";
  return "Low";
}

function delayRiskBadgeVariant(order: LabOrderAutomation): React.ComponentProps<typeof Badge>["variant"] {
  if (order.isDelayed) return "danger";
  if (order.delayRisk === "high") return "warning";
  if (order.delayRisk === "medium") return "secondary";
  return "muted";
}

export function LabOrdersModule() {
  const { getPatch, allRedos } = useLabOrdersMock();
  const { mergedLabOrders, getLabOrderMerged } = useDemoDocumentParse();
  const [tab, setTab] = useState<LabOrdersTab>("all");
  const [search, setSearch] = useState("");
  const [labFilter, setLabFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<WorkflowStatus | "all">("all");
  const [orderTypeFilter, setOrderTypeFilter] = useState<OrderTypeFilter>("all");
  const [delayRiskFilter, setDelayRiskFilter] = useState<LabOrderAutomation["delayRisk"] | "all" | "overdue">(
    "all",
  );
  const [layout, setLayout] = useState<LayoutMode>("split");

  const labs = useMemo(() => labDirectoryLabels(mergedLabOrders), [mergedLabOrders]);

  const filteredOrders = useMemo(() => {
    return mergedLabOrders.filter((order) => {
      const patch = getPatch(order.id);
      const derivedTab = deriveLabOrderTab(order, patch.overlay);

      if (tab !== "all" && tab !== "redos") {
        if (derivedTab !== tab) return false;
      }

      if (labFilter !== "all" && order.labName !== labFilter) return false;
      if (statusFilter !== "all" && order.status !== statusFilter) return false;
      if (!matchesOrderType(order, orderTypeFilter)) return false;
      if (delayRiskFilter === "overdue" && !order.isDelayed) return false;
      if (
        delayRiskFilter !== "all" &&
        delayRiskFilter !== "overdue" &&
        order.delayRisk !== delayRiskFilter
      ) {
        return false;
      }
      return matchesSearch(order, search);
    });
  }, [mergedLabOrders, tab, labFilter, statusFilter, orderTypeFilter, delayRiskFilter, search, getPatch]);

  const filteredRedos = useMemo(() => {
    return allRedos.filter((redo) => {
      if (tab !== "all" && tab !== "redos") return false;
      return matchesSearchRedo(redo, search, getLabOrderMerged);
    });
  }, [allRedos, tab, search, getLabOrderMerged]);

  const rowsForView = useMemo(() => {
    if (tab === "redos") {
      return filteredRedos.map((r) => ({ type: "redo" as const, redo: r }));
    }
    if (tab === "all") {
      const orderRows = filteredOrders.map((o) => ({ type: "order" as const, order: o }));
      const redoRows = filteredRedos.map((r) => ({ type: "redo" as const, redo: r }));
      return [...orderRows, ...redoRows];
    }
    return filteredOrders.map((o) => ({ type: "order" as const, order: o }));
  }, [tab, filteredOrders, filteredRedos]);

  const tabCounts = useMemo(() => {
    const counts: Partial<Record<LabOrdersTab, number>> = {
      all: mergedLabOrders.length + allRedos.length,
      redos: allRedos.length,
    };
    for (const t of TAB_LABELS) {
      if (t.id !== "all" && t.id !== "redos") {
        counts[t.id] = 0;
      }
    }
    for (const o of mergedLabOrders) {
      const p = getPatch(o.id);
      const d = deriveLabOrderTab(o, p.overlay);
      counts[d] = (counts[d] ?? 0) + 1;
    }
    return counts;
  }, [mergedLabOrders, allRedos, getPatch]);

  return (
    <>
      <PageHeader
        eyebrow="Lab automation"
        title="Lab Orders"
        description="External lab-order automation — portal submission, confirmations, delays, and pickups. This module does not replace CRM order management; the CRM remains source of truth."
        actions={
          <>
            <Button variant="outline" size="sm" className="hidden sm:inline-flex">
              Export CSV (demo)
            </Button>
            <Button>
              <Plus className="h-4 w-4" aria-hidden />
              New lab order
            </Button>
          </>
        }
      />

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
              {tabCounts[t.id] ?? 0}
            </span>
          </button>
        ))}
      </div>

      <Card className="mb-4">
        <CardContent className="flex flex-col gap-4 pt-5 md:flex-row md:flex-wrap md:items-end">
          <div className="relative min-w-[200px] flex-1 md:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search patient, CRM order ID, lab #…"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search lab orders"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <FilterSelect
              icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
              label="Lab"
              value={labFilter}
              onChange={setLabFilter}
              options={[
                { value: "all", label: "All labs" },
                ...labs.map((l) => ({ value: l, label: l })),
              ]}
            />
            <FilterSelect
              label="Status"
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as WorkflowStatus | "all")}
              options={[
                { value: "all", label: "All statuses" },
                { value: "draft", label: "Draft" },
                { value: "queued", label: "Queued" },
                { value: "submitted", label: "Submitted" },
                { value: "in_progress", label: "In progress" },
                { value: "awaiting_lab", label: "Awaiting lab" },
                { value: "blocked", label: "Blocked" },
                { value: "completed", label: "Completed" },
              ]}
            />
            <FilterSelect
              label="Order type"
              value={orderTypeFilter}
              onChange={(v) => setOrderTypeFilter(v as OrderTypeFilter)}
              options={[
                { value: "all", label: "All types" },
                { value: "frame_only", label: "Frame only" },
                { value: "lens_sv", label: "Lens · single vision" },
                { value: "lens_pr", label: "Lens · progressive" },
                { value: "lens_other", label: "Lens · other" },
              ]}
            />
            <FilterSelect
              label="Delay risk"
              value={delayRiskFilter}
              onChange={(v) =>
                setDelayRiskFilter(v as LabOrderAutomation["delayRisk"] | "all" | "overdue")
              }
              options={[
                { value: "all", label: "Any risk" },
                { value: "low", label: "Low" },
                { value: "medium", label: "Medium" },
                { value: "high", label: "High" },
                { value: "overdue", label: "SLA overdue" },
              ]}
            />
          </div>

          <div className="ml-auto flex rounded-lg border border-border p-0.5">
            <button
              type="button"
              aria-label="Split layout"
              onClick={() => setLayout("split")}
              className={cn(
                "rounded-md px-2 py-1",
                layout === "split" ? "bg-teal-700 text-white" : "text-muted-foreground",
              )}
            >
              <Rows3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Cards layout"
              onClick={() => setLayout("cards")}
              className={cn(
                "rounded-md px-2 py-1",
                layout === "cards" ? "bg-teal-700 text-white" : "text-muted-foreground",
              )}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Desktop: table */}
      <Card className={cn(layout === "cards" ? "hidden" : "hidden md:block")}>
        <CardContent className="px-0 pb-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>CRM order</TableHead>
                <TableHead>Lab</TableHead>
                <TableHead>Order type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Expected ready</TableHead>
                <TableHead>Delay risk</TableHead>
                <TableHead>Next action</TableHead>
                <TableHead className="text-right">Open</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rowsForView.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="py-10 text-center text-sm text-muted-foreground">
                    No lab orders match these filters.
                  </TableCell>
                </TableRow>
              ) : (
                rowsForView.map((row) =>
                  row.type === "order" ? (
                    <OrderTableRow key={row.order.id} order={row.order} getPatch={getPatch} />
                  ) : (
                    <RedoTableRow
                      key={row.redo.id}
                      redo={row.redo}
                      resolveLabOrder={getLabOrderMerged}
                    />
                  ),
                )
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Mobile cards — or full card grid */}
      <div
        className={cn(
          "grid gap-3",
          layout === "cards" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1 md:hidden",
        )}
      >
        {rowsForView.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No lab orders match these filters.
            </CardContent>
          </Card>
        ) : (
          rowsForView.map((row) =>
            row.type === "order" ? (
              <OrderCard key={row.order.id} order={row.order} getPatch={getPatch} />
            ) : (
              <RedoCard key={row.redo.id} redo={row.redo} resolveLabOrder={getLabOrderMerged} />
            ),
          )
        )}
      </div>
    </>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  icon,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  icon?: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
      <span className="flex items-center gap-1">
        {icon}
        {label}
      </span>
      <select
        className="h-9 min-w-[140px] rounded-lg border border-border bg-background px-2 text-xs font-medium text-foreground"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function orderTypeLabel(order: LabOrderAutomation) {
  if (order.category === "frame_only") return "Frame only";
  return `Lens · ${order.lensType.replace("_", " ")}`;
}

function OrderTableRow({
  order,
  getPatch,
}: {
  order: LabOrderAutomation;
  getPatch: (id: string) => PersistedLabOrderPatch;
}) {
  const patch = getPatch(order.id);
  const eff = buildEffectiveLabOrder(order, patch.overlay);
  const next = nextActionLabOrder(order, patch.overlay);

  return (
    <TableRow>
      <TableCell className="font-medium text-foreground">{order.patientRef.displayName}</TableCell>
      <TableCell>
        <div className="flex flex-col text-xs">
          <span className="font-mono text-foreground">{order.crmOrderReference}</span>
          <span className="text-muted-foreground">{order.patientRef.externalCrmId}</span>
        </div>
      </TableCell>
      <TableCell className="max-w-[140px] truncate text-sm">{order.labName || "—"}</TableCell>
      <TableCell className="text-xs text-muted-foreground">{orderTypeLabel(order)}</TableCell>
      <TableCell>
        <WorkflowStatusBadge status={order.status} />
      </TableCell>
      <TableCell className="text-xs text-muted-foreground">{formatDate(eff.submittedAt)}</TableCell>
      <TableCell className="text-xs text-muted-foreground">{formatDate(order.expectedReadyAt)}</TableCell>
      <TableCell>
        <Badge variant={delayRiskBadgeVariant(order)}>{delayRiskLabel(order)}</Badge>
      </TableCell>
      <TableCell className="max-w-[180px] text-xs text-muted-foreground">{next}</TableCell>
      <TableCell className="text-right">
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/lab-orders/${order.id}`}>
            Open
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </TableCell>
    </TableRow>
  );
}

function RedoTableRow({
  redo,
  resolveLabOrder,
}: {
  redo: RedoRemakeTask;
  resolveLabOrder: (id: string) => LabOrderAutomation | undefined;
}) {
  const orig = resolveLabOrder(redo.originalLabOrderId);
  const next = nextActionRedo(redo);

  return (
    <TableRow className="bg-teal-50/40 dark:bg-teal-950/20">
      <TableCell className="font-medium text-foreground">{redo.patientRef.displayName}</TableCell>
      <TableCell>
        <div className="flex flex-col text-xs">
          <span className="font-mono text-foreground">{orig?.crmOrderReference ?? "—"}</span>
          <span className="text-muted-foreground">Redo {redo.id}</span>
        </div>
      </TableCell>
      <TableCell className="max-w-[140px] truncate text-sm">{orig?.labName ?? "—"}</TableCell>
      <TableCell>
        <Badge variant="outline">Redo</Badge>
      </TableCell>
      <TableCell>
        <WorkflowStatusBadge status={redo.status} />
      </TableCell>
      <TableCell className="text-xs text-muted-foreground">{formatDate(redo.createdAt)}</TableCell>
      <TableCell className="text-xs text-muted-foreground">—</TableCell>
      <TableCell>
        <Badge variant="muted">Remake</Badge>
      </TableCell>
      <TableCell className="max-w-[180px] text-xs text-muted-foreground">{next}</TableCell>
      <TableCell className="text-right">
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/lab-orders/${redo.id}`}>
            Open
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </TableCell>
    </TableRow>
  );
}

function OrderCard({
  order,
  getPatch,
  compact,
}: {
  order: LabOrderAutomation;
  getPatch: (id: string) => PersistedLabOrderPatch;
  compact?: boolean;
}) {
  const patch = getPatch(order.id);
  const eff = buildEffectiveLabOrder(order, patch.overlay);
  const next = nextActionLabOrder(order, patch.overlay);
  const lowConfidence = order.extractedFields.filter((f) => f.confidence < LOW_CONFIDENCE_THRESHOLD);

  return (
    <Card className={cn(compact && "shadow-soft")}>
      <CardContent className={cn("space-y-3", compact ? "p-4" : "p-5")}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-foreground">{order.patientRef.displayName}</p>
            <p className="text-xs text-muted-foreground">{order.patientRef.externalCrmId}</p>
          </div>
          <WorkflowStatusBadge status={order.status} />
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <p className="text-muted-foreground">CRM order</p>
            <p className="font-mono font-medium text-foreground">{order.crmOrderReference}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Lab</p>
            <p className="font-medium text-foreground">{order.labName || "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Order type</p>
            <p className="text-foreground">{orderTypeLabel(order)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Delay risk</p>
            <Badge variant={delayRiskBadgeVariant(order)} className="mt-0.5">
              {delayRiskLabel(order)}
            </Badge>
          </div>
          <div>
            <p className="text-muted-foreground">Submitted</p>
            <p className="text-foreground">{formatDate(eff.submittedAt)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Expected ready</p>
            <p className="text-foreground">{formatDate(order.expectedReadyAt)}</p>
          </div>
        </div>
        {lowConfidence.length > 0 ? (
          <p className="text-[11px] text-amber-800">
            {lowConfidence.length} extracted field{lowConfidence.length === 1 ? "" : "s"} below{" "}
            {Math.round(LOW_CONFIDENCE_THRESHOLD * 100)}% confidence
          </p>
        ) : null}
        <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
          <p className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Next: </span>
            {next}
          </p>
          <Button size="sm" asChild>
            <Link href={`/lab-orders/${order.id}`}>
              Open
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function RedoCard({
  redo,
  compact,
  resolveLabOrder,
}: {
  redo: RedoRemakeTask;
  compact?: boolean;
  resolveLabOrder: (id: string) => LabOrderAutomation | undefined;
}) {
  const orig = resolveLabOrder(redo.originalLabOrderId);
  const next = nextActionRedo(redo);

  return (
    <Card className={cn("border-teal-200/80", compact && "shadow-soft")}>
      <CardContent className={cn("space-y-3", compact ? "p-4" : "p-5")}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <Badge variant="outline" className="mb-1">
              Redo
            </Badge>
            <p className="text-sm font-semibold text-foreground">{redo.patientRef.displayName}</p>
            <p className="text-xs text-muted-foreground">{redo.reason.replace(/_/g, " ")}</p>
          </div>
          <WorkflowStatusBadge status={redo.status} />
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <p className="text-muted-foreground">CRM order</p>
            <p className="font-mono font-medium text-foreground">{orig?.crmOrderReference ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Lab</p>
            <p className="font-medium text-foreground">{orig?.labName ?? "—"}</p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
          <p className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Next: </span>
            {next}
          </p>
          <Button size="sm" asChild>
            <Link href={`/lab-orders/${redo.id}`}>
              Open
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
