"use client";

/**
 * Piesele comune ale paginilor de setări (startup, expert, investitor):
 * secțiuni, câmpuri, chip-uri, alegere cu „Other”, etichete libere, bara de salvare
 * și hook-ul care ține starea formularului.
 *
 * Valorile sunt mereu string sau string[]; conversia la numere se face la trimitere.
 */

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus, X } from "lucide-react";

import { COUNTRIES } from "@/lib/countries";

// Câmp în stil iOS: fără margine, pe fundal gri; la focus devine alb, cu inel albastru.
export const inputCls =
  "w-full rounded-[10px] border border-transparent bg-fill px-3 py-[9px] text-[14px] text-ink outline-none transition placeholder:text-ink-4 focus:border-accent/40 focus:bg-surface focus:ring-4 focus:ring-accent/10 disabled:cursor-not-allowed disabled:text-ink-4";

export type Option = { value: string; label: string; icon?: string };

/** Lista de string-uri → opțiuni (valoare = etichetă). */
export const opts = (values: readonly string[]): Option[] => values.map((v) => ({ value: v, label: v }));

/** Opțiunile unei liste din taxonomie (valoare = cod), eventual doar câteva coduri. */
export const vocabOpts = (
  v: { options: { code: string; label: string; icon?: string }[] },
  codes?: readonly string[],
): Option[] =>
  v.options
    .filter((o) => !codes || codes.includes(o.code))
    .map((o) => ({ value: o.code, label: o.label, icon: o.icon }));

// ── Layout ──────────────────────────────────────────────────────────────
// Liste grupate, ca în Settings din iOS: titlul secțiunii mic, deasupra cardului;
// fiecare câmp e un rând, despărțit de următorul printr-o linie fină.
// Pe ecrane ≥ md eticheta stă în stânga, câmpul în dreapta.

export function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="px-4 pb-[6px] text-[13px] font-semibold uppercase tracking-[0.04em] text-ink-3">{title}</h2>
      <div className="divide-y divide-line-soft overflow-hidden rounded-card border border-line bg-surface shadow-card">
        {children}
      </div>
      {description && <p className="px-4 pt-[6px] text-[12.5px] leading-snug text-ink-4">{description}</p>}
    </section>
  );
}

/**
 * Un rând cu etichetă. `as="div"` pentru grupuri de butoane (chip-uri), unde
 * un <label> ar trimite click-ul pe primul buton. `wide` pune câmpul sub etichetă
 * și pe desktop (pentru chip-uri și texte lungi).
 */
export function Field({
  label,
  hint,
  wide,
  as = "label",
  children,
}: {
  label: string;
  hint?: string;
  wide?: boolean;
  as?: "label" | "div";
  children: React.ReactNode;
}) {
  const Tag = as;
  return (
    <Tag className={`block px-4 py-3 ${wide ? "" : "md:grid md:grid-cols-[220px_1fr] md:items-start md:gap-6"}`}>
      <span className={`block text-[13.5px] font-medium text-ink ${wide ? "mb-2" : "mb-[6px] md:mb-0 md:pt-[9px]"}`}>
        {label}
      </span>
      <span className="block min-w-0">
        {children}
        {hint && <span className="mt-[6px] block text-[12px] leading-snug text-ink-4">{hint}</span>}
      </span>
    </Tag>
  );
}

// ── Intrări ─────────────────────────────────────────────────────────────

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-full border px-3 py-2 text-[13px] md:py-[6px] md:text-[12.5px] font-medium transition ${
        on
          ? "border-accent bg-accent text-white"
          : "border-transparent bg-fill text-ink-2 hover:bg-fill-2"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Alegere multiplă din chip-uri. Valorile care nu sunt în listă (scrise la
 * „Other”) apar ca chip-uri bifate. Cu `allowCustom` se pot adăuga valori noi.
 */
export function ChipGroup({
  options,
  value,
  onChange,
  allowCustom,
  customPlaceholder = "Add your own…",
}: {
  options: Option[];
  value: string[];
  onChange: (next: string[]) => void;
  allowCustom?: boolean;
  customPlaceholder?: string;
}) {
  const [draft, setDraft] = useState("");
  const known = new Set(options.map((o) => o.value));
  const custom = value.filter((v) => !known.has(v));
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  const add = () => {
    const v = draft.trim();
    if (v && !value.some((x) => x.toLowerCase() === v.toLowerCase())) onChange([...value, v]);
    setDraft("");
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {options.map((o) => (
        <Chip key={o.value} on={value.includes(o.value)} onClick={() => toggle(o.value)}>
          {o.icon && <span>{o.icon}</span>}
          {o.label}
        </Chip>
      ))}
      {custom.map((v) => (
        <Chip key={v} on onClick={() => toggle(v)}>
          {v}
          <X className="h-3 w-3" aria-label="Remove" />
        </Chip>
      ))}
      {allowCustom && (
        <span className="inline-flex items-center gap-1">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            placeholder={customPlaceholder}
            maxLength={80}
            className="w-full rounded-full border border-dashed border-line-strong bg-surface px-3 py-[6px] text-[13px] outline-none focus:border-accent sm:w-[170px]"
          />
          {draft.trim() && (
            <button
              type="button"
              onClick={add}
              aria-label="Add"
              className="rounded-full p-1 text-accent hover:bg-accent-soft"
            >
              <Plus className="h-4 w-4" />
            </button>
          )}
        </span>
      )}
    </div>
  );
}

const OTHER = "__other__";

/**
 * Alegere unică dintr-o listă. Cu `allowOther`, „Other…” deschide un câmp text;
 * o valoare veche care nu e în listă apare tot ca „Other”.
 */
export function ChoiceSelect({
  options,
  value,
  onChange,
  allowOther,
  placeholder = "—",
}: {
  options: Option[];
  value: string;
  onChange: (next: string) => void;
  allowOther?: boolean;
  placeholder?: string;
}) {
  const inList = options.some((o) => o.value === value);
  const [otherMode, setOtherMode] = useState(!!value && !inList);
  // „Other” rămâne deschis cât timp valoarea nu e o opțiune din listă (și la reset).
  const showOther = allowOther && !inList && (otherMode || !!value);

  return (
    <div className="space-y-2">
      <select
        value={showOther ? OTHER : inList ? value : ""}
        onChange={(e) => {
          const v = e.target.value;
          if (v === OTHER) {
            setOtherMode(true);
            onChange("");
          } else {
            setOtherMode(false);
            onChange(v);
          }
        }}
        className={inputCls}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.icon ? `${o.icon} ` : ""}
            {o.label}
          </option>
        ))}
        {!allowOther && value && !inList && <option value={value}>{value}</option>}
        {allowOther && <option value={OTHER}>Other…</option>}
      </select>
      {showOther && (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Write your own"
          maxLength={120}
          className={inputCls}
          autoFocus={otherMode && !value}
        />
      )}
    </div>
  );
}

export function CountrySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
      <option value="">—</option>
      {value && !(COUNTRIES as readonly string[]).includes(value) && <option value={value}>{value}</option>}
      {COUNTRIES.map((c) => (
        <option key={c} value={c}>
          {c}
        </option>
      ))}
    </select>
  );
}

// ── Starea formularului ─────────────────────────────────────────────────

export type FormValues = Record<string, string | string[]>;

/** „12 000”, „12,000” → 12000; gol → null; altceva → „invalid”. */
export function toNumber(s: string, { integer = true } = {}): number | null | "invalid" {
  const t = s.trim().replace(/[\s,$]/g, "");
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) return "invalid";
  if (integer && !Number.isInteger(n)) return "invalid";
  return n;
}

export const numToStr = (n: number | null | undefined) => (n == null ? "" : String(n));

/**
 * Starea unui formular de setări: valori, „dirty”, resetare și trimitere PATCH.
 * `build` transformă valorile în body; întoarce un string pentru o eroare de validare.
 */
export function useSettingsForm<T extends FormValues>(initial: T, endpoint: string) {
  const router = useRouter();
  const [form, setForm] = useState<T>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [base, setBase] = useState<T>(initial);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(base), [form, base]);

  const set = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setSavedAt(null);
  }, []);

  /** Pentru <input>/<textarea>/<select> cu valoare text. */
  const bind = useCallback(
    (key: keyof T) => ({
      value: form[key] as string,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
        set(key, e.target.value as T[typeof key]),
    }),
    [form, set],
  );

  const reset = useCallback(() => {
    setForm(base);
    setError(null);
  }, [base]);

  const submit = useCallback(
    async (build: (values: T) => unknown | string) => {
      setError(null);
      const body = build(form);
      if (typeof body === "string") {
        setError(body);
        return;
      }
      setSaving(true);
      try {
        const res = await fetch(endpoint, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.error || "Could not save your changes.");
        setBase(form);
        setSavedAt(Date.now());
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error.");
      } finally {
        setSaving(false);
      }
    },
    [endpoint, form, router],
  );

  return { form, set, bind, dirty, saving, error, savedAt, reset, submit };
}

/** Bara plutitoare de jos (deasupra barei de taburi pe telefon): eroare / „Saved” / Discard / Save changes. */
export function SaveBar({
  dirty,
  saving,
  error,
  savedAt,
  onReset,
}: {
  dirty: boolean;
  saving: boolean;
  error: string | null;
  savedAt: number | null;
  onReset: () => void;
}) {
  // Apare doar când e ceva de spus: modificări nesalvate, o eroare sau „Saved”.
  if (!dirty && !error && !savedAt) return null;
  return (
    <div className="sticky bottom-[calc(var(--tabbar-h)+8px)] z-10 flex items-center justify-end gap-2 rounded-card border border-line bg-surface/85 px-4 py-3 shadow-float backdrop-blur-xl md:bottom-4">
      {error && (
        <span className="mr-auto min-w-0 rounded-[9px] bg-danger-soft px-3 py-[6px] text-[12.5px] text-danger">{error}</span>
      )}
      {!error && savedAt && !dirty && (
        <span className="mr-auto flex items-center gap-1 text-[12.5px] font-semibold text-success">
          <Check className="h-4 w-4" /> Saved
        </span>
      )}
      {!error && dirty && (
        <span className="mr-auto hidden text-[12.5px] text-ink-4 sm:inline">You have unsaved changes</span>
      )}
      <button
        type="button"
        onClick={onReset}
        disabled={!dirty || saving}
        className="rounded-full px-4 py-2 text-[13.5px] font-semibold text-ink-3 hover:bg-fill disabled:opacity-40"
      >
        Discard
      </button>
      <button
        type="submit"
        disabled={!dirty || saving}
        className="flex items-center gap-[6px] rounded-full bg-accent px-5 py-2 text-[13.5px] font-semibold text-white hover:bg-accent-hover disabled:opacity-40"
      >
        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
        Save changes
      </button>
    </div>
  );
}
