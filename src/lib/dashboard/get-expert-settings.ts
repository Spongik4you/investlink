import { prisma } from "@/lib/prisma";
import { AVAILABILITY, EXPERT_CATEGORIES, SECTORS, STAGES } from "@/lib/taxonomy";

/**
 * Valorile formularului de setări al expertului: tot ce se completează la
 * onboarding. Totul e string sau string[] (numerele ca text), ca formularul să
 * le poată compara și reseta simplu. Taxonomia rămâne în coduri.
 */
export type ExpertSettingsValues = {
  firstName: string;
  lastName: string;
  phone: string;
  title: string;
  headline: string;
  bio: string;
  country: string;
  city: string;
  linkedinUrl: string;
  website: string;
  portfolioUrl: string;
  yearsExperience: string;
  education: string;
  notableBrands: string;
  primaryCategory: string;
  skills: string[];
  industries: string[];
  rateRange: string;
  hourlyRateUsd: string;
  minProjectBudgetUsd: string;
  availability: string;
  equityPreference: string;
  preferredStartupStages: string[];
  collaborationTypes: string[];
  collaborationInterests: string[];
  ndaPreference: string;
  noticePeriod: string;
  pastClients: string;
  certifications: string[];
};

export type ExpertSettingsData = { email: string; values: ExpertSettingsValues };

const s = (v: string | null | undefined) => v ?? "";
const n = (v: number | null | undefined) => (v == null ? "" : String(v));

export async function getExpertSettings(expertProfileId: string): Promise<ExpertSettingsData | null> {
  const p = await prisma.expertProfile.findUnique({
    where: { id: expertProfileId },
    include: { user: { select: { email: true, phone: true } } },
  });
  if (!p) return null;

  return {
    email: p.user.email,
    values: {
      firstName: s(p.firstName),
      lastName: s(p.lastName),
      phone: s(p.user.phone),
      title: s(p.title),
      headline: s(p.headline),
      bio: s(p.bio),
      country: s(p.country),
      city: s(p.city),
      linkedinUrl: s(p.linkedinUrl),
      website: s(p.website),
      portfolioUrl: s(p.portfolioUrl),
      yearsExperience: n(p.yearsExperience),
      education: s(p.education),
      notableBrands: s(p.notableBrands),
      // Valorile vechi, încă necurățate, sunt aduse la cod aici.
      primaryCategory: s(EXPERT_CATEGORIES.normalize(p.primaryCategory)),
      skills: p.skills,
      industries: SECTORS.normalizeList(p.industries),
      rateRange: s(p.rateRange),
      hourlyRateUsd: n(p.hourlyRateUsd),
      minProjectBudgetUsd: n(p.minProjectBudgetUsd),
      availability: s(AVAILABILITY.normalize(p.availability)),
      equityPreference: s(p.equityPreference),
      preferredStartupStages: STAGES.normalizeList(p.preferredStartupStages),
      collaborationTypes: p.collaborationTypes,
      collaborationInterests: p.collaborationInterests,
      ndaPreference: s(p.ndaPreference),
      noticePeriod: s(p.noticePeriod),
      pastClients: s(p.pastClients),
      certifications: p.certifications,
    },
  };
}
