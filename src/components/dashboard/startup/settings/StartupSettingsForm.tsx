"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";

import type { StartupSettingsData } from "@/lib/dashboard/get-startup-settings";
import { COUNTRIES } from "@/lib/countries";
import { SECTORS, STAGES } from "@/lib/taxonomy";

// Codurile din taxonomie (aceleași ca la onboarding, StartupStep2).
const FUNDING_STAGES: { value: string; label: string }[] = [
  "pre-seed",
  "seed",
  "series-a",
  "series-b-plus",
].map((code) => ({ value: code, label: STAGES.label(code)! }));

const LEGAL_TYPES = ["LLC", "SRL", "Ltd", "C-Corp", "S-Corp", "GmbH", "SA", "Other"];

// ── stare locală: totul ca string, conversia se face la submit ───────
type FormState = {
  name: string;
  phone: string;
  companyName: string;
  legalEntityType: string;
  country: string;
  city: string;
  website: string;
  linkedinUrl: string;
  oneLiner: string;
  shortPitch: string;
  problem: string;
  solution: string;
  businessModels: string;
  fundingStage: string;
  foundedYear: string;
  fundraisingGoalUsd: string;
  minCheckUsd: string;
  maxCheckUsd: string;
  useOfFunds: string;
  founderCount: string;
  teamSize: string;
  tractionSummary: string;
  monthlyRevenueUsd: string;
  usersCount: string;
  expertNeeds: string;
  hiringNeeds: string;
  deckUrl: string;
  pitchVideoUrl: string;
};

const numToStr = (n: number | null) => (n == null ? "" : String(n));
const listToStr = (a: string[]) => a.join(", ");
const strToList = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
const strToInt = (s: string): number | null | "invalid" => {
  const t = s.trim().replace(/[\s,]/g, "");
  if (!t) return null;
  const n = Number(t);
  return Number.isInteger(n) && n >= 0 ? n : "invalid";
};

function initialState(d: StartupSettingsData): FormState {
  const p = d.profile;
  return {
    name: d.account.name,
    phone: d.account.phone,
    companyName: p.companyName,
    legalEntityType: p.legalEntityType,
    country: p.country,
    city: p.city,
    website: p.website,
    linkedinUrl: p.linkedinUrl,
    oneLiner: p.oneLiner,
    shortPitch: p.shortPitch,
    problem: p.problem,
    solution: p.solution,
    businessModels: listToStr(p.businessModels),
    fundingStage: p.fundingStage,
    foundedYear: numToStr(p.foundedYear),
    fundraisingGoalUsd: numToStr(p.fundraisingGoalUsd),
    minCheckUsd: numToStr(p.minCheckUsd),
    maxCheckUsd: numToStr(p.maxCheckUsd),
    useOfFunds: listToStr(p.useOfFunds),
    founderCount: numToStr(p.founderCount),
    teamSize: numToStr(p.teamSize),
    tractionSummary: p.tractionSummary,
    monthlyRevenueUsd: numToStr(p.monthlyRevenueUsd),
    usersCount: numToStr(p.usersCount),
    expertNeeds: listToStr(p.expertNeeds),
    hiringNeeds: listToStr(p.hiringNeeds),
    deckUrl: p.deckUrl,
    pitchVideoUrl: p.pitchVideoUrl,
  };
}

const INT_FIELDS: { key: keyof FormState; label: string }[] = [
  { key: "foundedYear", label: "Founded year" },
  { key: "fundraisingGoalUsd", label: "Fundraising goal" },
  { key: "minCheckUsd", label: "Min check" },
  { key: "maxCheckUsd", label: "Max check" },
  { key: "founderCount", label: "Founders" },
  { key: "teamSize", label: "Team size" },
  { key: "monthlyRevenueUsd", label: "Monthly revenue" },
  { key: "usersCount", label: "Users" },
];

// ── UI primitives (stilul din restul dashboard-ului) ─────────────────
const inputCls =
  "w-full rounded-[7px] border border-[#D1D5DB] bg-white px-3 py-2 text-[13px] text-[#1A1D23] outline-none focus:border-[#2563EB]";

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[12px] border border-[#E8EBF0] bg-white p-5">
      <h2 className="text-[15px] font-bold text-[#1A1D23]">{title}</h2>
      {description && (
        <p className="mt-[2px] text-[12.5px] text-[#9CA3AF]">{description}</p>
      )}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">{children}</div>
    </section>
  );
}

function Field({
  label,
  hint,
  wide,
  children,
}: {
  label: string;
  hint?: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${wide ? "md:col-span-2" : ""}`}>
      <span className="mb-1 block text-[12px] font-semibold text-[#374151]">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-[#9CA3AF]">{hint}</span>}
    </label>
  );
}

export function StartupSettingsForm({ data }: { data: StartupSettingsData }) {
  const router = useRouter();
  const initial = useMemo(() => initialState(data), [data]);
  const [form, setForm] = useState<FormState>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  // Sectoarele: coduri din taxonomie. O valoare liberă veche rămâne ca opțiune bifată.
  const initialIndustries = useMemo(() => SECTORS.normalizeList(data.profile.industries), [data]);
  const [industries, setIndustries] = useState<string[]>(initialIndustries);

  const dirty = useMemo(
    () =>
      (Object.keys(form) as (keyof FormState)[]).some((k) => form[k] !== initial[k]) ||
      [...industries].sort().join("|") !== [...initialIndustries].sort().join("|"),
    [form, initial, industries, initialIndustries],
  );
  const industryOptions = useMemo(
    () => [
      ...SECTORS.options,
      ...industries
        .filter((v) => !SECTORS.isCode(v))
        .map((v) => ({ code: v, label: v, icon: undefined as string | undefined })),
    ],
    // Doar la montare: o valoare liberă debifată nu dispare din listă.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const toggleIndustry = (code: string) => {
    setIndustries((list) => (list.includes(code) ? list.filter((c) => c !== code) : [...list, code]));
    setSavedAt(null);
  };

  const set =
    (key: keyof FormState) =>
    (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
    ) => {
      setForm((f) => ({ ...f, [key]: e.target.value }));
      setSavedAt(null);
    };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (form.name.trim().length < 2) return setError("Introdu numele tău.");
    if (form.companyName.trim().length < 2) return setError("Introdu numele companiei.");

    const ints: Record<string, number | null> = {};
    for (const { key, label } of INT_FIELDS) {
      const v = strToInt(form[key]);
      if (v === "invalid") return setError(`„${label}” trebuie să fie un număr întreg pozitiv.`);
      ints[key] = v;
    }

    const payload = {
      account: { name: form.name, phone: form.phone },
      profile: {
        companyName: form.companyName,
        legalEntityType: form.legalEntityType,
        country: form.country,
        city: form.city,
        website: form.website,
        linkedinUrl: form.linkedinUrl,
        oneLiner: form.oneLiner,
        shortPitch: form.shortPitch,
        problem: form.problem,
        solution: form.solution,
        industries,
        businessModels: strToList(form.businessModels),
        fundingStage: form.fundingStage,
        useOfFunds: strToList(form.useOfFunds),
        tractionSummary: form.tractionSummary,
        expertNeeds: strToList(form.expertNeeds),
        hiringNeeds: strToList(form.hiringNeeds),
        deckUrl: form.deckUrl,
        pitchVideoUrl: form.pitchVideoUrl,
        ...ints,
      },
    };

    setSaving(true);
    try {
      const res = await fetch("/api/startup/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || "Nu s-a putut salva.");
      setSavedAt(Date.now());
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Eroare necunoscută.");
    } finally {
      setSaving(false);
    }
  }

  // Valoarea curentă din DB poate să nu fie în listă (date vechi) — o păstrăm vizibilă.
  const legalOptions =
    form.legalEntityType && !LEGAL_TYPES.includes(form.legalEntityType)
      ? [form.legalEntityType, ...LEGAL_TYPES]
      : LEGAL_TYPES;
  const stageOptions =
    form.fundingStage && !FUNDING_STAGES.some((s) => s.value === form.fundingStage)
      ? [{ value: form.fundingStage, label: STAGES.label(form.fundingStage) ?? form.fundingStage }, ...FUNDING_STAGES]
      : FUNDING_STAGES;

  return (
    <form onSubmit={submit} className="space-y-6 pb-24">
      <Section title="Account" description="Your personal login details.">
        <Field label="Email" hint="Email is your login and can't be changed here.">
          <input value={data.account.email} disabled className={`${inputCls} bg-[#F9FAFB] text-[#9CA3AF]`} />
        </Field>
        <Field label="Full name">
          <input value={form.name} onChange={set("name")} className={inputCls} />
        </Field>
        <Field label="Phone" hint="Optional. Include country code, e.g. +373…">
          <input value={form.phone} onChange={set("phone")} className={inputCls} />
        </Field>
      </Section>

      <Section title="Company identity" description="Shown to investors and experts on the platform.">
        <Field label="Company name">
          <input value={form.companyName} onChange={set("companyName")} className={inputCls} />
        </Field>
        <Field label="Legal entity type">
          <select value={form.legalEntityType} onChange={set("legalEntityType")} className={inputCls}>
            <option value="">—</option>
            {legalOptions.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </Field>
        <Field label="Country">
          <select value={form.country} onChange={set("country")} className={inputCls}>
            <option value="">—</option>
            {form.country && !(COUNTRIES as readonly string[]).includes(form.country) && (
              <option value={form.country}>{form.country}</option>
            )}
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="City">
          <input value={form.city} onChange={set("city")} className={inputCls} />
        </Field>
        <Field label="Website">
          <input value={form.website} onChange={set("website")} placeholder="https://" className={inputCls} />
        </Field>
        <Field label="LinkedIn">
          <input value={form.linkedinUrl} onChange={set("linkedinUrl")} placeholder="https://linkedin.com/company/…" className={inputCls} />
        </Field>
        <Field label="Founded year">
          <input value={form.foundedYear} onChange={set("foundedYear")} inputMode="numeric" className={inputCls} />
        </Field>
      </Section>

      <Section title="Pitch" description="How you describe the company.">
        <Field label="One-liner" wide>
          <input value={form.oneLiner} onChange={set("oneLiner")} maxLength={160} className={inputCls} />
        </Field>
        <Field label="Short pitch" wide>
          <textarea value={form.shortPitch} onChange={set("shortPitch")} rows={3} className={`${inputCls} resize-y`} />
        </Field>
        <Field label="Problem">
          <textarea value={form.problem} onChange={set("problem")} rows={4} className={`${inputCls} resize-y`} />
        </Field>
        <Field label="Solution">
          <textarea value={form.solution} onChange={set("solution")} rows={4} className={`${inputCls} resize-y`} />
        </Field>
        <Field label="Industries" hint="Pick all that apply." wide>
          <div className="flex flex-wrap gap-2">
            {industryOptions.map((o) => {
              const on = industries.includes(o.code);
              return (
                <button
                  key={o.code}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleIndustry(o.code)}
                  className={`rounded-full border px-3 py-[6px] text-[12.5px] font-medium transition ${
                    on
                      ? "border-[#2563EB] bg-[#EFF4FF] text-[#1D4ED8]"
                      : "border-[#E5E7EB] bg-white text-[#374151] hover:border-[#CBD5E1]"
                  }`}
                >
                  {o.icon ? `${o.icon} ` : ""}
                  {o.label}
                </button>
              );
            })}
          </div>
        </Field>
        <Field label="Business models" hint="Comma-separated, e.g. B2B SaaS, Marketplace." wide>
          <input value={form.businessModels} onChange={set("businessModels")} className={inputCls} />
        </Field>
      </Section>

      <Section title="Fundraising" description="Amounts in USD.">
        <Field label="Funding stage">
          <select value={form.fundingStage} onChange={set("fundingStage")} className={inputCls}>
            <option value="">—</option>
            {stageOptions.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Fundraising goal">
          <input value={form.fundraisingGoalUsd} onChange={set("fundraisingGoalUsd")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Min check">
          <input value={form.minCheckUsd} onChange={set("minCheckUsd")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Max check">
          <input value={form.maxCheckUsd} onChange={set("maxCheckUsd")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Use of funds" hint="Comma-separated." wide>
          <input value={form.useOfFunds} onChange={set("useOfFunds")} className={inputCls} />
        </Field>
        <Field label="Pitch deck URL">
          <input value={form.deckUrl} onChange={set("deckUrl")} placeholder="https://" className={inputCls} />
        </Field>
        <Field label="Pitch video URL">
          <input value={form.pitchVideoUrl} onChange={set("pitchVideoUrl")} placeholder="https://" className={inputCls} />
        </Field>
      </Section>

      <Section title="Team & traction">
        <Field label="Founders">
          <input value={form.founderCount} onChange={set("founderCount")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Team size">
          <input value={form.teamSize} onChange={set("teamSize")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Monthly revenue (USD)">
          <input value={form.monthlyRevenueUsd} onChange={set("monthlyRevenueUsd")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Users">
          <input value={form.usersCount} onChange={set("usersCount")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Traction summary" wide>
          <textarea value={form.tractionSummary} onChange={set("tractionSummary")} rows={3} className={`${inputCls} resize-y`} />
        </Field>
      </Section>

      <Section title="Needs" description="Used to match you with experts.">
        <Field label="Expert needs" hint="Comma-separated." wide>
          <input value={form.expertNeeds} onChange={set("expertNeeds")} className={inputCls} />
        </Field>
        <Field label="Hiring needs" hint="Comma-separated." wide>
          <input value={form.hiringNeeds} onChange={set("hiringNeeds")} className={inputCls} />
        </Field>
      </Section>

      {/* Bară de salvare fixă */}
      <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-3 rounded-[12px] border border-[#E8EBF0] bg-white/95 px-5 py-3 shadow-sm backdrop-blur">
        {error && (
          <span className="mr-auto rounded-[7px] bg-[#FEF2F2] px-3 py-[6px] text-[12.5px] text-[#DC2626]">
            {error}
          </span>
        )}
        {!error && savedAt && !dirty && (
          <span className="mr-auto flex items-center gap-1 text-[12.5px] font-semibold text-[#16A34A]">
            <Check className="h-4 w-4" /> Saved
          </span>
        )}
        <button
          type="button"
          onClick={() => {
            setForm(initial);
            setIndustries(initialIndustries);
            setError(null);
          }}
          disabled={!dirty || saving}
          className="rounded-[7px] px-4 py-2 text-[13px] font-semibold text-[#6B7280] hover:bg-[#F3F4F6] disabled:opacity-40"
        >
          Discard
        </button>
        <button
          type="submit"
          disabled={!dirty || saving}
          className="flex items-center gap-[6px] rounded-[7px] bg-[#2563EB] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-40"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save changes
        </button>
      </div>
    </form>
  );
}
