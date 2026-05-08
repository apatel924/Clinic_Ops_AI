import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface AutofilledFieldProps {
  label: string;
  value: string;
  sourcePath: string;
  required?: boolean;
}

export function AutofilledField({ label, value, sourcePath, required }: AutofilledFieldProps) {
  return (
    <div>
      <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
        {label}
        {required ? <span className="text-red-600">*</span> : null}
        <Badge variant="default" className="border-teal-200 bg-teal-50 text-teal-800">
          <Sparkles className="h-3 w-3" aria-hidden />
          Autofilled
        </Badge>
      </label>
      <div className="mt-1 flex items-center justify-between rounded-lg border border-teal-200 bg-teal-50/40 px-3 py-2 text-sm text-slate-900">
        <span className="font-medium">{value}</span>
        <code className="text-[10px] text-teal-700">{sourcePath}</code>
      </div>
    </div>
  );
}
