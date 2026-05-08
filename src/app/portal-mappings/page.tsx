import Link from "next/link";
import { ExternalLink, Plug, Plus } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { portalMappings } from "@/data";
import { formatDate } from "@/lib/utils";
import type { PortalFieldMapping } from "@/domain/types";

export const metadata = { title: "Portal Mappings · ClinicBridge" };

const SOURCE_LABEL: Record<PortalFieldMapping["sourceKind"], string> = {
  patient_reference: "Patient ref",
  rx_snapshot: "Rx snapshot",
  frame_catalog: "Frame catalog",
  lab_account: "Lab account",
  insurance_policy: "Insurance policy",
  constant: "Constant",
  computed: "Computed",
};

export default function PortalMappingsPage() {
  return (
    <>
      <PageHeader
        eyebrow="External portal connectors"
        title="Portal Mappings"
        description="External labs and carrier portals are controlled through `PortalMapping`s. Each mapping declares how ClinicBridge fields populate a portal form. The first version uses demo portals only."
        actions={
          <Button>
            <Plus className="h-4 w-4" aria-hidden />
            New mapping
          </Button>
        }
      />

      <div className="space-y-6">
        {portalMappings.map((mapping) => (
          <Card key={mapping.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="font-mono text-[11px]">
                  {mapping.code}
                </Badge>
                <Badge variant={mapping.surface === "lab" ? "info" : "default"}>
                  {mapping.surface === "lab" ? "Lab portal" : "Insurance portal"}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Updated {formatDate(mapping.updatedAt)}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Plug className="h-4 w-4 text-teal-700" aria-hidden />
                    {mapping.name}
                  </CardTitle>
                  <CardDescription>
                    Used for workflow kinds:{" "}
                    {mapping.workflowKinds.map((k) => k.replace(/_/g, " ")).join(", ")}
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href={mapping.portalUrlDemoPath}>
                    Open demo portal
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Portal field</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Path</TableHead>
                    <TableHead>Transform</TableHead>
                    <TableHead>Required</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mapping.fields.map((f) => (
                    <TableRow key={f.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-foreground">
                            {f.portalFieldLabel}
                          </span>
                          <code className="text-[11px] text-muted-foreground">
                            {f.portalFieldKey}
                          </code>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{SOURCE_LABEL[f.sourceKind]}</Badge>
                      </TableCell>
                      <TableCell>
                        <code className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                          {f.sourcePath}
                        </code>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {f.transform ? (
                          <Badge variant="outline">{f.transform}</Badge>
                        ) : (
                          <span className="text-xs">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {f.required ? (
                          <Badge variant="default">required</Badge>
                        ) : (
                          <Badge variant="muted">optional</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {f.notes ?? "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
