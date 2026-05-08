import { FileCode2, Plus } from "lucide-react";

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
import { documentTemplates } from "@/data";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Templates · ClinicBridge" };

const STRATEGY_LABEL: Record<string, string> = {
  regex: "Regex",
  anchor_offset: "Anchor + offset",
  table_column: "Table column",
  keyword_lookup: "Keyword lookup",
};

export default function TemplatesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Document parsing"
        title="Document Templates"
        description="Each inbound PDF is parsed using a `DocumentTemplate` made of `ExtractionRule`s. Templates determine how lab confirmations, claim feedback, and CRM exports turn into structured data ClinicBridge can use."
        actions={
          <Button>
            <Plus className="h-4 w-4" aria-hidden />
            New template
          </Button>
        }
      />

      <div className="space-y-6">
        {documentTemplates.map((tpl) => (
          <Card key={tpl.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="font-mono text-[11px]">
                  {tpl.code}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Updated {formatDate(tpl.updatedAt)}
                </span>
              </div>
              <CardTitle className="flex items-center gap-2 pt-2">
                <FileCode2 className="h-4 w-4 text-teal-700" aria-hidden />
                {tpl.name}
              </CardTitle>
              <CardDescription>{tpl.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Applies to:
                </span>
                {tpl.appliesTo.map((kind) => (
                  <Badge key={kind} variant="secondary">
                    {kind.replace(/_/g, " ")}
                  </Badge>
                ))}
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Field</TableHead>
                    <TableHead>Strategy</TableHead>
                    <TableHead>Pattern</TableHead>
                    <TableHead>Required</TableHead>
                    <TableHead>Example</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tpl.rules.map((rule) => (
                    <TableRow key={rule.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-foreground">{rule.label}</span>
                          <code className="text-[11px] text-muted-foreground">{rule.fieldKey}</code>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{STRATEGY_LABEL[rule.strategy]}</Badge>
                      </TableCell>
                      <TableCell>
                        <code className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                          {rule.pattern}
                        </code>
                      </TableCell>
                      <TableCell>
                        {rule.required ? (
                          <Badge variant="default">required</Badge>
                        ) : (
                          <Badge variant="muted">optional</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {rule.exampleValue ?? "—"}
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
