import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PatientRefCell } from "@/components/patient-ref-cell";
import {
  PriorityBadge,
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
import { redoRemakeTasks } from "@/data";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Redos · ClinicBridge" };

const REASON_LABEL: Record<(typeof redoRemakeTasks)[number]["reason"], string> = {
  rx_mismatch: "Rx mismatch",
  frame_damaged: "Frame damaged",
  lens_chip: "Lens chip",
  patient_adaptation: "Patient adaptation",
  lab_error: "Lab error",
  wrong_coating: "Wrong coating",
};

export default function RedosPage() {
  const redos = [...redoRemakeTasks].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
  const labCovers = redos.filter((r) => r.labCoversCost).length;
  const clinicCovers = redos.filter((r) => !r.labCoversCost).length;

  return (
    <>
      <PageHeader
        eyebrow="Redo / remake tracking"
        title="Redos"
        description="Tracking of redos and remakes against existing lab orders. Each redo carries a reason code and a flag for who absorbs the cost — useful for monthly lab quality reviews."
        actions={
          <Button>
            <RotateCcw className="h-4 w-4" aria-hidden />
            Open redo
          </Button>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Total redos" value={redos.length} />
        <Stat label="Lab covers cost" value={labCovers} hint="Remakes billed back to lab" />
        <Stat label="Clinic absorbs cost" value={clinicCovers} hint="Tracked for quarterly review" />
      </div>

      <Card>
        <CardContent className="px-0 pb-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Redo</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Original order</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Cost</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Due</TableHead>
                <TableHead className="text-right">Open</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {redos.map((redo) => (
                <TableRow key={redo.id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium text-foreground">{redo.title}</span>
                      <span className="text-[11px] text-muted-foreground">
                        {redo.id} · Remake #{redo.remakeNumber}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <PatientRefCell patientRef={redo.patientRef} />
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/lab-orders/${redo.originalLabOrderId}`}
                      className="text-sm text-teal-700 hover:underline"
                    >
                      {redo.originalLabOrderId}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {REASON_LABEL[redo.reason]}
                  </TableCell>
                  <TableCell>
                    {redo.labCoversCost ? (
                      <Badge variant="success">Lab covers</Badge>
                    ) : (
                      <Badge variant="muted">Clinic absorbs</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <WorkflowStatusBadge status={redo.status} />
                  </TableCell>
                  <TableCell>
                    <PriorityBadge priority={redo.priority} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(redo.dueAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/lab-orders/${redo.id}`}>
                        Open
                        <ArrowRight className="h-4 w-4" aria-hidden />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: number | string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
