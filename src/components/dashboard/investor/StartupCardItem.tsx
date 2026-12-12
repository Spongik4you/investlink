"use client";

import {
  DirectoryRow,
  type DirectoryLayout,
} from "@/components/dashboard/shared/directory";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MapPin, Send } from "lucide-react";
import type { StartupForInvestorCard } from "@/lib/dashboard/get-startups-for-investor";

import { Sheet } from "@/components/dashboard/shared/Sheet";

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

export function StartupCardItem({
  startup,
  layout = "grid",
}: {
  startup: StartupForInvestorCard;
  layout?: DirectoryLayout;
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(startup.hasPendingInterest);

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/investment-interests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startupProfileId: startup.startupProfileId,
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

  return (
    <>
      {layout === "list" ? (
        <DirectoryRow
          avatar={
            <div
              className="flex h-10 w-10 items-center justify-center rounded-full text-[14px] font-bold text-white"
              style={{ background: gradientFor(startup.startupProfileId) }}
            >
              {initialsFrom(startup.companyName)}
            </div>
          }
          title={startup.companyName}
          subtitle={startup.oneLiner ?? startup.location}
          tags={startup.industries}
          meta={
            [
              startup.fundingStage,
              startup.fundraisingGoalUsd != null
                ? "$" + startup.fundraisingGoalUsd.toLocaleString()
                : null,
            ]
              .filter(Boolean)
              .join(" · ") || null
          }
          action={
            sent ? (
              <div className="flex w-full items-center justify-center rounded-full bg-success-soft px-2 py-[7px] text-[12px] font-semibold text-success">
                Interest sent
              </div>
            ) : (
              <button
                onClick={() => setModalOpen(true)}
                className="flex w-full items-center justify-center rounded-full bg-accent px-2 py-[7px] text-[12px] font-semibold text-white hover:bg-accent-hover"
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
              style={{ background: gradientFor(startup.startupProfileId) }}
            >
              {initialsFrom(startup.companyName)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-bold text-ink">
                {startup.companyName}
              </div>
              {startup.location && (
                <div className="flex items-center gap-[3px] text-[11.5px] text-ink-4">
                  <MapPin className="h-3 w-3" />
                  {startup.location}
                </div>
              )}
            </div>
          </div>

          {startup.oneLiner && (
            <p className="mb-3 line-clamp-2 text-[12.5px] leading-relaxed text-ink-3">
              {startup.oneLiner}
            </p>
          )}

          {startup.industries.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-[5px]">
              {startup.industries.map((ind) => (
                <span
                  key={ind}
                  className="rounded-full bg-accent-soft px-[8px] py-[2px] text-[10.5px] font-medium text-accent"
                >
                  {ind}
                </span>
              ))}
            </div>
          )}

          <div className="mb-3 mt-auto flex items-center justify-between text-[12px]">
            <span className="text-ink-4">
              {startup.fundingStage ?? "Stage n/a"}
            </span>
            {startup.fundraisingGoalUsd != null && (
              <span className="font-semibold text-ink">
                ${startup.fundraisingGoalUsd.toLocaleString()} goal
              </span>
            )}
          </div>

          {sent ? (
            <div className="flex w-full items-center justify-center rounded-full bg-success-soft px-3 py-[7px] text-[12.5px] font-semibold text-success">
              Interest sent
            </div>
          ) : (
            <button
              onClick={() => setModalOpen(true)}
              className="flex w-full items-center justify-center rounded-full bg-accent px-3 py-[7px] text-[12.5px] font-semibold text-white hover:bg-accent-hover"
            >
              Express Interest
            </button>
          )}
        </div>
      )}

      <Sheet
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        busy={submitting}
        title={<>Express interest in {startup.companyName}</>}
        description={<>The startup can accept or decline. This starts a conversation, not an investment.</>}
      >

            <div className="mb-4">
              <label className="mb-1 block text-[12px] font-semibold text-ink-2">
                Message{" "}
                <span className="font-normal text-ink-4">(optional)</span>
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                placeholder="Introduce yourself and why you're interested."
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
                className="rounded-full px-4 py-2 text-[13px] font-semibold text-ink-3 hover:bg-fill disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={submit}
                disabled={submitting}
                className="flex items-center gap-[6px] rounded-full bg-accent px-4 py-2 text-[13px] font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Send interest
              </button>
            </div>
      </Sheet>
    </>
  );
}
