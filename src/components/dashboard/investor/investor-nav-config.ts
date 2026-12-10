import { Bell, LayoutGrid, MessageSquare, Rocket, Settings } from "lucide-react";

import type {
  DashboardNavItem,
  DashboardPageMeta,
} from "@/components/dashboard/shared/DashboardLayoutClient";

export type InvestorPageKey =
  | "dashboard"
  | "startups"
  | "messages"
  | "notifications"
  | "settings"
  // Încă „coming soon”: rută activă, dar ascunsă din meniu.
  | "portfolio"
  | "experts"
  | "analytics"
  | "consultations"
  | "vault";

export const INVESTOR_PAGE_META: DashboardPageMeta<InvestorPageKey> = {
  dashboard: { title: "Dashboard", subtitle: "Your investments at a glance." },
  startups: { title: "Startups", subtitle: "Requests and startups matching your thesis." },
  messages: { title: "Messages", subtitle: "Conversations with the startups you work with." },
  notifications: { title: "Notifications", subtitle: "Activity across your account." },
  settings: { title: "Settings", subtitle: "Your account and investor profile." },
  portfolio: { title: "Equity Portfolio", subtitle: "Portfolio positions and performance." },
  experts: { title: "Expert Access", subtitle: "Your expert network and retained specialists." },
  analytics: { title: "Market Analytics", subtitle: "Signals, market watch, and sector performance." },
  consultations: { title: "Consultations", subtitle: "Upcoming and completed investor consultations." },
  vault: { title: "Tax & Legal Vault", subtitle: "Tax, legal, and compliance documents." },
};

export const INVESTOR_NAV_ITEMS: DashboardNavItem<InvestorPageKey>[] = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard/investor", icon: LayoutGrid, section: "main" },
  { key: "startups", label: "Startups", href: "/dashboard/investor/startups", icon: Rocket, section: "main" },
  { key: "messages", label: "Messages", href: "/dashboard/investor/messages", icon: MessageSquare, section: "main" },
  { key: "notifications", label: "Notifications", href: "/dashboard/investor/notifications", icon: Bell, section: "account" },
  { key: "settings", label: "Settings", href: "/dashboard/investor/settings", icon: Settings, section: "account" },
];

export function getInvestorPageFromPathname(pathname: string): InvestorPageKey {
  const key = pathname.replace(/\/+$/, "").split("/").filter(Boolean)[2];
  return key && key in INVESTOR_PAGE_META ? (key as InvestorPageKey) : "dashboard";
}
