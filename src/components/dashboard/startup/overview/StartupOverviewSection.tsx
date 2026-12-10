import Link from "next/link";
import { ArrowRight, Briefcase, Inbox, TrendingUp } from "lucide-react";
import type { StartupOverviewData } from "@/lib/dashboard/get-startup-overview";
import { MonthlyBarChart } from "@/components/dashboard/shared/MonthlyBarChart";

function formatUsd(n: number): string {
  return `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

function formatUsdShort(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}k`;
  return `$${n}`;
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(iso));
}

function initialsFrom(name: string): string {
  const p = name.trim().split(/\s+/).filter(Boolean);
  if (p.length >= 2) return `${p[0][0]}${p[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

const AVATAR_GRADIENTS = [
  "linear-gradient(135deg,#60a5fa,#2563eb)",
  "linear-gradient(135deg,#34d399,#059669)",
  "linear-gradient(135deg,#f472b6,#ec4899)",
  "linear-gradient(135deg,#fbbf24,#f59e0b)",
  "linear-gradient(135deg,#a78bfa,#7c3aed)",
];

function gradientFor(id: string): string {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return AVATAR_GRADIENTS[sum % AVATAR_GRADIENTS.length];
}

/** Card KPI. Badge-ul e opțional — apare doar dacă are ceva real de spus. */
function KpiCard({
  label,
  value,
  badge,
  badgeTone = "up",
}: {
  label: string;
  value: string;
  badge?: string;
  badgeTone?: "up" | "neutral";
}) {
  return (
    <div className="rounded-card border border-line bg-surface px-4 py-4 md:px-5 md:py-[18px] shadow-card">
      {badge && (
        <span
          className={`mb-[10px] inline-block rounded-full px-[8px] py-[2px] text-[11px] font-semibold ${
            badgeTone === "up"
              ? "bg-green-50 text-green-600"
              : "bg-blue-50 text-blue-600"
          }`}
        >
          {badge}
        </span>
      )}
      <div className="mb-[5px] text-[10.5px] font-semibold uppercase tracking-[0.05em] text-ink-4">
        {label}
      </div>
      <div className="text-[26px] font-bold leading-none tracking-[-0.5px] text-ink">
        {value}
      </div>
    </div>
  );
}

function Card({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-card border border-line bg-surface p-5 shadow-card">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <div className="text-[15px] font-bold text-ink">{title}</div>
          <div className="text-[12px] text-ink-4">{subtitle}</div>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function EmptyState({
  icon,
  title,
  hint,
}: {
  icon: React.ReactNode;
  title: string;
  hint: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-line-strong bg-fill px-4 py-8 text-center">
      <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-accent-soft">
        {icon}
      </div>
      <div className="mb-[2px] text-[13px] font-semibold text-ink-2">
        {title}
      </div>
      <p className="max-w-[240px] text-[12px] text-ink-4">{hint}</p>
    </div>
  );
}

export function StartupOverviewSection({ data }: { data: StartupOverviewData }) {
  const { kpis, pendingActions } = data;

  return (
    <div className="space-y-5">
      {/* ── KPI ── */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 [&>*:last-child]:col-span-2 md:[&>*:last-child]:col-span-1">
        <KpiCard
          label="Total Money Raised"
          value={formatUsdShort(kpis.totalRaisedUsd)}
          badge={
            kpis.raisedThisMonthUsd > 0
              ? `↑ ${formatUsdShort(kpis.raisedThisMonthUsd)} this month`
              : undefined
          }
        />
        <KpiCard
          label="Total Investors"
          value={String(kpis.investorCount)}
          badge={
            kpis.newInvestorsThisMonth > 0
              ? `↑ +${kpis.newInvestorsThisMonth} this month`
              : undefined
          }
        />
        <KpiCard
          label="Experts Collaborated With"
          value={String(kpis.activeExpertCount)}
          badge={kpis.activeExpertCount > 0 ? "Active" : undefined}
          badgeTone="neutral"
        />
      </div>

      {/* ── Două coloane: stânga grafic + investiții, dreapta experți ── */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card
            title="Capital Growth"
            subtitle="Monthly funding trend – last 12 months"
            action={
              <Link
                href="/dashboard/startup/analytics"
                className="whitespace-nowrap text-[12px] font-semibold text-accent hover:underline"
              >
                View analytics →
              </Link>
            }
          >
            <MonthlyBarChart
              data={data.monthlyCapital}
              zeroLabel="No capital raised"
              emptyMessage="No capital recorded in the last 12 months."
            />
          </Card>

          <Card
            title="Recent Investments"
            subtitle="Latest funding activity"
            action={
              <Link
                href="/dashboard/startup/analytics"
                className="whitespace-nowrap text-[12px] font-semibold text-accent hover:underline"
              >
                View all →
              </Link>
            }
          >
            {data.recentInvestments.length === 0 ? (
              <EmptyState
                icon={<TrendingUp className="h-[18px] w-[18px] text-accent" />}
                title="No investments recorded"
                hint="Record investments you've received to track your funding."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px]">
                  <thead>
                    <tr className="border-b border-line-soft text-left">
                      <th className="pb-[10px] text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-4">
                        Investor
                      </th>
                      <th className="pb-[10px] text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-4">
                        Round
                      </th>
                      <th className="pb-[10px] text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-4">
                        Amount
                      </th>
                      <th className="pb-[10px] text-right text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-4">
                        Date
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentInvestments.map((inv) => (
                      <tr
                        key={inv.id}
                        className="border-b border-fill last:border-0"
                      >
                        <td className="py-[11px]">
                          <div className="flex items-center gap-[9px]">
                            <div
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] text-[10.5px] font-bold text-white"
                              style={{ background: gradientFor(inv.id) }}
                            >
                              {initialsFrom(inv.investorName)}
                            </div>
                            <span className="text-[13px] font-semibold text-ink">
                              {inv.investorName}
                            </span>
                            {!inv.onPlatform && (
                              <span className="rounded-full bg-fill px-[6px] py-[1px] text-[10px] font-medium text-ink-3">
                                External
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="text-[12.5px] text-ink-3">
                          {inv.round ?? "—"}
                        </td>
                        <td className="text-[13px] font-semibold text-ink">
                          {formatUsd(inv.amountUsd)}
                        </td>
                        <td className="text-right text-[12px] text-ink-4">
                          {formatDate(inv.investedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        {/* Coloana dreaptă */}
        <Card
          title="Active Experts"
          subtitle="Current collaborations"
          action={
            <Link
              href="/dashboard/startup/experts"
              className="whitespace-nowrap rounded-[9px] border border-line px-[10px] py-[5px] text-[12px] font-semibold text-ink-3 transition hover:bg-fill hover:text-ink"
            >
              + Invite
            </Link>
          }
        >
          {data.activeExperts.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="h-[18px] w-[18px] text-accent" />}
              title="No active collaborations"
              hint="Invite specialists from the expert directory."
            />
          ) : (
            <div className="space-y-[14px]">
              {data.activeExperts.map((e) => (
                <div key={e.id} className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-bold text-white"
                    style={{ background: gradientFor(e.id) }}
                  >
                    {initialsFrom(e.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-bold text-ink">
                      {e.name}
                    </div>
                    <div className="truncate text-[11.5px] text-ink-4">
                      {e.roleTitle}
                    </div>
                    <div className="truncate text-[11px] text-ink-4">
                      {e.currentProjectTitle ?? (
                        <span className="italic">No project assigned</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* ── Bandă de acțiuni: apare DOAR dacă ceva așteaptă răspunsul ── */}
      {pendingActions.total > 0 && (
        <div className="rounded-[10px] border border-accent-line bg-accent-soft px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface">
                <Inbox className="h-[18px] w-[18px] text-accent" />
              </div>
              <div>
                <div className="text-[13.5px] font-bold text-ink">
                  {pendingActions.total}{" "}
                  {pendingActions.total === 1 ? "request is" : "requests are"}{" "}
                  waiting for your response
                </div>
                <div className="text-[12px] text-ink-2">
                  {[
                    pendingActions.expertApplications > 0 &&
                      `${pendingActions.expertApplications} expert ${
                        pendingActions.expertApplications === 1
                          ? "application"
                          : "applications"
                      }`,
                    pendingActions.investorInterests > 0 &&
                      `${pendingActions.investorInterests} investor ${
                        pendingActions.investorInterests === 1
                          ? "request"
                          : "requests"
                      }`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              {pendingActions.expertApplications > 0 && (
                <Link
                  href="/dashboard/startup/experts?tab=applications"
                  className="inline-flex items-center gap-1 rounded-[9px] bg-accent px-[13px] py-[7px] text-[12.5px] font-semibold text-white transition hover:bg-accent-hover"
                >
                  Applications
                  <ArrowRight className="h-[13px] w-[13px]" />
                </Link>
              )}
              {pendingActions.investorInterests > 0 && (
                <Link
                  href="/dashboard/startup/investors"
                  className="inline-flex items-center gap-1 rounded-[9px] border border-accent bg-surface px-[13px] py-[7px] text-[12.5px] font-semibold text-accent transition hover:bg-accent-soft"
                >
                  Investor interest
                  <ArrowRight className="h-[13px] w-[13px]" />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
