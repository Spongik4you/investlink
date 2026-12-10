import { Users } from "lucide-react";
import type {
  StartupCollaborationsData,
} from "@/lib/dashboard/get-startup-collaborations";
import { ActiveCollaborationCard } from "./ActiveCollaborationCard";
import { WithdrawInvitationButton } from "./WithdrawInvitationButton";

const SENT_STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-600",
  ACCEPTED: "bg-green-50 text-green-600",
  DECLINED: "bg-red-50 text-red-500",
  WITHDRAWN: "bg-gray-100 text-gray-500",
};

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(iso));
}

export function StartupExpertsPageContent({
  collaborations,
}: {
  collaborations: StartupCollaborationsData;
}) {
  return (
    <div className="space-y-10">
      {/* ── SECȚIUNEA 1: Active Experts ── */}
      <section>
        <div className="mb-1 flex items-center gap-2 text-[15px] font-bold text-ink">
          Active Experts
          {collaborations.activeCount > 0 && (
            <span className="rounded-full bg-accent px-[8px] py-[1px] text-[11px] font-semibold text-white">
              {collaborations.activeCount}
            </span>
          )}
        </div>
        <div className="mb-4 text-[12.5px] text-ink-4">
          Experts currently collaborating with your startup.
        </div>

        {collaborations.active.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-line-strong bg-fill px-5 py-10 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft">
              <Users className="h-5 w-5 text-accent" />
            </div>
            <div className="mb-1 text-[13.5px] font-semibold text-ink-2">
              No active collaborations yet
            </div>
            <p className="max-w-sm text-[12.5px] text-ink-4">
              When an expert accepts your invitation, they appear here. Invite specialists from the Discover tab.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {collaborations.active.map((item) => (
              <ActiveCollaborationCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* ── SECȚIUNEA 2: Sent Invitations ── */}
      {collaborations.sentInvitations.length > 0 && (
        <section>
          <div className="mb-1 flex items-center gap-2 text-[15px] font-bold text-ink">
            Sent Invitations
            {collaborations.pendingSentCount > 0 && (
              <span className="rounded-full bg-amber-500 px-[8px] py-[1px] text-[11px] font-semibold text-white">
                {collaborations.pendingSentCount} pending
              </span>
            )}
          </div>
          <div className="mb-4 text-[12.5px] text-ink-4">
            Track the status of invitations you&apos;ve sent.
          </div>

          <div className="overflow-x-auto rounded-card border border-line bg-surface">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-line bg-fill text-left">
                  <th className="px-4 py-[10px] text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-4">
                    Expert
                  </th>
                  <th className="px-4 py-[10px] text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-4">
                    Role
                  </th>
                  <th className="px-4 py-[10px] text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-4">
                    Sent
                  </th>
                  <th className="px-4 py-[10px] text-right text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-4">
                    Status
                  </th>
                  <th className="px-4 py-[10px] text-right text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-4">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {collaborations.sentInvitations.map((inv) => (
                  <tr
                    key={inv.id}
                    className="border-b border-line-soft last:border-0"
                  >
                    <td className="px-4 py-3 text-[13px] font-semibold text-ink">
                      {inv.expertName}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-ink-3">
                      {inv.roleTitle}
                    </td>
                    <td className="px-4 py-3 text-[12.5px] text-ink-4">
                      {formatDate(inv.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`rounded-full px-[8px] py-[2px] text-[11px] font-semibold ${SENT_STATUS_STYLE[inv.status] ?? ""}`}
                      >
                        {inv.status.charAt(0) +
                          inv.status.slice(1).toLowerCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {/* Withdraw doar pe PENDING — celelalte stări sunt
                          finale, nu mai au acțiune. */}
                      {inv.status === "PENDING" ? (
                        <WithdrawInvitationButton invitationId={inv.id} />
                      ) : (
                        <span className="text-[11px] text-line-strong">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
