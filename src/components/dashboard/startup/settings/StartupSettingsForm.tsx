"use client";

import type { StartupSettingsData, StartupSettingsValues } from "@/lib/dashboard/get-startup-settings";
import { SECTORS, STAGES, stripEmoji } from "@/lib/taxonomy";
import {
  ENGAGEMENT_MODELS,
  EXPERT_BUDGET_OPTIONS,
  FOUNDER_BACKGROUNDS,
  FUND_USE_OPTIONS,
  LEGAL_ENTITY_TYPES,
  PREVIOUS_FUNDING_OPTIONS,
  REVENUE_OPTIONS,
  STARTUP_EXPERT_NEEDS,
  TRACTION_OPTIONS,
} from "@/lib/profile-options";
import {
  ChipGroup,
  ChoiceSelect,
  CountrySelect,
  Field,
  SaveBar,
  Section,
  inputCls,
  opts,
  toNumber,
  useSettingsForm,
  vocabOpts,
} from "@/components/dashboard/shared/settings/ui";

// Etapele oferite la onboarding (StartupStep2).
const STAGE_CODES = ["pre-seed", "seed", "series-a", "series-b-plus"];

// Nevoile se salvează fără emoji („Legal / Compliance”); iconița rămâne doar la afișare.
const NEED_OPTIONS = STARTUP_EXPERT_NEEDS.map((t) => {
  const label = stripEmoji(t);
  return { value: label, label, icon: t.replace(label, "").trim() || undefined };
});

const ENGAGEMENT_OPTIONS = ENGAGEMENT_MODELS.map((m) => ({ value: m.key, label: m.name, icon: m.icon }));

const NUMBER_FIELDS: { key: keyof StartupSettingsValues; label: string; decimal?: boolean }[] = [
  { key: "foundedYear", label: "Founded year" },
  { key: "fundraisingGoalUsd", label: "Fundraising goal" },
  { key: "equityOfferedPct", label: "Equity offered", decimal: true },
  { key: "preMoneyValuationUsd", label: "Pre-money valuation" },
  { key: "minCheckUsd", label: "Minimum investment" },
  { key: "maxCheckUsd", label: "Maximum investment" },
  { key: "monthlyRevenueUsd", label: "Exact monthly revenue" },
  { key: "founderCount", label: "Founders" },
  { key: "teamSize", label: "Team size" },
  { key: "usersCount", label: "Users" },
  { key: "monthlyGrowthRate", label: "Monthly growth", decimal: true },
];

export function StartupSettingsForm({ data }: { data: StartupSettingsData }) {
  const { form, set, bind, dirty, saving, error, savedAt, reset, submit } = useSettingsForm<StartupSettingsValues>(
    data.values,
    "/api/startup/settings",
  );

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submit((v) => {
      if (v.name.trim().length < 2) return "Please enter your name.";
      if (v.companyName.trim().length < 2) return "Please enter the company name.";
      const numbers: Record<string, number | null> = {};
      for (const { key, label, decimal } of NUMBER_FIELDS) {
        const n = toNumber(v[key] as string, { integer: !decimal });
        if (n === "invalid") return `„${label}” must be a positive ${decimal ? "number" : "whole number"}.`;
        numbers[key] = n;
      }
      const { minCheckUsd: min, maxCheckUsd: max, equityOfferedPct: equity } = numbers;
      if (min != null && max != null && min > max) return "The minimum investment can't be larger than the maximum.";
      if (equity != null && equity > 100) return "Equity offered can't be more than 100%.";
      return { ...v, ...numbers };
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6 pb-6">
      <Section title="Account" description="Your personal login details.">
        <Field label="Email" hint="Email is your login and can't be changed here.">
          <input value={data.email} disabled className={`${inputCls} bg-[#F9FAFB] text-[#9CA3AF]`} />
        </Field>
        <Field label="Full name">
          <input {...bind("name")} className={inputCls} />
        </Field>
        <Field label="Phone" hint="Optional. Include country code, e.g. +373…">
          <input {...bind("phone")} className={inputCls} />
        </Field>
      </Section>

      <Section title="Company" description="Shown to investors and experts on the platform.">
        <Field label="Company name">
          <input {...bind("companyName")} className={inputCls} />
        </Field>
        <Field label="Legal entity type">
          <ChoiceSelect
            options={opts(LEGAL_ENTITY_TYPES)}
            value={form.legalEntityType}
            onChange={(v) => set("legalEntityType", v)}
            allowOther
          />
        </Field>
        <Field label="Country">
          <CountrySelect value={form.country} onChange={(v) => set("country", v)} />
        </Field>
        <Field label="City">
          <input {...bind("city")} className={inputCls} />
        </Field>
        <Field label="Founded year">
          <input {...bind("foundedYear")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Website">
          <input {...bind("website")} placeholder="https://…" className={inputCls} />
        </Field>
        <Field label="LinkedIn" wide>
          <input {...bind("linkedinUrl")} placeholder="https://linkedin.com/company/…" className={inputCls} />
        </Field>
      </Section>

      <Section title="Pitch" description="How you explain the company in a few lines.">
        <Field label="One-liner" wide>
          <input {...bind("oneLiner")} maxLength={160} className={inputCls} />
        </Field>
        <Field label="Short pitch" wide>
          <textarea {...bind("shortPitch")} rows={3} className={`${inputCls} resize-y`} />
        </Field>
        <Field label="Key metric" wide hint="Your strongest number, e.g. $1.2M ARR · 40+ enterprise clients.">
          <input {...bind("keyMetric")} className={inputCls} />
        </Field>
        <Field label="Problem">
          <textarea {...bind("problem")} rows={4} className={`${inputCls} resize-y`} />
        </Field>
        <Field label="Solution">
          <textarea {...bind("solution")} rows={4} className={`${inputCls} resize-y`} />
        </Field>
      </Section>

      <Section title="Market & stage">
        <Field label="Industries" as="div" wide>
          <ChipGroup
            options={vocabOpts(SECTORS)}
            value={form.industries}
            onChange={(v) => set("industries", v)}
            allowCustom
          />
        </Field>
        <Field label="Business models" as="div" wide hint="e.g. SaaS, Marketplace, Subscription.">
          <ChipGroup
            options={[]}
            value={form.businessModels}
            onChange={(v) => set("businessModels", v)}
            allowCustom
          />
        </Field>
        <Field label="Funding stage">
          <ChoiceSelect
            options={vocabOpts(STAGES, STAGE_CODES)}
            value={form.fundingStage}
            onChange={(v) => set("fundingStage", v)}
            allowOther
          />
        </Field>
        <Field label="Company stage" hint="e.g. Idea, MVP, Early revenue.">
          <input {...bind("companyStage")} className={inputCls} />
        </Field>
      </Section>

      <Section title="Fundraising" description="Amounts in USD.">
        <Field label="Fundraising goal">
          <input {...bind("fundraisingGoalUsd")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Equity offered (%)">
          <input {...bind("equityOfferedPct")} inputMode="decimal" className={inputCls} />
        </Field>
        <Field label="Pre-money valuation">
          <input {...bind("preMoneyValuationUsd")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Previous funding">
          <ChoiceSelect
            options={opts(PREVIOUS_FUNDING_OPTIONS)}
            value={form.previousFunding}
            onChange={(v) => set("previousFunding", v)}
            allowOther
          />
        </Field>
        <Field label="Minimum investment">
          <input {...bind("minCheckUsd")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Maximum investment">
          <input {...bind("maxCheckUsd")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Use of funds" as="div" wide>
          <ChipGroup
            options={opts(FUND_USE_OPTIONS)}
            value={form.useOfFunds}
            onChange={(v) => set("useOfFunds", v)}
            allowCustom
          />
        </Field>
      </Section>

      <Section title="Team & traction">
        <Field label="Founders">
          <input {...bind("founderCount")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Team size">
          <input {...bind("teamSize")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Founder background" as="div" wide>
          <ChipGroup
            options={opts(FOUNDER_BACKGROUNDS)}
            value={form.founderBackgrounds}
            onChange={(v) => set("founderBackgrounds", v)}
            allowCustom
          />
        </Field>
        <Field label="Traction highlights" as="div" wide>
          <ChipGroup
            options={opts(TRACTION_OPTIONS)}
            value={form.tractionHighlights}
            onChange={(v) => set("tractionHighlights", v)}
            allowCustom
          />
        </Field>
        <Field label="Revenue">
          <ChoiceSelect
            options={opts(REVENUE_OPTIONS)}
            value={form.revenueRange}
            onChange={(v) => set("revenueRange", v)}
            allowOther
          />
        </Field>
        <Field label="Exact monthly revenue" hint="Optional.">
          <input {...bind("monthlyRevenueUsd")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Users">
          <input {...bind("usersCount")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Monthly growth (%)">
          <input {...bind("monthlyGrowthRate")} inputMode="decimal" className={inputCls} />
        </Field>
        <Field label="Traction summary" wide>
          <textarea {...bind("tractionSummary")} rows={3} className={`${inputCls} resize-y`} />
        </Field>
      </Section>

      <Section title="Expert needs" description="Used to match you with experts.">
        <Field label="Expertise you need" as="div" wide>
          <ChipGroup
            options={NEED_OPTIONS}
            value={form.expertNeeds}
            onChange={(v) => set("expertNeeds", v)}
            allowCustom
          />
        </Field>
        <Field label="Preferred engagement model">
          <ChoiceSelect
            options={ENGAGEMENT_OPTIONS}
            value={form.expertEngagementModel}
            onChange={(v) => set("expertEngagementModel", v)}
            allowOther
          />
        </Field>
        <Field label="Budget for experts">
          <ChoiceSelect
            options={opts(EXPERT_BUDGET_OPTIONS)}
            value={form.expertBudget}
            onChange={(v) => set("expertBudget", v)}
            allowOther
          />
        </Field>
        <Field label="Hiring needs" as="div" wide hint="Roles you're looking to hire.">
          <ChipGroup
            options={[]}
            value={form.hiringNeeds}
            onChange={(v) => set("hiringNeeds", v)}
            allowCustom
          />
        </Field>
        <Field label="Startup values" as="div" wide hint="e.g. Transparency, Speed, Customer obsession.">
          <ChipGroup
            options={[]}
            value={form.startupValues}
            onChange={(v) => set("startupValues", v)}
            allowCustom
          />
        </Field>
      </Section>

      <Section title="Materials">
        <Field label="Pitch deck link">
          <input {...bind("deckUrl")} placeholder="https://…" className={inputCls} />
        </Field>
        <Field label="Pitch video link">
          <input {...bind("pitchVideoUrl")} placeholder="https://…" className={inputCls} />
        </Field>
      </Section>

      <SaveBar dirty={dirty} saving={saving} error={error} savedAt={savedAt} onReset={reset} />
    </form>
  );
}
