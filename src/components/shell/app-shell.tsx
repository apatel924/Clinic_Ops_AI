"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { TopBar } from "./top-bar";
import { SidebarNav } from "./sidebar-nav";
import { cn } from "@/lib/utils";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <TopBar onMenuClick={() => setMobileOpen((v) => !v)} />

      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:flex lg:flex-col">
          <SidebarBrandFooter />
          <div className="flex-1 overflow-y-auto p-3">
            <SidebarNav />
          </div>
          <SidebarFooter />
        </aside>

        {mobileOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              aria-label="Close navigation overlay"
              className="absolute inset-0 bg-slate-900/50"
              onClick={() => setMobileOpen(false)}
            />
            <div
              className={cn(
                "absolute left-0 top-0 flex h-full w-72 max-w-[80%] flex-col bg-card shadow-xl",
                "animate-in slide-in-from-left",
              )}
            >
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <span className="text-sm font-semibold text-foreground">Navigate</span>
                <button
                  type="button"
                  aria-label="Close navigation"
                  onClick={() => setMobileOpen(false)}
                  className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-secondary"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3">
                <SidebarNav onNavigate={() => setMobileOpen(false)} />
              </div>
              <SidebarFooter />
            </div>
          </div>
        ) : null}

        <main className="flex-1 overflow-x-hidden">
          <div className="mx-auto w-full max-w-7xl px-4 py-6 lg:px-8 lg:py-8">{children}</div>
        </main>
      </div>
    </div>
  );
}

function SidebarBrandFooter() {
  return (
    <div className="border-b border-border px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Operations
      </p>
      <p className="mt-1 text-sm font-medium text-foreground">Sunridge Vision Care</p>
      <p className="text-xs text-muted-foreground">3 locations · Wink CRM</p>
    </div>
  );
}

function SidebarFooter() {
  return (
    <div className="border-t border-border px-4 py-3 text-[11px] leading-snug text-muted-foreground">
      <p className="font-medium text-foreground">Demo build</p>
      <p>Mock data only — no PHI, no real CRM connection.</p>
    </div>
  );
}
