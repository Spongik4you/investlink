"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Star, X } from "lucide-react";

/**
 * Modal de terminare, reutilizabil pe ambele dashboard-uri (startup și expert).
 * Acțiunea e identică — endpoint-ul determină rolul server-side. counterpartLabel
 * e doar textul afișat ("expert" sau "startup") pentru claritate.
 *
 * Rating-ul e OPȚIONAL: cine termină poate evalua sau poate sări. Un rating dat
 * doar când cineva chiar vrea e mai onest decât unul forțat de complezență.
 */
export function EndCollaborationButton({
  collaborationId,
  counterpartLabel,
}: {
  collaborationId: string;
  counterpartLabel: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [outcome, setOutcome] = useState<"completed" | "cancelled">(
    "completed",
  );
  const [reason, setReason] = useState("");
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/collaborations/${collaborationId}/end`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outcome,
          reason: reason.trim() || undefined,
          rating: rating > 0 ? rating : undefined,
          comment: comment.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Nu s-a putut încheia colaborarea.");
      }
      setOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Eroare necunoscută.");
      setSubmitting(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-[9px] border border-line-strong px-3 py-[6px] text-[12px] font-semibold text-ink-3 hover:border-danger hover:text-danger"
      >
        End collaboration
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 backdrop-blur-[2px] sm:items-center sm:p-4">
          <div className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[20px] bg-surface px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-6 shadow-float sm:rounded-[20px] sm:p-6">
            <div aria-hidden className="absolute left-1/2 top-2 h-[5px] w-9 -translate-x-1/2 rounded-full bg-ink/15 sm:hidden" />
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h3 className="text-[16px] font-bold text-ink">
                  End collaboration
                </h3>
                <p className="text-[12.5px] text-ink-4">
                  This ends the collaboration with your {counterpartLabel}. It
                  can&apos;t be undone.
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="text-ink-4 hover:text-ink-2"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Outcome */}
            <div className="mb-4">
              <div className="mb-[6px] text-[12px] font-semibold text-ink-2">
                How did it end?
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setOutcome("completed")}
                  className={`flex-1 rounded-[9px] border px-3 py-2 text-[12.5px] font-semibold ${
                    outcome === "completed"
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-line-strong text-ink-3"
                  }`}
                >
                  Completed
                </button>
                <button
                  onClick={() => setOutcome("cancelled")}
                  className={`flex-1 rounded-[9px] border px-3 py-2 text-[12.5px] font-semibold ${
                    outcome === "cancelled"
                      ? "border-danger bg-danger-soft text-danger"
                      : "border-line-strong text-ink-3"
                  }`}
                >
                  Cancelled
                </button>
              </div>
            </div>

            {/* Rating — opțional */}
            <div className="mb-4">
              <div className="mb-[6px] text-[12px] font-semibold text-ink-2">
                Rate your {counterpartLabel}{" "}
                <span className="font-normal text-ink-4">
                  (optional, private)
                </span>
              </div>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setRating(n === rating ? 0 : n)}
                    aria-label={`${n} stars`}
                  >
                    <Star
                      className={`h-6 w-6 ${
                        n <= rating
                          ? "fill-[#FBBF24] text-[#FBBF24]"
                          : "text-line-strong"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Comment — opțional */}
            <div className="mb-4">
              <label className="mb-1 block text-[12px] font-semibold text-ink-2">
                Comment{" "}
                <span className="font-normal text-ink-4">(optional)</span>
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={2}
                placeholder="Private feedback, visible only on this collaboration."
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
                onClick={() => setOpen(false)}
                disabled={submitting}
                className="rounded-[9px] px-4 py-2 text-[13px] font-semibold text-ink-3 hover:bg-fill disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={submit}
                disabled={submitting}
                className="flex items-center gap-[6px] rounded-[9px] bg-danger px-4 py-2 text-[13px] font-semibold text-white hover:bg-danger-hover disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                End collaboration
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
