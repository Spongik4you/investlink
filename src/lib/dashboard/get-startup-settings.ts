import { prisma } from "@/lib/prisma";
import { SECTORS, STAGES } from "@/lib/taxonomy";

/**
 * Valorile formularului de setări al startup-ului: contul + tot ce se
 * completează la onboarding. Totul e string sau string[] (numerele ca text),
 * ca formularul să le poată compara și reseta simplu. Taxonomia în coduri.
 */
export type StartupSettingsValues = {
  name: string;
  phone: string;
  companyName: string;
  legalEntityType: string;
  country: string;
  city: string;
  foundedYear: string;
  website: string;
  linkedinUrl: string;
  oneLiner: string;
  shortPitch: string;
  keyMetric: string;
  problem: string;
  solution: string;
  industries: string[];
  businessModels: string[];
  companyStage: string;
  fundingStage: string;
  fundraisingGoalUsd: string;
  equityOfferedPct: string;
  preMoneyValuationUsd: string;
  minCheckUsd: string;
  maxCheckUsd: string;
  revenueRange: string;
  monthlyRevenueUsd: string;
  useOfFunds: string[];
  founderCount: string;
  teamSize: string;
  founderBackgrounds: string[];
  tractionHighlights: string[];
  tractionSummary: string;
  previousFunding: string;
  usersCount: string;
  monthlyGrowthRate: string;
  expertNeeds: string[];
  expertEngagementModel: string;
  expertBudget: string;
  hiringNeeds: string[];
  startupValues: string[];
  deckUrl: string;
  pitchVideoUrl: string;
};

export type StartupSettingsData = { email: string; values: StartupSettingsValues };

const s = (v: string | null | undefined) => v ?? "";
const n = (v: number | null | undefined) => (v == null ? "" : String(v));

export async function getStartupSettings(startupProfileId: string): Promise<StartupSettingsData | null> {
  const p = await prisma.startupProfile.findUnique({
    where: { id: startupProfileId },
    include: { user: { select: { email: true, name: true, phone: true } } },
  });
  if (!p) return null;

  return {
    email: p.user.email,
    values: {
      name: s(p.user.name),
      phone: s(p.user.phone),
      companyName: s(p.companyName),
      legalEntityType: s(p.legalEntityType),
      country: s(p.country),
      city: s(p.city),
      foundedYear: n(p.foundedYear),
      website: s(p.website),
      linkedinUrl: s(p.linkedinUrl),
      oneLiner: s(p.oneLiner),
      shortPitch: s(p.shortPitch),
      keyMetric: s(p.keyMetric),
      problem: s(p.problem),
      solution: s(p.solution),
      industries: SECTORS.normalizeList(p.industries),
      businessModels: p.businessModels,
      companyStage: s(p.companyStage),
      fundingStage: s(STAGES.normalize(p.fundingStage)),
      fundraisingGoalUsd: n(p.fundraisingGoalUsd),
      equityOfferedPct: n(p.equityOfferedPct),
      preMoneyValuationUsd: n(p.preMoneyValuationUsd),
      minCheckUsd: n(p.minCheckUsd),
      maxCheckUsd: n(p.maxCheckUsd),
      revenueRange: s(p.revenueRange),
      monthlyRevenueUsd: n(p.monthlyRevenueUsd),
      useOfFunds: p.useOfFunds,
      founderCount: n(p.founderCount),
      teamSize: n(p.teamSize),
      founderBackgrounds: p.founderBackgrounds,
      tractionHighlights: p.tractionHighlights,
      tractionSummary: s(p.tractionSummary),
      previousFunding: s(p.previousFunding),
      usersCount: n(p.usersCount),
      monthlyGrowthRate: n(p.monthlyGrowthRate),
      expertNeeds: p.expertNeeds,
      expertEngagementModel: s(p.expertEngagementModel),
      expertBudget: s(p.expertBudget),
      hiringNeeds: p.hiringNeeds,
      startupValues: p.startupValues,
      deckUrl: s(p.deckUrl),
      pitchVideoUrl: s(p.pitchVideoUrl),
    },
  };
}
