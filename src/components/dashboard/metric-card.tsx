import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  value: number | string;
  hint?: string;
  icon: LucideIcon;
  tone?: "default" | "warning" | "danger" | "success" | "info";
}

const TONE: Record<NonNullable<MetricCardProps["tone"]>, { iconBg: string; iconText: string; ring: string }> = {
  default: { iconBg: "bg-teal-50", iconText: "text-teal-700", ring: "ring-teal-100" },
  warning: { iconBg: "bg-amber-50", iconText: "text-amber-700", ring: "ring-amber-100" },
  danger: { iconBg: "bg-red-50", iconText: "text-red-700", ring: "ring-red-100" },
  success: { iconBg: "bg-emerald-50", iconText: "text-emerald-700", ring: "ring-emerald-100" },
  info: { iconBg: "bg-sky-50", iconText: "text-sky-700", ring: "ring-sky-100" },
};

export function MetricCard({ label, value, hint, icon: Icon, tone = "default" }: MetricCardProps) {
  const t = TONE[tone];
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className={cn("grid h-8 w-8 place-items-center rounded-lg ring-1", t.iconBg, t.ring)}>
          <Icon className={cn("h-4 w-4", t.iconText)} aria-hidden />
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-foreground">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
