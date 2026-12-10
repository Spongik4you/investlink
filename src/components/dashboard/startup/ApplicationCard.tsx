"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, MapPin, X } from "lucide-react";
import type { StartupApplicationItem } from "@/lib/dashboard/get-startup-applications";

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

const STATUS_STYLES: Record<string, string> = {
  ACCEPTED: "bg-green-50 text-green-600",
  DECLINED: "bg-red-50 text-red-500",
  WITHDRAWN: "bg-gray-100 text-gray-500",
};

export function ApplicationCard({
  application,
  interactive,
}: {
  application: StartupApplicationItem;
  interactive: boolean;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState<null | "accept" | "decline">(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  async function respond(action: "accept" | "decline") {
    setSubmitting(action);
    setError(null);
    try {
      // Același endpoint bidirecțional ca invitațiile — determină rolul
      // apelantului server-side. Startup-ul răspunde la aplicații (initiatedBy EXPERT).
      const res = await fetch(`/api/invitations/${application.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Nu s-a putut procesa răspunsul.");
      }
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Eroare necunoscută.");
      setSubmitting(null);
    }
  }

  return (
    <div className="rounded-card border border-line bg-surface p-5 shadow-card">
      <div className="mb-3 flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-accent-soft text-[14px] font-bold text-accent">
          {initialsFrom(application.expert.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <div className="truncate text-[14px] font-bold text-ink">
              {application.expert.name}
            </div>
            {!interactive && (
              <span
                className={`rounded-full px-[7px] py-[2px] text-[10.5px] font-semibold ${STATUS_STYLES[application.status] ?? ""}`}
              >
                {application.status.charAt(0) +
                  application.status.slice(1).toLowerCase()}
              </span>
            )}
          </div>
          <div className="truncate text-[12px] text-ink-4">
            {application.expert.title ?? "Expert"}
          </div>
          {application.expert.location && (
            <div className="flex items-center gap-[3px] text-[11px] text-ink-4">
              <MapPin className="h-3 w-3" />
              {application.expert.location}
            </div>
          )}
        </div>
      </div>

      <div className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.05em] text-ink-4">
        Applying for
      </div>
      <div className="mb-3 text-[13.5px] font-semibold text-ink-2">
        {application.roleTitle}
      </div>

      {application.expert.skills.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-[5px]">
          {application.expert.skills.map((s) => (
            <span
              key={s}
              className="rounded-full bg-accent-soft px-[8px] py-[2px] text-[10.5px] font-medium text-accent"
            >
              {s}
            </span>
          ))}
        </div>
      )}

      {application.message && (
        <div className="mb-4 rounded-[8px] bg-fill px-3 py-[10px] text-[12.5px] leading-relaxed text-ink-2">
          &ldquo;{application.message}&rdquo;
        </div>
      )}

      {error && (
        <div className="mb-3 rounded-[9px] bg-danger-soft px-3 py-2 text-[12px] text-danger">
          {error}
        </div>
      )}

      {interactive && (
        <div className="flex gap-2">
          <button
            onClick={() => respond("accept")}
            disabled={submitting !== null}
            className="flex flex-1 items-center justify-center gap-[6px] rounded-[9px] bg-accent px-3 py-2 text-[12.5px] font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
          >
            {submitting === "accept" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            Accept
          </button>
          <button
            onClick={() => respond("decline")}
            disabled={submitting !== null}
            className="flex flex-1 items-center justify-center gap-[6px] rounded-[9px] border border-line-strong px-3 py-2 text-[12.5px] font-semibold text-ink-3 hover:bg-fill disabled:opacity-50"
          >
            {submitting === "decline" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <X className="h-4 w-4" />
            )}
            Decline
          </button>
        </div>
      )}
    </div>
  );
}
