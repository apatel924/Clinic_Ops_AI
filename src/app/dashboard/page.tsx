import Link from "next/link";
import {
  AlarmClock,
  ArrowRight,
  ClipboardList,
  Timer,
  FileSearch,
  FileWarning,
  Glasses,
  Inbox,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { MetricCard } from "@/components/dashboard/metric-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  WorkflowKindBadge,
  WorkflowStatusBadge,
  PriorityBadge,
} from "@/components/status-badges";
import { PatientRefCell } from "@/components/patient-ref-cell";
import { Badge } from "@/components/ui/badge";

import {
  externalWorkflowTasks,
  labOrderAutomations,
  redoRemakeTasks,
  insuranceAssistTasks,
  documentRecords,
  automationLogs,
} from "@/data";
import { formatDate, formatDateTime, relativeTime } from "@/lib/utils";

export const metadata = { title: "Dashboard · ClinicBridge" };

export default function DashboardPage() {
  /* ----------------------------- Metrics ---------------------------------- */

  const labOrdersInProgress = labOrderAutomations.filter((o) =>
    ["queued", "submitted", "in_progress", "awaiting_lab"].includes(o.status),
  );
  const awaitingLabSubmission = labOrderAutomations.filter((o) =>
    ["draft", "queued"].includes(o.status),
  );
  const redosActive = redoRemakeTasks.filter((r) => r.status !== "completed" && r.status !== "cancelled");
  const labDelayAlerts = labOrderAutomations.filter((o) => o.isDelayed);
  const insuranceToday = insuranceAssistTasks; // demo: all tasks count as "today"
  const claimFeedbackIssues = insuranceAssistTasks.reduce(
    (n, t) => n + t.feedbackIssues.length,
    0,
  );
  const docsParsedToday = documentRecords.filter((d) =>
    ["parsed", "matched"].includes(d.status),
  );
  const unmatchedDocs = documentRecords.filter(
    (d) => d.status === "unmatched" || d.status === "needs_review",
  );

  /* --------------------------- Priority tasks ----------------------------- */

  const priorityTasks = [...externalWorkflowTasks]
    .filter((t) => t.status !== "completed" && t.status !== "cancelled")
    .sort((a, b) => {
      const order = { urgent: 0, high: 1, normal: 2, low: 3 } as const;
      const cmp = order[a.priority] - order[b.priority];
      if (cmp !== 0) return cmp;
      return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
    })
    .slice(0, 6);

  /* ----------------------- Lab order timing alerts ------------------------ */

  const labTimingAlerts = labOrderAutomations
    .filter((o) => o.expectedReadyAt && o.status !== "completed")
    .sort((a, b) => new Date(a.expectedReadyAt!).getTime() - new Date(b.expectedReadyAt!).getTime())
    .slice(0, 5);

  /* ------------------------------ Recent ---------------------------------- */

  const recentLogs = [...automationLogs]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 6);

  return (
    <>
      <PageHeader
        eyebrow="Operational overview"
        title="External workflow desk"
        description="A live view of every clinic workflow ClinicBridge runs around the CRM — lab submissions, redos, insurance assist, and document intake. The CRM remains the source of truth for patient records and billing."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/workflow-tasks">
                <ClipboardList className="h-4 w-4" aria-hidden />
                All tasks
              </Link>
            </Button>
            <Button asChild>
              <Link href="/lab-orders">
                <Glasses className="h-4 w-4" aria-hidden />
                New lab order
              </Link>
            </Button>
          </>
        }
      />

      {/* -------------------- Middleware-specific KPI cards -------------------- */}

      <section
        aria-label="Operational metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <MetricCard
          label="Lab Orders In Progress"
          value={labOrdersInProgress.length}
          hint={`${labOrdersInProgress.filter((o) => o.priority === "urgent" || o.priority === "high").length} high priority`}
          icon={Glasses}
          tone="info"
        />
        <MetricCard
          label="Awaiting Lab Submission"
          value={awaitingLabSubmission.length}
          hint="Drafts and queued orders"
          icon={Truck}
          tone="default"
        />
        <MetricCard
          label="Redos / Remakes Active"
          value={redosActive.length}
          hint={`${redosActive.filter((r) => r.priority === "urgent").length} urgent`}
          icon={RotateCcw}
          tone="warning"
        />
        <MetricCard
          label="Lab Delay Alerts"
          value={labDelayAlerts.length}
          hint="Past expected ready date"
          icon={AlarmClock}
          tone="danger"
        />

        <MetricCard
          label="Insurance Assists Today"
          value={insuranceToday.length}
          hint="Eligibility · pre-determination · claims"
          icon={ShieldCheck}
          tone="info"
        />
        <MetricCard
          label="Claim Feedback Issues"
          value={claimFeedbackIssues}
          hint="Pending clinic response"
          icon={ShieldAlert}
          tone="danger"
        />
        <MetricCard
          label="Documents Parsed Today"
          value={docsParsedToday.length}
          hint="Lab confirmations · feedback · invoices"
          icon={FileSearch}
          tone="success"
        />
        <MetricCard
          label="Unmatched Documents"
          value={unmatchedDocs.length}
          hint="Needs reviewer to link to a task"
          icon={Inbox}
          tone="warning"
        />
      </section>

      {/* -------------- Priority external workflow tasks + recent ------------- */}

      <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Priority External Workflow Tasks</CardTitle>
              <CardDescription>
                Highest-priority open tasks across labs, insurance, and document intake.
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/workflow-tasks">
                View all
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <ul className="divide-y divide-border/70">
              {priorityTasks.map((task) => (
                <li
                  key={task.id}
                  className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{task.title}</span>
                      <WorkflowKindBadge kind={task.kind} />
                      <PriorityBadge priority={task.priority} />
                    </div>
                    <PatientRefCell patientRef={task.patientRef} />
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <WorkflowStatusBadge status={task.status} />
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Updated {relativeTime(task.updatedAt)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-teal-700" aria-hidden />
              Recent Automation Activity
            </CardTitle>
            <CardDescription>
              Last automation runs across lab and insurance portals.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <ul className="divide-y divide-border/70">
              {recentLogs.map((log) => (
                <li key={log.id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-foreground">{log.action}</span>
                    <Badge
                      variant={
                        log.outcome === "ok"
                          ? "success"
                          : log.outcome === "failed"
                          ? "danger"
                          : log.outcome === "needs_review"
                          ? "warning"
                          : "info"
                      }
                    >
                      {log.outcome.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDateTime(log.at)} · {log.surface.replace("_", " ")} ·{" "}
                    {(log.durationMs / 1000).toFixed(1)}s
                  </p>
                  {log.notes ? (
                    <p className="mt-1 text-xs text-muted-foreground">{log.notes}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>

      {/* ----------------- Lab timing alerts + redo snapshot ----------------- */}

      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Timer className="h-4 w-4 text-amber-700" aria-hidden />
                Lab Order Timing Alerts
              </CardTitle>
              <CardDescription>
                Orders ranked by expected ready date. Delays surface at the top.
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/lab-orders">
                Open lab orders
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <ul className="divide-y divide-border/70">
              {labTimingAlerts.map((order) => (
                <li key={order.id} className="px-5 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/lab-orders/${order.id}`}
                      className="text-sm font-medium text-foreground hover:underline"
                    >
                      {order.title}
                    </Link>
                    {order.isDelayed ? (
                      <Badge variant="danger">Delayed</Badge>
                    ) : (
                      <Badge variant="info">On track</Badge>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {order.labName} · Expected {formatDate(order.expectedReadyAt)} ·{" "}
                    {order.patientRef.displayName}
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileWarning className="h-4 w-4 text-red-700" aria-hidden />
                Redo / Remake Snapshot
              </CardTitle>
              <CardDescription>
                Active redos with reason codes and lab cost responsibility.
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/redos">
                Open redos
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <ul className="divide-y divide-border/70">
              {redoRemakeTasks
                .filter((r) => r.status !== "completed")
                .map((redo) => (
                  <li key={redo.id} className="px-5 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium text-foreground">{redo.title}</span>
                      <WorkflowStatusBadge status={redo.status} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Reason: {redo.reason.replace(/_/g, " ")} · Remake #{redo.remakeNumber} ·{" "}
                      {redo.labCoversCost ? "Lab covers cost" : "Clinic absorbs cost"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Patient: {redo.patientRef.displayName} ({redo.patientRef.externalCrmId})
                    </p>
                  </li>
                ))}
            </ul>
          </CardContent>
        </Card>
      </section>
    </>
  );
}
