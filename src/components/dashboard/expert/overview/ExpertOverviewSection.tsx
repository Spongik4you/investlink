import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Compass,
  Inbox,
  Star,
  UserCog,
} from "lucide-react";
import type { ExpertOverviewData } from "@/lib/dashboard/get-expert-overview";

function initialsFrom(name: string): string {
  const p = name.trim().split(/\s+/).filter(Boolean);
  if (p.length >= 2) return `${p[0][0]}${p[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

const GRADIENTS = [
  "linear-gradient(135deg,#60a5fa,#2563eb)",
  "linear-gradient(135deg,#34d399,#059669)",
  "linear-gradient(135deg,#f472b6,#ec4899)",
  "linear-gradient(135deg,#fbbf24,#f59e0b)",
  "linear-gradient(135deg,#a78bfa,#7c3aed)",
];

function gradientFor(id: string): string {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return GRADIENTS[sum % GRADIENTS.length];
}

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

export function ExpertOverviewSection({ data }: { data: ExpertOverviewData }) {
  const { kpis } = data;
  const profileComplete = data.missingProfileFields.length === 0;

  return (
    <div className="space-y-5">
      {/* ── KPI ── */}
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <KpiCard
          label="Active Collaborations"
          value={String(kpis.activeCollaborations)}
          badge={kpis.activeCollaborations > 0 ? "Working" : undefined}
          badgeTone="neutral"
        />
        <KpiCard
          label="Invitations to Answer"
          value={String(kpis.invitationsAwaitingReply)}
          badge={kpis.invitationsAwaitingReply > 0 ? "Needs reply" : undefined}
          badgeTone="neutral"
        />
        <KpiCard
          label="Applications Sent"
          value={String(kpis.applicationsAwaitingReply)}
          badge={
            kpis.applicationsAwaitingReply > 0 ? "Awaiting reply" : undefined
          }
          badgeTone="neutral"
        />
        <KpiCard
          label="Profile Strength"
          value={`${kpis.profileStrengthPct}%`}
          badge={profileComplete ? "Complete" : undefined}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          {/* ── Colaborări active (rezumat din Portfolio) ── */}
          <Card
            title="Active Collaborations"
            subtitle="Startups you're currently working with"
            action={
              <Link
                href="/dashboard/expert/startups?tab=collaborations"
                className="whitespace-nowrap text-[12px] font-semibold text-accent hover:underline"
              >
                View portfolio →
              </Link>
            }
          >
            {data.activeCollaborations.length === 0 ? (
              <EmptyState
                icon={<Briefcase className="h-[18px] w-[18px] text-accent" />}
                title="No active collaborations"
                hint="Accept an invitation or apply to a startup to get started."
              />
            ) : (
              <div className="space-y-[14px]">
                {data.activeCollaborations.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center gap-3 rounded-[8px] border border-line-soft p-3"
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[9px] text-[13px] font-bold text-white"
                      style={{ background: gradientFor(c.id) }}
                    >
                      {initialsFrom(c.startupName)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13.5px] font-bold text-ink">
                        {c.startupName}
                      </div>
                      <div className="truncate text-[12px] text-ink-4">
                        {c.roleTitle}
                      </div>
                      <div className="truncate text-[11.5px] text-ink-4">
                        {c.currentProjectTitle ?? (
                          <span className="italic">No project assigned</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* ── Rating primit ── */}
          <Card
            title="Rating Received"
            subtitle="Average of ratings startups left on ended collaborations"
          >
            {kpis.avgRating != null ? (
              <div className="flex items-center gap-4">
                <div className="flex items-baseline gap-1">
                  <span className="text-[32px] font-bold leading-none text-ink">
                    {kpis.avgRating}
                  </span>
                  <span className="text-[14px] text-ink-4">/ 5</span>
                </div>
                <div className="flex gap-[2px]">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-[18px] w-[18px] ${
                        n <= Math.round(kpis.avgRating!)
                          ? "fill-[#FBBF24] text-[#FBBF24]"
                          : "text-line-strong"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[12px] text-ink-4">
                  from {kpis.ratingCount} ratings
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-[8px] bg-fill px-4 py-3">
                <Star className="h-[18px] w-[18px] shrink-0 text-line-strong" />
                <p className="text-[12.5px] text-ink-3">
                  {kpis.ratingCount === 0
                    ? "No ratings yet. Startups can rate you when a collaboration ends."
                    : `${kpis.ratingCount} of 3 ratings received — an average is shown once there are enough to be meaningful.`}
                </p>
              </div>
            )}
          </Card>
        </div>

        {/* ── Coloana dreaptă ── */}
        <div className="space-y-5">
          <Card
            title="Matching Startups"
            subtitle="Their needs overlap your skills"
            action={
              <Link
                href="/dashboard/expert/startups?tab=discover"
                className="whitespace-nowrap rounded-[9px] border border-line px-[10px] py-[5px] text-[12px] font-semibold text-ink-3 transition hover:bg-fill hover:text-ink"
              >
                Browse
              </Link>
            }
          >
            {data.matchingStartups.length === 0 ? (
              <EmptyState
                icon={<Compass className="h-[18px] w-[18px] text-accent" />}
                title="No matches right now"
                hint="Add more skills to your profile, or browse all startups."
              />
            ) : (
              <div className="space-y-3">
                {data.matchingStartups.map((s) => (
                  <Link
                    key={s.startupProfileId}
                    href="/dashboard/expert/startups?tab=discover"
                    className="block rounded-[8px] border border-line-soft p-3 transition hover:border-accent-line hover:bg-accent-soft"
                  >
                    <div className="mb-[6px] flex items-center gap-[9px]">
                      <div
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-[11px] font-bold text-white"
                        style={{ background: gradientFor(s.startupProfileId) }}
                      >
                        {initialsFrom(s.companyName)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-bold text-ink">
                          {s.companyName}
                        </div>
                        <div className="truncate text-[11px] text-ink-4">
                          {s.fundingStage ?? "Stage n/a"}
                        </div>
                      </div>
                    </div>

                    {/* DOVADA potrivirii, nu un scor opac */}
                    <div className="mb-[6px] text-[11.5px] font-semibold text-success">
                      {s.matchedNeeds.length} of {s.totalNeeds} needs match your
                      skills
                    </div>
                    <div className="flex flex-wrap gap-[4px]">
                      {s.matchedNeeds.map((n) => (
                        <span
                          key={n}
                          className="rounded-full bg-success-soft px-[7px] py-[1px] text-[10px] font-medium text-success"
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          {/* ── Profil: singurul „despre tine", pentru că e acționabil ── */}
          <Card
            title="Profile Strength"
            subtitle={
              profileComplete
                ? "Your profile is complete"
                : "Complete your profile to get more invitations"
            }
          >
            <div className="mb-3">
              <div className="mb-[6px] flex items-center justify-between text-[12px]">
                <span className="text-ink-3">Completion</span>
                <span className="font-bold text-ink">
                  {kpis.profileStrengthPct}%
                </span>
              </div>
              <div className="h-[7px] w-full overflow-hidden rounded-full bg-fill">
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{ width: `${kpis.profileStrengthPct}%` }}
                />
              </div>
            </div>

            {profileComplete ? (
              <p className="text-[12px] text-ink-4">
                Nothing missing — startups see your full profile.
              </p>
            ) : (
              <>
                <div className="mb-[8px] text-[11.5px] font-semibold text-ink-2">
                  Missing:
                </div>
                <div className="mb-3 flex flex-wrap gap-[5px]">
                  {data.missingProfileFields.slice(0, 6).map((f) => (
                    <span
                      key={f}
                      className="rounded-full bg-[#FEF3C7] px-[8px] py-[2px] text-[10.5px] font-medium text-[#B45309]"
                    >
                      {f}
                    </span>
                  ))}
                  {data.missingProfileFields.length > 6 && (
                    <span className="rounded-full bg-fill px-[8px] py-[2px] text-[10.5px] font-medium text-ink-3">
                      +{data.missingProfileFields.length - 6} more
                    </span>
                  )}
                </div>
                <Link
                  href="/dashboard/expert/settings"
                  className="inline-flex items-center gap-[6px] rounded-[9px] bg-accent px-[13px] py-[7px] text-[12.5px] font-semibold text-white transition hover:bg-accent-hover"
                >
                  <UserCog className="h-[14px] w-[14px]" />
                  Complete profile
                </Link>
              </>
            )}
          </Card>
        </div>
      </div>

      {/* ── Bandă de acțiuni ── */}
      {kpis.invitationsAwaitingReply > 0 && (
        <div className="rounded-[10px] border border-accent-line bg-accent-soft px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface">
                <Inbox className="h-[18px] w-[18px] text-accent" />
              </div>
              <div>
                <div className="text-[13.5px] font-bold text-ink">
                  {kpis.invitationsAwaitingReply}{" "}
                  {kpis.invitationsAwaitingReply === 1
                    ? "startup is"
                    : "startups are"}{" "}
                  waiting for your response
                </div>
                <div className="text-[12px] text-ink-2">
                  Review their invitations and accept or decline.
                </div>
              </div>
            </div>

            <Link
              href="/dashboard/expert/startups"
              className="inline-flex items-center gap-1 rounded-[9px] bg-accent px-[13px] py-[7px] text-[12.5px] font-semibold text-white transition hover:bg-accent-hover"
            >
              Opportunities
              <ArrowRight className="h-[13px] w-[13px]" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
