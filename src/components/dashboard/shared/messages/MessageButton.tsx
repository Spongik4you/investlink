"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, MessageSquare } from "lucide-react";

/**
 * „Send message": deschide (sau găsește) conversația privată cu un utilizator
 * și navighează la ea. Serverul decide dacă e permisă.
 */
export function MessageButton({
  otherUserId,
  label = "Message",
  className,
}: {
  otherUserId: string;
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // /dashboard/<rol>/... → /dashboard/<rol>/messages
  const role = pathname?.split("/")[2] ?? "startup";

  async function open() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/conversations/direct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otherUserId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Could not open the conversation.");
      router.push(`/dashboard/${role}/messages?c=${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open the conversation.");
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start">
      <button
        type="button"
        onClick={open}
        disabled={busy}
        className={
          className ??
          "inline-flex items-center gap-[6px] rounded-[7px] border border-[#D1D5DB] bg-white px-3 py-[6px] text-[12px] font-semibold text-[#374151] transition hover:border-[#2563EB] hover:text-[#2563EB] disabled:opacity-50"
        }
      >
        {busy ? <Loader2 className="h-[14px] w-[14px] animate-spin" /> : <MessageSquare className="h-[14px] w-[14px]" />}
        {label}
      </button>
      {error && <span className="mt-1 text-[11px] text-[#DC2626]">{error}</span>}
    </span>
  );
}
