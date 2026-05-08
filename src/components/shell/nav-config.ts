import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  ListChecks,
  FileText,
  Glasses,
  ShieldCheck,
  RotateCcw,
  FileCode2,
  Plug,
  Settings,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  description?: string;
}

export const primaryNav: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    description: "Operational overview of external workflows",
  },
  {
    label: "Workflow Tasks",
    href: "/workflow-tasks",
    icon: ListChecks,
    description: "All external workflow tasks across surfaces",
  },
  {
    label: "Documents",
    href: "/documents",
    icon: FileText,
    description: "Inbound PDFs and parsing status",
  },
  {
    label: "Lab Orders",
    href: "/lab-orders",
    icon: Glasses,
    description: "Lab order submissions and tracking",
  },
  {
    label: "Insurance Assist",
    href: "/insurance-assist",
    icon: ShieldCheck,
    description: "Carrier portal assist and claim feedback",
  },
  {
    label: "Redos",
    href: "/redos",
    icon: RotateCcw,
    description: "Redo / remake tracking",
  },
  {
    label: "Templates",
    href: "/templates",
    icon: FileCode2,
    description: "Document parsing templates",
  },
  {
    label: "Portal Mappings",
    href: "/portal-mappings",
    icon: Plug,
    description: "Lab and insurance portal field mappings",
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
  },
];
