import { Globe2, Lock, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface DemoPortalFrameProps {
  portalName: string;
  portalSubtitle: string;
  portalUrl: string;
  mappingCode: string;
  children: React.ReactNode;
}

export function DemoPortalFrame({
  portalName,
  portalSubtitle,
  portalUrl,
  mappingCode,
  children,
}: DemoPortalFrameProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4" aria-hidden />
          <span className="font-semibold">Demo portal</span>
        </div>
        <p className="mt-1 text-xs">
          This is a static visualization of how ClinicBridge would autofill the{" "}
          <code className="font-mono">{portalName}</code> portal. No real network calls are made.
          Mapping in use:{" "}
          <code className="rounded bg-amber-100 px-1 font-mono">{mappingCode}</code>.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-4 py-2">
          <span className="flex h-2.5 w-2.5 rounded-full bg-red-400" />
          <span className="flex h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <div className="ml-3 flex flex-1 items-center gap-2 rounded-md bg-card px-3 py-1.5 text-xs text-muted-foreground ring-1 ring-border">
            <Lock className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
            {portalUrl}
          </div>
          <Badge variant="muted" className="text-[10px] uppercase">
            sandbox
          </Badge>
        </div>

        <div className="border-b border-border bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-900 text-white">
              <Globe2 className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <p className="text-base font-semibold text-slate-900">{portalName}</p>
              <p className="text-xs text-slate-600">{portalSubtitle}</p>
            </div>
          </div>
        </div>

        <div className="bg-white px-6 py-6">{children}</div>
      </div>
    </div>
  );
}
