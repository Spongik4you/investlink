"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, X } from "lucide-react";
import type {
  InvestmentRecord,
  LinkableInvestor,
} from "@/lib/dashboard/get-startup-investments";

type Props = {
  linkableInvestors: LinkableInvestor[];
  /** dacă e prezent, modalul e în modul EDIT; altfel CREATE */
  existing?: InvestmentRecord;
  onClose: () => void;
};

export function InvestmentFormModal({
  linkableInvestors,
  existing,
  onClose,
}: Props) {
  const router = useRouter();
  const isEdit = !!existing;

  // "linked" = investitor de pe platformă (dropdown); "external" = nume liber.
  const [mode, setMode] = useState<"linked" | "external">(
    existing?.investorProfileId ? "linked" : "external",
  );
  const [investorProfileId, setInvestorProfileId] = useState(
    existing?.investorProfileId ?? "",
  );
  const [investorName, setInvestorName] = useState(existing?.investorName ?? "");
  const [amount, setAmount] = useState(
    existing ? String(existing.amountUsd) : "",
  );
  const [round, setRound] = useState(existing?.round ?? "");
  const [equity, setEquity] = useState(
    existing?.equityPercent != null ? String(existing.equityPercent) : "",
  );
  const [investedAt, setInvestedAt] = useState(
    existing ? existing.investedAt.slice(0, 10) : "",
  );
  const [note, setNote] = useState(existing?.note ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);

    // Validare client minimă (server revalidează).
    const amountNum = parseFloat(amount);
    if (Number.isNaN(amountNum) || amountNum <= 0) {
      setError("Introdu o sumă validă.");
      return;
    }
    if (!investedAt) {
      setError("Alege data investiției.");
      return;
    }

    let resolvedName = investorName.trim();
    let resolvedProfileId: string | null = null;

    if (mode === "linked") {
      if (!investorProfileId) {
        setError("Alege un investitor sau comută pe „extern”.");
        return;
      }
      resolvedProfileId = investorProfileId;
      resolvedName =
        linkableInvestors.find((i) => i.investorProfileId === investorProfileId)
          ?.name ?? resolvedName;
    } else {
      if (resolvedName.length < 2) {
        setError("Introdu numele investitorului.");
        return;
      }
    }

    const equityNum = equity.trim() ? parseFloat(equity) : undefined;

    const payload = {
      investorProfileId: resolvedProfileId ?? undefined,
      investorName: resolvedName,
      amountUsd: amountNum,
      round: round.trim() || undefined,
      equityPercent: equityNum,
      investedAt: new Date(investedAt).toISOString(),
      note: note.trim() || undefined,
    };

    setSubmitting(true);
    try {
      const url = isEdit ? `/api/investments/${existing!.id}` : "/api/investments";
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isEdit ? { ...payload, investorProfileId: resolvedProfileId } : payload,
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Nu s-a putut salva.");
      onClose();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Eroare necunoscută.");
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[20px] bg-surface px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-6 shadow-float sm:rounded-[20px] sm:p-6">
        <div aria-hidden className="absolute left-1/2 top-2 h-[5px] w-9 -translate-x-1/2 rounded-full bg-ink/15 sm:hidden" />
        <div className="mb-4 flex items-start justify-between">
          <h3 className="text-[16px] font-bold text-ink">
            {isEdit ? "Edit investment" : "Record investment"}
          </h3>
          <button
            onClick={onClose}
            className="text-ink-4 hover:text-ink-2"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Investitor: linked vs external */}
        <div className="mb-3">
          <div className="mb-[6px] flex gap-2">
            <button
              onClick={() => setMode("linked")}
              disabled={linkableInvestors.length === 0}
              className={`flex-1 rounded-[9px] border px-3 py-[6px] text-[12px] font-semibold disabled:opacity-40 ${
                mode === "linked"
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-line-strong text-ink-3"
              }`}
            >
              From platform
            </button>
            <button
              onClick={() => setMode("external")}
              className={`flex-1 rounded-[9px] border px-3 py-[6px] text-[12px] font-semibold ${
                mode === "external"
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-line-strong text-ink-3"
              }`}
            >
              External
            </button>
          </div>

          {mode === "linked" ? (
            <select
              value={investorProfileId}
              onChange={(e) => setInvestorProfileId(e.target.value)}
              className="w-full rounded-[10px] border border-transparent bg-fill px-3 py-[9px] text-[14px] outline-none transition placeholder:text-ink-4 focus:border-accent/40 focus:bg-surface focus:ring-4 focus:ring-accent/10"
            >
              <option value="">Select investor…</option>
              {linkableInvestors.map((i) => (
                <option key={i.investorProfileId} value={i.investorProfileId}>
                  {i.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              value={investorName}
              onChange={(e) => setInvestorName(e.target.value)}
              placeholder="Investor name (external)"
              className="w-full rounded-[10px] border border-transparent bg-fill px-3 py-[9px] text-[14px] outline-none transition placeholder:text-ink-4 focus:border-accent/40 focus:bg-surface focus:ring-4 focus:ring-accent/10"
            />
          )}
          {mode === "linked" && linkableInvestors.length === 0 && (
            <p className="mt-1 text-[11px] text-ink-4">
              No accepted investor relationships yet. Use „External” to record
              anyway.
            </p>
          )}
        </div>

        {/* Sumă + dată */}
        <div className="mb-3 flex gap-2">
          <div className="flex-1">
            <label className="mb-1 block text-[12px] font-semibold text-ink-2">
              Amount (USD)
            </label>
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              type="number"
              min="0"
              placeholder="50000"
              className="w-full rounded-[10px] border border-transparent bg-fill px-3 py-[9px] text-[14px] outline-none transition placeholder:text-ink-4 focus:border-accent/40 focus:bg-surface focus:ring-4 focus:ring-accent/10"
            />
          </div>
          <div className="flex-1">
            <label className="mb-1 block text-[12px] font-semibold text-ink-2">
              Date
            </label>
            <input
              value={investedAt}
              onChange={(e) => setInvestedAt(e.target.value)}
              type="date"
              className="w-full rounded-[10px] border border-transparent bg-fill px-3 py-[9px] text-[14px] outline-none transition placeholder:text-ink-4 focus:border-accent/40 focus:bg-surface focus:ring-4 focus:ring-accent/10"
            />
          </div>
        </div>

        {/* Rundă + equity (opționale) */}
        <div className="mb-3 flex gap-2">
          <div className="flex-1">
            <label className="mb-1 block text-[12px] font-semibold text-ink-2">
              Round <span className="font-normal text-ink-4">(optional)</span>
            </label>
            <input
              value={round}
              onChange={(e) => setRound(e.target.value)}
              placeholder="Seed, Pre-seed…"
              className="w-full rounded-[10px] border border-transparent bg-fill px-3 py-[9px] text-[14px] outline-none transition placeholder:text-ink-4 focus:border-accent/40 focus:bg-surface focus:ring-4 focus:ring-accent/10"
            />
          </div>
          <div className="flex-1">
            <label className="mb-1 block text-[12px] font-semibold text-ink-2">
              Equity %{" "}
              <span className="font-normal text-ink-4">(optional)</span>
            </label>
            <input
              value={equity}
              onChange={(e) => setEquity(e.target.value)}
              type="number"
              min="0"
              max="100"
              step="0.01"
              placeholder="5"
              className="w-full rounded-[10px] border border-transparent bg-fill px-3 py-[9px] text-[14px] outline-none transition placeholder:text-ink-4 focus:border-accent/40 focus:bg-surface focus:ring-4 focus:ring-accent/10"
            />
          </div>
        </div>

        {/* Notă */}
        <div className="mb-4">
          <label className="mb-1 block text-[12px] font-semibold text-ink-2">
            Note <span className="font-normal text-ink-4">(optional)</span>
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="SAFE, convertible, terms…"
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
            onClick={onClose}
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
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? "Save changes" : "Record"}
          </button>
        </div>
      </div>
    </div>
  );
}
