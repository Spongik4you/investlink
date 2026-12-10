import { Bell, LayoutGrid, MessageSquare, Rocket, Settings } from "lucide-react";

import type {
  DashboardNavItem,
  DashboardPageMeta,
} from "@/components/dashboard/shared/DashboardLayoutClient";

export type ExpertPageKey =
  | "dashboard"
  | "startups"
  | "messages"
  | "notifications"
  | "settings"
  // Încă „coming soon”: rută activă, dar ascunsă din meniu.
  | "casestudies"
  | "payments"
  | "reviews";

export const EXPERT_PAGE_META: DashboardPageMeta<ExpertPageKey> = {
  dashboard: { title: "Dashboard", subtitle: "Your activity and latest opportunities." },
  startups: { title: "Startups", subtitle: "Invitations, collaborations and startups that need you." },
  messages: { title: "Messages", subtitle: "Conversations with your startup teams." },
  notifications: { title: "Notifications", subtitle: "Activity across your account." },
  settings: { title: "Settings", subtitle: "Your account and expert profile." },
  casestudies: { title: "Case Studies", subtitle: "Showcase your best work to attract startups." },
  payments: { title: "Payments", subtitle: "Earnings, invoices, and payout settings." },
  reviews: { title: "Reviews", subtitle: "Feedback from your collaborations." },
};

export const EXPERT_NAV_ITEMS: DashboardNavItem<ExpertPageKey>[] = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard/expert", icon: LayoutGrid, section: "main" },
  { key: "startups", label: "Startups", href: "/dashboard/expert/startups", icon: Rocket, section: "main" },
  { key: "messages", label: "Messages", href: "/dashboard/expert/messages", icon: MessageSquare, section: "main" },
  { key: "notifications", label: "Notifications", href: "/dashboard/expert/notifications", icon: Bell, section: "account" },
  { key: "settings", label: "Settings", href: "/dashboard/expert/settings", icon: Settings, section: "account" },
];

export function getExpertPageFromPathname(pathname: string): ExpertPageKey {
  const key = pathname.replace(/\/+$/, "").split("/").filter(Boolean)[2];
  return key && key in EXPERT_PAGE_META ? (key as ExpertPageKey) : "dashboard";
}
