"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Loader2, TrendingUp } from "lucide-react";
import type {
  StartupInvestmentsData,
  InvestmentRecord,
} from "@/lib/dashboard/get-startup-investments";
import { InvestmentFormModal } from "./InvestmentFormModal";

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(iso));
}

function formatUsd(n: number): string {
  return `$${n.toLocaleString("en-US")}`;
}

export function InvestmentsSection({ data }: { data: StartupInvestmentsData }) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InvestmentRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function del(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/investments/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch {
      // eroarea rămâne silențioasă aici; într-un pas viitor putem afișa toast
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[15px] font-bold text-ink">
            Investments
          </div>
          <div className="text-[12.5px] text-ink-4">
            Record and track investments received.
          </div>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="flex items-center gap-[6px] rounded-[9px] bg-accent px-4 py-[8px] text-[13px] font-semibold text-white hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" />
          Record investment
        </button>
      </div>

      {data.investments.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-line-strong bg-fill px-5 py-12 text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft">
            <TrendingUp className="h-5 w-5 text-accent" />
          </div>
          <div className="mb-1 text-[13.5px] font-semibold text-ink-2">
            No investments recorded yet
          </div>
          <p className="max-w-sm text-[12.5px] text-ink-4">
            Record investments you&apos;ve received to track your funding and
            see analytics.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-surface">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="border-b border-line bg-fill text-left">
                <th className="px-4 py-[10px] text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-4">
                  Investor
                </th>
                <th className="px-4 py-[10px] text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-4">
                  Amount
                </th>
                <th className="px-4 py-[10px] text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-4">
                  Round
                </th>
                <th className="px-4 py-[10px] text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-4">
                  Equity
                </th>
                <th className="px-4 py-[10px] text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-4">
                  Date
                </th>
                <th className="px-4 py-[10px] text-right text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-4">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {data.investments.map((inv) => (
                <tr
                  key={inv.id}
                  className="border-b border-line-soft last:border-0"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                      {inv.investorName}
                      {!inv.onPlatform && (
                        <span className="rounded-full bg-fill px-[6px] py-[1px] text-[10px] font-medium text-ink-3">
                          External
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[13px] font-semibold text-ink">
                    {formatUsd(inv.amountUsd)}
                  </td>
                  <td className="px-4 py-3 text-[13px] text-ink-3">
                    {inv.round ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-[13px] text-ink-3">
                    {inv.equityPercent != null ? `${inv.equityPercent}%` : "—"}
                  </td>
                  <td className="px-4 py-3 text-[12.5px] text-ink-4">
                    {formatDate(inv.investedAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {confirmDeleteId === inv.id ? (
                        <>
                          <button
                            onClick={() => del(inv.id)}
                            disabled={deletingId === inv.id}
                            className="flex items-center gap-1 rounded-[6px] bg-danger px-[8px] py-[3px] text-[11px] font-semibold text-white hover:bg-danger-hover disabled:opacity-50"
                          >
                            {deletingId === inv.id && (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            )}
                            Confirm
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-[6px] px-[8px] py-[3px] text-[11px] font-medium text-ink-4 hover:text-ink-2"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => {
                              setEditing(inv);
                              setModalOpen(true);
                            }}
                            className="rounded-[6px] p-[10px] md:p-[6px] text-ink-4 hover:bg-fill hover:text-accent"
                            aria-label="Edit"
                          >
                            <Pencil className="h-[15px] w-[15px]" />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(inv.id)}
                            className="rounded-[6px] p-[10px] md:p-[6px] text-ink-4 hover:bg-fill hover:text-danger"
                            aria-label="Delete"
                          >
                            <Trash2 className="h-[15px] w-[15px]" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <InvestmentFormModal
          linkableInvestors={data.linkableInvestors}
          existing={editing ?? undefined}
          onClose={() => {
            setModalOpen(false);
            setEditing(null);
          }}
        />
      )}
    </section>
  );
}
