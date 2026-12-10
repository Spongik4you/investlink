"use client";

import {
  DirectoryRow,
  type DirectoryLayout,
} from "@/components/dashboard/shared/directory";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MapPin, Send, X } from "lucide-react";
import type { InvestorForStartupCard } from "@/lib/dashboard/get-investors-for-startup";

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

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function ticketLabel(min: number | null, max: number | null): string | null {
  if (min == null && max == null) return null;
  const fmt = (n: number) =>
    n >= 1000 ? `$${(n / 1000).toFixed(0)}k` : `$${n}`;
  if (min != null && max != null) return `${fmt(min)}–${fmt(max)}`;
  if (min != null) return `from ${fmt(min)}`;
  return `up to ${fmt(max!)}`;
}

export function InvestorCardItem({
  investor,
  layout = "grid",
}: {
  investor: InvestorForStartupCard;
  layout?: DirectoryLayout;
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(investor.hasPendingInterest);

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/investment-interests/from-startup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          investorProfileId: investor.investorProfileId,
          message: message.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Nu s-a putut trimite.");
      setSent(true);
      setModalOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Eroare necunoscută.");
    } finally {
      setSubmitting(false);
    }
  }

  const ticket = ticketLabel(investor.ticketMinUsd, investor.ticketMaxUsd);

  return (
    <>
      {layout === "list" ? (
        <DirectoryRow
          avatar={
            <div
              className="flex h-10 w-10 items-center justify-center rounded-full text-[14px] font-bold text-white"
              style={{ background: gradientFor(investor.investorProfileId) }}
            >
              {initialsFrom(investor.name)}
            </div>
          }
          title={investor.name}
          subtitle={
            [investor.title, investor.investorType]
              .filter(Boolean)
              .join(" · ") || "Investor"
          }
          tags={investor.sectors}
          meta={ticket}
          action={
            sent ? (
              <div className="flex w-full items-center justify-center rounded-[9px] bg-success-soft px-2 py-[7px] text-[12px] font-semibold text-success">
                Interest sent
              </div>
            ) : (
              <button
                onClick={() => setModalOpen(true)}
                className="flex w-full items-center justify-center rounded-[9px] bg-accent px-2 py-[7px] text-[12px] font-semibold text-white hover:bg-accent-hover"
              >
                Express interest
              </button>
            )
          }
        />
      ) : (
        <div className="flex flex-col rounded-card border border-line bg-surface p-5 shadow-card">
          <div className="mb-3 flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-full text-[15px] font-bold text-white"
              style={{ background: gradientFor(investor.investorProfileId) }}
            >
              {initialsFrom(investor.name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-bold text-ink">
                {investor.name}
              </div>
              <div className="truncate text-[12px] text-ink-4">
                {[investor.title, investor.investorType]
                  .filter(Boolean)
                  .join(" · ") || "Investor"}
              </div>
            </div>
          </div>

          {investor.location && (
            <div className="mb-2 flex items-center gap-[3px] text-[11.5px] text-ink-4">
              <MapPin className="h-3 w-3" />
              {investor.location}
            </div>
          )}

          {investor.sectors.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-[5px]">
              {investor.sectors.map((s) => (
                <span
                  key={s}
                  className="rounded-full bg-accent-soft px-[8px] py-[2px] text-[10.5px] font-medium text-accent"
                >
                  {s}
                </span>
              ))}
            </div>
          )}

          <div className="mb-3 mt-auto flex items-center justify-between text-[12px]">
            <span className="text-ink-4">
              {investor.stages.length > 0
                ? investor.stages.join(", ")
                : "Any stage"}
            </span>
            {ticket && (
              <span className="font-semibold text-ink">{ticket}</span>
            )}
          </div>

          {sent ? (
            <div className="flex w-full items-center justify-center rounded-[9px] bg-success-soft px-3 py-[7px] text-[12.5px] font-semibold text-success">
              Interest sent
            </div>
          ) : (
            <button
              onClick={() => setModalOpen(true)}
              className="flex w-full items-center justify-center rounded-[9px] bg-accent px-3 py-[7px] text-[12.5px] font-semibold text-white hover:bg-accent-hover"
            >
              Express Interest
            </button>
          )}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 backdrop-blur-[2px] sm:items-center sm:p-4">
          <div className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[20px] bg-surface px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-6 shadow-float sm:rounded-[20px] sm:p-6">
            <div aria-hidden className="absolute left-1/2 top-2 h-[5px] w-9 -translate-x-1/2 rounded-full bg-ink/15 sm:hidden" />
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h3 className="text-[16px] font-bold text-ink">
                  Express interest to {investor.name}
                </h3>
                <p className="text-[12.5px] text-ink-4">
                  They can accept or decline. This starts a conversation, not an
                  investment.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-ink-4 hover:text-ink-2"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4">
              <label className="mb-1 block text-[12px] font-semibold text-ink-2">
                Message{" "}
                <span className="font-normal text-ink-4">(optional)</span>
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                placeholder="Introduce your startup and what you're raising."
                className="w-full resize-none rounded-[10px] border border-transparent bg-fill px-3 py-[9px] text-[14px] outline-none transition placeholder:text-ink-4 focus:border-accent/40 focus:bg-surface focus:ring-4 focus:ring-accent/10"
              />
            </div>

            {error && (
              <div className="mb-3 rounded-[9px] bg-danger-soft px-3 py-2 text-[12.5px] text-danger">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setModalOpen(false)}
                disabled={submitting}
                className="rounded-[9px] px-4 py-2 text-[13px] font-semibold text-ink-3 hover:bg-fill disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={submit}
                disabled={submitting}
                className="flex items-center gap-[6px] rounded-[9px] bg-accent px-4 py-2 text-[13px] font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Send interest
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
