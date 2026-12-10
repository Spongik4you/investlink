"use client";

import type { ExpertSettingsData, ExpertSettingsValues } from "@/lib/dashboard/get-expert-settings";
import { AVAILABILITY, EXPERT_CATEGORIES, SECTORS, STAGES } from "@/lib/taxonomy";
import {
  COLLABORATION_STYLE_OPTIONS,
  CREDENTIAL_OPTIONS,
  EDUCATION_OPTIONS,
  EQUITY_PREFERENCE_OPTIONS,
  EXPERT_SKILL_OPTIONS,
  NDA_OPTIONS,
  NOTICE_OPTIONS,
  PROJECT_TYPE_OPTIONS,
  RATE_OPTIONS,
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

const STAGE_CODES = ["pre-seed", "seed", "series-a", "series-b-plus", "any"];

const NUMBER_FIELDS: { key: keyof ExpertSettingsValues; label: string }[] = [
  { key: "yearsExperience", label: "Years of experience" },
  { key: "hourlyRateUsd", label: "Exact hourly rate" },
  { key: "minProjectBudgetUsd", label: "Minimum project budget" },
];

export function ExpertSettingsForm({ data }: { data: ExpertSettingsData }) {
  const { form, set, bind, dirty, saving, error, savedAt, reset, submit } = useSettingsForm<ExpertSettingsValues>(
    data.values,
    "/api/expert/settings",
  );

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submit((v) => {
      if (!v.firstName.trim() || !v.lastName.trim()) return "Please enter your first and last name.";
      const numbers: Record<string, number | null> = {};
      for (const { key, label } of NUMBER_FIELDS) {
        const n = toNumber(v[key] as string);
        if (n === "invalid") return `„${label}” must be a whole positive number.`;
        numbers[key] = n;
      }
      return { ...v, ...numbers };
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6 pb-6">
      <Section title="Account" description="Your login details and how startups address you.">
        <Field label="Email" hint="Email is your login and can't be changed here.">
          <input value={data.email} disabled className={`${inputCls} bg-[#F9FAFB] text-[#9CA3AF]`} />
        </Field>
        <Field label="Phone" hint="Optional. Include country code, e.g. +373…">
          <input {...bind("phone")} className={inputCls} />
        </Field>
        <Field label="First name">
          <input {...bind("firstName")} className={inputCls} />
        </Field>
        <Field label="Last name">
          <input {...bind("lastName")} className={inputCls} />
        </Field>
      </Section>

      <Section title="Professional identity" description="What founders see first on your profile.">
        <Field label="Professional title">
          <input {...bind("title")} placeholder="e.g. Senior Product Designer" className={inputCls} />
        </Field>
        <Field label="Headline">
          <input {...bind("headline")} placeholder="One line about what you do best" className={inputCls} />
        </Field>
        <Field label="Bio" wide>
          <textarea {...bind("bio")} rows={4} className={`${inputCls} resize-y`} />
        </Field>
        <Field label="Country">
          <CountrySelect value={form.country} onChange={(v) => set("country", v)} />
        </Field>
        <Field label="City">
          <input {...bind("city")} className={inputCls} />
        </Field>
        <Field label="Years of experience">
          <input {...bind("yearsExperience")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Education">
          <ChoiceSelect
            options={opts(EDUCATION_OPTIONS)}
            value={form.education}
            onChange={(v) => set("education", v)}
            allowOther
          />
        </Field>
        <Field label="Notable brands or companies you've worked with" wide>
          <input
            {...bind("notableBrands")}
            placeholder="e.g. Google, Stripe, McKinsey (or describe anonymized clients)"
            className={inputCls}
          />
        </Field>
        <Field label="LinkedIn">
          <input {...bind("linkedinUrl")} placeholder="https://linkedin.com/in/…" className={inputCls} />
        </Field>
        <Field label="Website">
          <input {...bind("website")} placeholder="https://…" className={inputCls} />
        </Field>
        <Field label="Portfolio" wide>
          <input {...bind("portfolioUrl")} placeholder="https://…" className={inputCls} />
        </Field>
      </Section>

      <Section title="Expertise" description="Used to match you with startups and in the expert directory.">
        <Field label="Primary category" wide>
          <ChoiceSelect
            options={vocabOpts(EXPERT_CATEGORIES)}
            value={form.primaryCategory}
            onChange={(v) => set("primaryCategory", v)}
            allowOther
          />
        </Field>
        <Field label="Skills" as="div" wide hint="Pick from the list or add your own.">
          <ChipGroup
            options={opts(EXPERT_SKILL_OPTIONS)}
            value={form.skills}
            onChange={(v) => set("skills", v)}
            allowCustom
          />
        </Field>
        <Field label="Industries" as="div" wide>
          <ChipGroup
            options={vocabOpts(SECTORS)}
            value={form.industries}
            onChange={(v) => set("industries", v)}
            allowCustom
          />
        </Field>
      </Section>

      <Section title="Rates & availability" description="Amounts in USD.">
        <Field label="Hourly rate range">
          <ChoiceSelect
            options={opts(RATE_OPTIONS)}
            value={form.rateRange}
            onChange={(v) => set("rateRange", v)}
            allowOther
          />
        </Field>
        <Field label="Exact hourly rate" hint="Optional. Used by the rate filter; if empty, the range's lower bound is used.">
          <input {...bind("hourlyRateUsd")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Minimum project budget">
          <input {...bind("minProjectBudgetUsd")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Availability">
          <ChoiceSelect
            options={vocabOpts(AVAILABILITY)}
            value={form.availability}
            onChange={(v) => set("availability", v)}
            allowOther
          />
        </Field>
        <Field label="Open to equity compensation?">
          <ChoiceSelect
            options={opts(EQUITY_PREFERENCE_OPTIONS)}
            value={form.equityPreference}
            onChange={(v) => set("equityPreference", v)}
            allowOther
          />
        </Field>
        <Field label="Preferred startup stages" as="div" wide>
          <ChipGroup
            options={vocabOpts(STAGES, STAGE_CODES)}
            value={form.preferredStartupStages}
            onChange={(v) => set("preferredStartupStages", v)}
            allowCustom
          />
        </Field>
      </Section>

      <Section title="How you work" description="Helps founders know what to expect.">
        <Field label="Collaboration style" as="div" wide>
          <ChipGroup
            options={opts(COLLABORATION_STYLE_OPTIONS)}
            value={form.collaborationTypes}
            onChange={(v) => set("collaborationTypes", v)}
            allowCustom
          />
        </Field>
        <Field label="Projects you're interested in" as="div" wide>
          <ChipGroup
            options={opts(PROJECT_TYPE_OPTIONS)}
            value={form.collaborationInterests}
            onChange={(v) => set("collaborationInterests", v)}
            allowCustom
          />
        </Field>
        <Field label="Willing to sign NDAs?">
          <ChoiceSelect
            options={opts(NDA_OPTIONS)}
            value={form.ndaPreference}
            onChange={(v) => set("ndaPreference", v)}
            allowOther
          />
        </Field>
        <Field label="Notice period">
          <ChoiceSelect
            options={opts(NOTICE_OPTIONS)}
            value={form.noticePeriod}
            onChange={(v) => set("noticePeriod", v)}
            allowOther
          />
        </Field>
      </Section>

      <Section title="Credibility" description="Proof that builds trust with founders.">
        <Field label="Credentials" as="div" wide>
          <ChipGroup
            options={opts(CREDENTIAL_OPTIONS)}
            value={form.certifications}
            onChange={(v) => set("certifications", v)}
            allowCustom
          />
        </Field>
        <Field label="Past clients & results" wide>
          <textarea {...bind("pastClients")} rows={4} className={`${inputCls} resize-y`} />
        </Field>
      </Section>

      <SaveBar dirty={dirty} saving={saving} error={error} savedAt={savedAt} onReset={reset} />
    </form>
  );
}
