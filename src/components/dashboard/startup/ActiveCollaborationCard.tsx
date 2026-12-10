import type { StartupCollaborationItem } from "@/lib/dashboard/get-startup-collaborations";
import { EndCollaborationButton } from "@/components/dashboard/shared/EndCollaborationButton";
import { MessageButton } from "@/components/dashboard/shared/messages/MessageButton";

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

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

const STATUS_BADGE: Record<string, string> = {
  ACTIVE: "bg-green-50 text-green-600",
  BUSY: "bg-amber-50 text-amber-600",
  PAUSED: "bg-gray-100 text-gray-500",
};

export function ActiveCollaborationCard({
  item,
}: {
  item: StartupCollaborationItem;
}) {
  return (
    <div className="rounded-card border border-line bg-surface p-5 shadow-card">
      <div className="mb-[14px] flex items-center gap-3">
        <div
          className="flex h-11 w-11 items-center justify-center rounded-full text-[15px] font-bold text-white"
          style={{ background: gradientFor(item.id) }}
        >
          {initialsFrom(item.expertName)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-bold text-ink">
            {item.expertName}
          </div>
          <div className="truncate text-[12px] text-ink-4">
            {item.roleTitle}
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-[8px] py-[2px] text-[11px] font-semibold ${STATUS_BADGE[item.status] ?? "bg-gray-100 text-gray-500"}`}
        >
          {item.status.charAt(0) + item.status.slice(1).toLowerCase()}
        </span>
      </div>

      {/* Proiect curent — onest: dacă nu e setat încă, spunem asta,
          nu inventăm un titlu. Colaborarea se naște fără proiect (pasul 4). */}
      <div className="mb-[6px] text-[12px] text-ink-3">
        {item.currentProjectTitle ? (
          <>
            <span className="text-ink-4">Current project: </span>
            {item.currentProjectTitle}
          </>
        ) : (
          <span className="italic text-ink-4">No project assigned yet</span>
        )}
      </div>

      {/* Workload bar — doar dacă e setat; altfel îl omitem, nu afișăm 0% fals */}
      {item.workloadPercent != null ? (
        <>
          <div className="mb-[6px] text-[11px] text-ink-4">
            Workload: {item.workloadPercent}%
          </div>
          <div className="mb-[14px] h-[6px] w-full overflow-hidden rounded-full bg-fill">
            <div
              className="h-full rounded-full bg-accent"
              style={{ width: `${Math.min(item.workloadPercent, 100)}%` }}
            />
          </div>
        </>
      ) : (
        <div className="mb-[14px]" />
      )}

      <div className="flex items-center justify-between text-[12px]">
        <span className="text-ink-4">
          {item.hourlyRateUsd != null
            ? `$${item.hourlyRateUsd} / hour`
            : "Rate not set"}
        </span>
        {!item.onPlatform && (
          <span className="rounded-full bg-fill px-[7px] py-[2px] text-[10.5px] font-medium text-ink-3">
            External
          </span>
        )}
      </div>

      <div className="mt-[14px] flex items-center justify-end gap-2 border-t border-line-soft pt-[14px]">
        {item.expertUserId && <MessageButton otherUserId={item.expertUserId} />}
        <EndCollaborationButton
          collaborationId={item.id}
          counterpartLabel="expert"
        />
      </div>
    </div>
  );
}
