import {
  Cog,
  Building2,
  ShieldCheck,
  UserRound,
  Sparkles,
} from "lucide-react";
import type { TimelineEvent } from "@/domain/types";
import { formatDateTime } from "@/lib/utils";

const CHANNEL_META: Record<TimelineEvent["channel"], { label: string; Icon: React.ComponentType<{ className?: string }> }> = {
  system: { label: "System", Icon: Cog },
  automation: { label: "Automation", Icon: Sparkles },
  clinic_user: { label: "Clinic user", Icon: UserRound },
  lab_portal: { label: "Lab portal", Icon: Building2 },
  insurance_portal: { label: "Insurance portal", Icon: ShieldCheck },
};

interface TimelineProps {
  events: TimelineEvent[];
}

export function Timeline({ events }: TimelineProps) {
  if (events.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
        No timeline events yet.
      </p>
    );
  }

  const ordered = [...events].sort(
    (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
  );

  return (
    <ol className="relative space-y-5 border-l border-border pl-6">
      {ordered.map((event) => {
        const meta = CHANNEL_META[event.channel];
        const Icon = meta.Icon;
        return (
          <li key={event.id} className="relative">
            <span className="absolute -left-[33px] top-0 grid h-6 w-6 place-items-center rounded-full border border-border bg-card shadow-soft">
              <Icon className="h-3 w-3 text-teal-700" aria-hidden />
            </span>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium text-foreground">{event.title}</span>
              <span className="text-xs text-muted-foreground">
                · {meta.label} · {formatDateTime(event.at)} · {event.actor}
              </span>
            </div>
            {event.detail ? (
              <p className="mt-1 text-sm text-muted-foreground">{event.detail}</p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
