"use client";

import type { InvestorSettingsData, InvestorSettingsValues } from "@/lib/dashboard/get-investor-settings";
import {
  GEOGRAPHIES,
  INVESTMENT_FREQUENCIES,
  INVESTOR_TYPES,
  RISK_APPETITES,
  SECTORS,
  STAGES,
} from "@/lib/taxonomy";
import {
  BOARD_PREFERENCE_OPTIONS,
  CO_INVESTING_OPTIONS,
  PREVIOUS_INVESTMENTS_OPTIONS,
  STARTUP_VALUE_OPTIONS,
  SUCCESSFUL_EXITS_OPTIONS,
  TICKET_SIZE_OPTIONS,
} from "@/lib/profile-options";
import {
  ChipGroup,
  ChoiceSelect,
  CountrySelect,
  Field,
  SaveBar,
  Section,
  inputCls,
  numToStr,
  opts,
  toNumber,
  useSettingsForm,
  vocabOpts,
} from "@/components/dashboard/shared/settings/ui";

const TYPE_CODES = INVESTOR_TYPES.codes.filter((c) => c !== "other");
const STAGE_CODES = ["pre-seed", "seed", "series-a", "series-b", "series-c-plus", "growth"];

export function InvestorSettingsForm({ data }: { data: InvestorSettingsData }) {
  const { form, set, bind, dirty, saving, error, savedAt, reset, submit } = useSettingsForm<InvestorSettingsValues>(
    data.values,
    "/api/investor/settings",
  );

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submit((v) => {
      if (!v.firstName.trim() || !v.lastName.trim()) return "Please enter your first and last name.";
      const min = toNumber(v.ticketMinUsd);
      const max = toNumber(v.ticketMaxUsd);
      if (min === "invalid" || max === "invalid") return "Ticket sizes must be whole positive numbers.";
      if (min != null && max != null && min > max) return "The minimum ticket can't be larger than the maximum.";
      return { ...v, ticketMinUsd: min, ticketMaxUsd: max };
    });
  }

  /** Completează min/max dintr-un interval de la onboarding. */
  function applyTicketPreset(key: string) {
    const o = TICKET_SIZE_OPTIONS.find((t) => t.key === key);
    if (!o) return;
    set("ticketMinUsd", numToStr(o.min));
    set("ticketMaxUsd", numToStr(o.max));
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6 pb-6">
      <Section title="Account" description="Your login details and how founders address you.">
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

      <Section title="Investor profile" description="What startups see about you.">
        <Field label="Professional title">
          <input {...bind("professionalTitle")} placeholder="e.g. Angel Investor, Partner at…" className={inputCls} />
        </Field>
        <Field label="Investor type">
          <ChoiceSelect
            options={vocabOpts(INVESTOR_TYPES, TYPE_CODES)}
            value={form.investorType}
            onChange={(v) => set("investorType", v)}
            allowOther
          />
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
        <Field label="LinkedIn" wide>
          <input {...bind("linkedinUrl")} placeholder="https://linkedin.com/in/…" className={inputCls} />
        </Field>
        <Field label="Previous investments">
          <ChoiceSelect
            options={opts(PREVIOUS_INVESTMENTS_OPTIONS)}
            value={form.previousInvestments}
            onChange={(v) => set("previousInvestments", v)}
            allowOther
          />
        </Field>
        <Field label="Successful exits">
          <ChoiceSelect
            options={opts(SUCCESSFUL_EXITS_OPTIONS)}
            value={form.successfulExits}
            onChange={(v) => set("successfulExits", v)}
            allowOther
          />
        </Field>
      </Section>

      <Section title="Investment thesis" description="Startups are matched to you by these.">
        <Field label="Sectors" as="div" wide>
          <ChipGroup options={vocabOpts(SECTORS)} value={form.sectors} onChange={(v) => set("sectors", v)} allowCustom />
        </Field>
        <Field label="Stages" as="div" wide>
          <ChipGroup
            options={vocabOpts(STAGES, STAGE_CODES)}
            value={form.stages}
            onChange={(v) => set("stages", v)}
            allowCustom
          />
        </Field>
        <Field label="Geographies" as="div" wide>
          <ChipGroup
            options={vocabOpts(GEOGRAPHIES)}
            value={form.geographies}
            onChange={(v) => set("geographies", v)}
            allowCustom
            customPlaceholder="Add a country or region…"
          />
        </Field>
      </Section>

      <Section title="Capital" description="Amounts in USD.">
        <Field label="Typical ticket" as="div" wide hint="Pick a range to fill in the amounts, or type them yourself.">
          <div className="flex flex-wrap gap-2">
            {TICKET_SIZE_OPTIONS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => applyTicketPreset(t.key)}
                className="rounded-full border border-[#E5E7EB] px-3 py-[6px] text-[12.5px] font-medium text-[#374151] hover:border-[#2563EB] hover:text-[#1D4ED8]"
              >
                {t.label}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Minimum ticket">
          <input {...bind("ticketMinUsd")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Maximum ticket">
          <input {...bind("ticketMaxUsd")} inputMode="numeric" className={inputCls} />
        </Field>
        <Field label="Risk appetite">
          <ChoiceSelect
            options={vocabOpts(RISK_APPETITES)}
            value={form.riskAppetite}
            onChange={(v) => set("riskAppetite", v)}
          />
        </Field>
        <Field label="Deals per year">
          <ChoiceSelect
            options={vocabOpts(INVESTMENT_FREQUENCIES)}
            value={form.investmentFrequency}
            onChange={(v) => set("investmentFrequency", v)}
            allowOther
          />
        </Field>
      </Section>

      <Section title="How you invest" description="What you look for and how involved you like to be.">
        <Field label="What you value in a startup" as="div" wide>
          <ChipGroup
            options={opts(STARTUP_VALUE_OPTIONS)}
            value={form.preferredStartupValues}
            onChange={(v) => set("preferredStartupValues", v)}
            allowCustom
          />
        </Field>
        <Field label="Want a board seat?">
          <ChoiceSelect
            options={opts(BOARD_PREFERENCE_OPTIONS)}
            value={form.boardPreference}
            onChange={(v) => set("boardPreference", v)}
            allowOther
          />
        </Field>
        <Field label="Co-investing">
          <ChoiceSelect
            options={opts(CO_INVESTING_OPTIONS)}
            value={form.coInvestingPreference}
            onChange={(v) => set("coInvestingPreference", v)}
            allowOther
          />
        </Field>
        <Field label="Involvement" as="div" wide hint="e.g. Advisory, Board observer, Introductions.">
          <ChipGroup
            options={[]}
            value={form.involvementTypes}
            onChange={(v) => set("involvementTypes", v)}
            allowCustom
          />
        </Field>
      </Section>

      <SaveBar dirty={dirty} saving={saving} error={error} savedAt={savedAt} onReset={reset} />
    </form>
  );
}
