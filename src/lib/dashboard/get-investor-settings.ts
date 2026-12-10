import { prisma } from "@/lib/prisma";
import {
  GEOGRAPHIES,
  INVESTMENT_FREQUENCIES,
  INVESTOR_TYPES,
  RISK_APPETITES,
  SECTORS,
  STAGES,
  cleanLabel,
} from "@/lib/taxonomy";

/**
 * Valorile formularului de setări al investitorului: tot ce se completează la
 * onboarding. Totul e string sau string[] (numerele ca text). Taxonomia în coduri.
 *
 * investorType: codul tipului sau, pentru „other”, textul scris de investitor.
 */
export type InvestorSettingsValues = {
  firstName: string;
  lastName: string;
  phone: string;
  professionalTitle: string;
  bio: string;
  country: string;
  city: string;
  linkedinUrl: string;
  previousInvestments: string;
  successfulExits: string;
  investorType: string;
  sectors: string[];
  stages: string[];
  geographies: string[];
  ticketMinUsd: string;
  ticketMaxUsd: string;
  riskAppetite: string;
  investmentFrequency: string;
  preferredStartupValues: string[];
  boardPreference: string;
  coInvestingPreference: string;
  involvementTypes: string[];
};

export type InvestorSettingsData = { email: string; values: InvestorSettingsValues };

const s = (v: string | null | undefined) => v ?? "";
const n = (v: number | null | undefined) => (v == null ? "" : String(v));

export async function getInvestorSettings(investorProfileId: string): Promise<InvestorSettingsData | null> {
  const p = await prisma.investorProfile.findUnique({
    where: { id: investorProfileId },
    include: { user: { select: { email: true, phone: true } } },
  });
  if (!p) return null;

  const typeCode = INVESTOR_TYPES.code(p.investorType);
  const investorType =
    typeCode && typeCode !== "other" ? typeCode : cleanLabel(p.investorTypeOther) ?? cleanLabel(typeCode ? null : p.investorType) ?? "";

  return {
    email: p.user.email,
    values: {
      firstName: s(p.firstName),
      lastName: s(p.lastName),
      phone: s(p.user.phone),
      professionalTitle: s(p.professionalTitle),
      bio: s(p.bio),
      country: s(p.country),
      city: s(p.city),
      linkedinUrl: s(p.linkedinUrl),
      previousInvestments: s(p.previousInvestments),
      successfulExits: s(p.successfulExits),
      investorType,
      sectors: SECTORS.normalizeList(p.sectors),
      stages: STAGES.normalizeList(p.stages),
      geographies: GEOGRAPHIES.normalizeList(p.geographies),
      ticketMinUsd: n(p.ticketMinUsd),
      ticketMaxUsd: n(p.ticketMaxUsd),
      riskAppetite: s(RISK_APPETITES.normalize(p.riskAppetite)),
      investmentFrequency: s(INVESTMENT_FREQUENCIES.normalize(p.investmentFrequency)),
      preferredStartupValues: p.preferredStartupValues,
      boardPreference: s(p.boardPreference),
      coInvestingPreference: s(p.coInvestingPreference),
      involvementTypes: p.involvementTypes,
    },
  };
}
