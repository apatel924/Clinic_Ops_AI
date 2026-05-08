import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid min-h-[40vh] place-items-center">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          That workflow doesn&apos;t exist.
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Try the dashboard or workflow tasks list.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Button asChild>
            <Link href="/dashboard">Go to dashboard</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/workflow-tasks">All workflow tasks</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
