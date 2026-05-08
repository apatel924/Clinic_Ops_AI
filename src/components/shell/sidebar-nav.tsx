"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { primaryNav } from "./nav-config";
import { cn } from "@/lib/utils";

interface SidebarNavProps {
  onNavigate?: () => void;
  className?: string;
}

export function SidebarNav({ onNavigate, className }: SidebarNavProps) {
  const pathname = usePathname() ?? "/";

  return (
    <nav className={cn("flex flex-col gap-0.5", className)} aria-label="Primary">
      {primaryNav.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href ||
          (item.href !== "/dashboard" && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              "text-slate-600 hover:bg-teal-50 hover:text-teal-900",
              isActive && "bg-teal-50 text-teal-900",
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0 text-slate-400 group-hover:text-teal-700",
                isActive && "text-teal-700",
              )}
              aria-hidden
            />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
