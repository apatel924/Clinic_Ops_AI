import Link from "next/link";
import { ArrowRight, Filter } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  PriorityBadge,
  WorkflowKindBadge,
  WorkflowStatusBadge,
} from "@/components/status-badges";
import { PatientRefCell } from "@/components/patient-ref-cell";
import { Button } from "@/components/ui/button";

import { externalWorkflowTasks } from "@/data";
import { formatDate, relativeTime } from "@/lib/utils";

export const metadata = { title: "Workflow Tasks · ClinicBridge" };

function detailHrefFor(task: (typeof externalWorkflowTasks)[number]) {
  switch (task.kind) {
    case "lab_order":
    case "lab_redo":
      return `/lab-orders/${task.id}`;
    case "insurance_assist":
      return `/insurance-assist/${task.id}`;
    default:
      return null;
  }
}

export default function WorkflowTasksPage() {
  const tasks = [...externalWorkflowTasks].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

  return (
    <>
      <PageHeader
        eyebrow="External workflows"
        title="Workflow Tasks"
        description="Every external workflow task ClinicBridge runs around the CRM. Each task is one of: lab order, redo, insurance assist, document intake, or portal autofill."
        actions={
          <Button variant="outline">
            <Filter className="h-4 w-4" aria-hidden />
            Filter
          </Button>
        }
      />

      <Card>
        <CardContent className="px-0 pb-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Task</TableHead>
                <TableHead>Kind</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Due</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Open</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.map((task) => {
                const href = detailHrefFor(task);
                return (
                  <TableRow key={task.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground">{task.title}</span>
                        <span className="text-[11px] text-muted-foreground">
                          {task.id}
                          {task.externalReference ? ` · ${task.externalReference}` : ""}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <WorkflowKindBadge kind={task.kind} />
                    </TableCell>
                    <TableCell>
                      <PatientRefCell patientRef={task.patientRef} />
                    </TableCell>
                    <TableCell>
                      <WorkflowStatusBadge status={task.status} />
                    </TableCell>
                    <TableCell>
                      <PriorityBadge priority={task.priority} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {task.dueAt ? formatDate(task.dueAt) : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {relativeTime(task.updatedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      {href ? (
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={href}>
                            Open
                            <ArrowRight className="h-4 w-4" aria-hidden />
                          </Link>
                        </Button>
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
    </>
  );
}
