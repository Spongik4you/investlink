"use client";

import {
  DirectoryRow,
  type DirectoryLayout,
} from "@/components/dashboard/shared/directory";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MapPin, Send, X } from "lucide-react";
import type { StartupDirectoryCard } from "@/lib/dashboard/get-startup-directory";

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function StartupDirectoryCardItem({
  startup,
  layout = "grid",
}: {
  startup: StartupDirectoryCard;
  layout?: DirectoryLayout;
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [roleTitle, setRoleTitle] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState(startup.hasPendingRequest);

  async function submitApplication() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startupProfileId: startup.startupProfileId,
          roleTitle: roleTitle.trim(),
          message: message.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Nu s-a putut trimite aplicația.");
      }
      setApplied(true);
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
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-accent-soft text-[13px] font-bold text-accent">
              {initialsFrom(startup.companyName)}
            </div>
          }
          title={startup.companyName}
          subtitle={startup.oneLiner ?? startup.location}
          tags={startup.expertNeeds}
          meta={startup.fundingStage}
          action={
            applied ? (
              <div className="flex w-full items-center justify-center rounded-[9px] bg-success-soft px-2 py-[7px] text-[12px] font-semibold text-success">
                Applied
              </div>
            ) : (
              <button
                onClick={() => setModalOpen(true)}
                className="flex w-full items-center justify-center rounded-[9px] bg-accent px-2 py-[7px] text-[12px] font-semibold text-white hover:bg-accent-hover"
              >
                Apply
              </button>
            )
          }
        />
      ) : (
        <div className="flex flex-col rounded-card border border-line bg-surface p-5 shadow-card">
          <div className="mb-3 flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-accent-soft text-[14px] font-bold text-accent">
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
            {startup.fundingStage && (
              <span className="shrink-0 rounded-full bg-accent-soft px-[8px] py-[2px] text-[10.5px] font-semibold text-accent">
                {startup.fundingStage}
              </span>
            )}
          </div>

          {startup.oneLiner && (
            <p className="mb-3 text-[12.5px] leading-relaxed text-ink-3">
              {startup.oneLiner}
            </p>
          )}

          {startup.expertNeeds.length > 0 && (
            <div className="mb-3">
              <div className="mb-[6px] text-[10.5px] font-semibold uppercase tracking-[0.05em] text-ink-4">
                Looking for
              </div>
              <div className="flex flex-wrap gap-[5px]">
                {startup.expertNeeds.map((need) => (
                  <span
                    key={need}
                    className="rounded-full bg-success-soft px-[8px] py-[2px] text-[10.5px] font-medium text-success"
                  >
                    {need}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-auto pt-2">
            {applied ? (
              <div className="flex w-full items-center justify-center rounded-[9px] bg-success-soft px-3 py-[7px] text-[12.5px] font-semibold text-success">
                Application sent
              </div>
            ) : (
              <button
                onClick={() => setModalOpen(true)}
                className="flex w-full items-center justify-center rounded-[9px] bg-accent px-3 py-[7px] text-[12.5px] font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                Apply
              </button>
            )}
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 backdrop-blur-[2px] sm:items-center sm:p-4">
          <div className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[20px] bg-surface px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-6 shadow-float sm:rounded-[20px] sm:p-6">
            <div aria-hidden className="absolute left-1/2 top-2 h-[5px] w-9 -translate-x-1/2 rounded-full bg-ink/15 sm:hidden" />
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h3 className="text-[16px] font-bold text-ink">
                  Apply to {startup.companyName}
                </h3>
                <p className="text-[12.5px] text-ink-4">
                  Propose the role you&apos;d fill. They can accept or decline.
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

            <div className="mb-3">
              <label className="mb-1 block text-[12px] font-semibold text-ink-2">
                Role you&apos;re applying for{" "}
                <span className="font-normal text-danger">*</span>
              </label>
              <input
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. Fractional CTO, Growth Advisor"
                className="w-full rounded-[10px] border border-transparent bg-fill px-3 py-[9px] text-[14px] outline-none transition placeholder:text-ink-4 focus:border-accent/40 focus:bg-surface focus:ring-4 focus:ring-accent/10"
              />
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
                placeholder="Briefly, why you're a fit for what they need."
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
                onClick={submitApplication}
                disabled={submitting || roleTitle.trim().length < 2}
                className="flex items-center gap-[6px] rounded-[9px] bg-accent px-4 py-2 text-[13px] font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Send application
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
