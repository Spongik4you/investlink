import {
  Bell,
  LayoutGrid,
  LineChart,
  MessageSquare,
  Settings,
  UserRound,
  UsersRound,
} from "lucide-react";

import type {
  DashboardNavItem,
  DashboardPageMeta,
} from "@/components/dashboard/shared/DashboardLayoutClient";

export type StartupPageKey =
  | "dashboard"
  | "investors"
  | "experts"
  | "messages"
  | "analytics"
  | "notifications"
  | "settings"
  // Încă „coming soon”: rută activă, dar ascunsă din meniu.
  | "portfolios"
  | "auditlogs";

export const STARTUP_PAGE_META: DashboardPageMeta<StartupPageKey> = {
  dashboard: { title: "Dashboard", subtitle: "Funding and collaboration at a glance." },
  investors: { title: "Investors", subtitle: "Requests and investors matching your stage." },
  experts: { title: "Experts", subtitle: "Your team, applications and new talent." },
  messages: { title: "Messages", subtitle: "Talk with your experts and investors." },
  analytics: { title: "Analytics", subtitle: "Funding insights and trends." },
  notifications: { title: "Notifications", subtitle: "Activity across your account." },
  settings: { title: "Settings", subtitle: "Your account and startup profile." },
  portfolios: { title: "Portfolios", subtitle: "Funding structure and expert collaborations." },
  auditlogs: { title: "Audit Logs", subtitle: "Track important account activity." },
};

export const STARTUP_NAV_ITEMS: DashboardNavItem<StartupPageKey>[] = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard/startup", icon: LayoutGrid, section: "main" },
  { key: "investors", label: "Investors", href: "/dashboard/startup/investors", icon: UserRound, section: "main" },
  { key: "experts", label: "Experts", href: "/dashboard/startup/experts", icon: UsersRound, section: "main" },
  { key: "messages", label: "Messages", href: "/dashboard/startup/messages", icon: MessageSquare, section: "main" },
  { key: "analytics", label: "Analytics", href: "/dashboard/startup/analytics", icon: LineChart, section: "main" },
  { key: "notifications", label: "Notifications", href: "/dashboard/startup/notifications", icon: Bell, section: "account" },
  { key: "settings", label: "Settings", href: "/dashboard/startup/settings", icon: Settings, section: "account" },
];

export function getStartupPageFromPathname(pathname: string): StartupPageKey {
  const key = pathname.replace(/\/+$/, "").split("/").filter(Boolean)[2];
  return key && key in STARTUP_PAGE_META ? (key as StartupPageKey) : "dashboard";
}
