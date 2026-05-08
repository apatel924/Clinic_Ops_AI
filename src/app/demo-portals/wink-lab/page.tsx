import Link from "next/link";
import { ArrowLeft, Send } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DemoPortalFrame } from "@/components/demo-portals/demo-portal-frame";
import { AutofilledField } from "@/components/demo-portals/autofilled-field";

import { getLabOrder, getPortalMapping } from "@/data";

export const metadata = { title: "Wink Lab demo portal · ClinicBridge" };

export default function WinkLabDemoPage() {
  const order = getLabOrder("lab_001")!;
  const mapping = getPortalMapping("DEMO_WINK_LAB_ORDER_V1")!;

  /**
   * Resolve each portal field's value off the lab order, demonstrating how the
   * `PortalFieldMapping` would drive a real autofill.
   */
  const fieldValues: Record<string, string> = {
    account_code: order.labAccountCode,
    patient_ref: order.patientRef.externalCrmId,
    frame_sku: order.frameSku.toUpperCase(),
    lens_type: order.lensType,
    od_sphere: order.rxSnapshot?.od?.sphere != null ? order.rxSnapshot.od.sphere.toFixed(2) : "—",
    os_sphere: order.rxSnapshot?.os?.sphere != null ? order.rxSnapshot.os.sphere.toFixed(2) : "—",
    pd: order.rxSnapshot?.pd != null ? String(order.rxSnapshot.pd) : "—",
    coatings: order.lensCoatings.join(","),
  };

  return (
    <>
      <div className="mb-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/portal-mappings">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to portal mappings
          </Link>
        </Button>
      </div>

      <PageHeader
        eyebrow="Demo portal"
        title="Wink Lab — order autofill"
        description="Static visualization of how ClinicBridge populates the Wink Lab portal for a lab order using the DEMO_WINK_LAB_ORDER_V1 mapping. No real submission is made."
      />

      <DemoPortalFrame
        portalName="Wink Lab Order Portal"
        portalSubtitle="Submit lab orders · sandbox tenant"
        portalUrl="https://demo.winklab.example/orders/new"
        mappingCode="DEMO_WINK_LAB_ORDER_V1"
      >
        <form className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {mapping.fields.map((field) => (
            <AutofilledField
              key={field.id}
              label={field.portalFieldLabel}
              value={fieldValues[field.portalFieldKey] ?? "—"}
              sourcePath={field.sourcePath}
              required={field.required}
            />
          ))}

          <div className="md:col-span-2">
            <label className="text-xs font-medium text-slate-700">Special instructions</label>
            <textarea
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-400"
              rows={3}
              defaultValue={order.notes ?? ""}
            />
          </div>

          <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
            <p className="text-xs text-slate-500">
              Submitting will create order under lab account{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5">{order.labAccountCode}</code>.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" type="button">
                Save draft
              </Button>
              <Button type="button">
                <Send className="h-4 w-4" aria-hidden />
                Submit order (demo)
              </Button>
            </div>
          </div>
        </form>
      </DemoPortalFrame>

      <Card className="mt-6">
        <CardContent className="pt-5 text-sm text-muted-foreground">
          <p>
            <span className="font-medium text-foreground">How this is wired:</span> ClinicBridge
            reads the values from the underlying <code>LabOrderAutomation</code> object, applies
            the per-field <code>transform</code> rules from the portal mapping, then renders into
            the portal form. In the production build, the same mapping drives an actual headless
            browser autofill against the lab portal.
          </p>
        </CardContent>
      </Card>
    </>
  );
}
