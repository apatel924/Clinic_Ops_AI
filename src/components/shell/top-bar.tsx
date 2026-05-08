"use client";

import Link from "next/link";
import { Bell, HelpCircle, Menu, Search, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TopBarProps {
  onMenuClick: () => void;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-teal-950/40 bg-teal-900 text-teal-50 shadow-soft">
      <div className="flex h-14 items-center gap-3 px-4 lg:px-6">
        <button
          type="button"
          onClick={onMenuClick}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-teal-100 hover:bg-teal-800 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>

        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-700 ring-1 ring-teal-500/40">
            <Stethoscope className="h-4 w-4 text-teal-50" aria-hidden />
          </span>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold tracking-tight">ClinicBridge</span>
            <span className="text-[11px] font-medium text-teal-200/80">
              Clinic middleware
            </span>
          </div>
        </Link>

        <div className="ml-4 hidden flex-1 items-center md:flex">
          <div className="relative w-full max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-300"
              aria-hidden
            />
            <input
              type="search"
              placeholder="Search workflow tasks, lab orders, documents…"
              className="h-9 w-full rounded-lg border border-teal-700/60 bg-teal-950/60 pl-9 pr-3 text-sm text-teal-50 placeholder:text-teal-300/70 focus:outline-none focus:ring-2 focus:ring-teal-400/60"
            />
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="text-teal-100 hover:bg-teal-800 hover:text-white"
            aria-label="Help"
          >
            <HelpCircle className="h-4 w-4" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-teal-100 hover:bg-teal-800 hover:text-white"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" aria-hidden />
          </Button>
          <div className="ml-2 flex items-center gap-2 rounded-full bg-teal-800/70 px-2.5 py-1 ring-1 ring-teal-700/60">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-teal-200 text-[11px] font-semibold text-teal-900">
              JM
            </span>
            <div className="hidden text-left sm:block">
              <div className="text-xs font-semibold leading-none">Jordan Mehta</div>
              <div className="text-[11px] leading-none text-teal-200/80">
                YYC-NW · Optician
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
