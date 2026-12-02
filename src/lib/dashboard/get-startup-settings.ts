import { prisma } from "@/lib/prisma";

/**
 * Datele editabile din pagina „System Settings" a startup-ului: contul (User)
 * + profilul public al companiei (StartupProfile). Plain object serializabil,
 * ca să poată fi trimis direct unei componente client.
 */
export type StartupSettingsData = {
  account: {
    email: string;
    name: string;
    phone: string;
  };
  profile: {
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
    industries: string[];
    businessModels: string[];
    fundingStage: string;
    foundedYear: number | null;
    fundraisingGoalUsd: number | null;
    minCheckUsd: number | null;
    maxCheckUsd: number | null;
    useOfFunds: string[];
    founderCount: number | null;
    teamSize: number | null;
    tractionSummary: string;
    monthlyRevenueUsd: number | null;
    usersCount: number | null;
    expertNeeds: string[];
    hiringNeeds: string[];
    deckUrl: string;
    pitchVideoUrl: string;
  };
};

export async function getStartupSettings(
  startupProfileId: string,
): Promise<StartupSettingsData | null> {
  const p = await prisma.startupProfile.findUnique({
    where: { id: startupProfileId },
    include: { user: { select: { email: true, name: true, phone: true } } },
  });
  if (!p) return null;

  return {
    account: {
      email: p.user.email,
      name: p.user.name ?? "",
      phone: p.user.phone ?? "",
    },
    profile: {
      companyName: p.companyName ?? "",
      legalEntityType: p.legalEntityType ?? "",
      country: p.country ?? "",
      city: p.city ?? "",
      website: p.website ?? "",
      linkedinUrl: p.linkedinUrl ?? "",
      oneLiner: p.oneLiner ?? "",
      shortPitch: p.shortPitch ?? "",
      problem: p.problem ?? "",
      solution: p.solution ?? "",
      industries: p.industries,
      businessModels: p.businessModels,
      fundingStage: p.fundingStage ?? "",
      foundedYear: p.foundedYear,
      fundraisingGoalUsd: p.fundraisingGoalUsd,
      minCheckUsd: p.minCheckUsd,
      maxCheckUsd: p.maxCheckUsd,
      useOfFunds: p.useOfFunds,
      founderCount: p.founderCount,
      teamSize: p.teamSize,
      tractionSummary: p.tractionSummary ?? "",
      monthlyRevenueUsd: p.monthlyRevenueUsd,
      usersCount: p.usersCount,
      expertNeeds: p.expertNeeds,
      hiringNeeds: p.hiringNeeds,
      deckUrl: p.deckUrl ?? "",
      pitchVideoUrl: p.pitchVideoUrl ?? "",
    },
  };
}
