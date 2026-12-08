import { prisma } from "@/lib/prisma";
import { INVESTOR_TYPES, SECTORS, STAGES, investorTypeLabel } from "@/lib/taxonomy";

export type InvestorForStartupCard = {
  investorProfileId: string;
  name: string;
  title: string | null;
  investorType: string | null;
  location: string | null;
  sectors: string[];
  stages: string[];
  ticketMinUsd: number | null;
  ticketMaxUsd: number | null;
  hasPendingInterest: boolean;
};

export type InvestorForStartupFilters = {
  search?: string;
  investorType?: string;
  sector?: string;
};

function nameFrom(
  first?: string | null,
  last?: string | null,
  fallback?: string | null,
): string {
  const composed = [first?.trim(), last?.trim()].filter(Boolean).join(" ");
  return composed || fallback?.trim() || "Investor";
}

function locationOf(country: string | null, city: string | null): string | null {
  const parts = [city?.trim(), country?.trim()].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : null;
}

/**
 * Investitorii pe care îi vede un startup care caută capital, marcând care au
 * deja un interes activ (PENDING sau ACCEPTED) cu acest startup — blocare
 * strictă bidirecțională (consistent cu B1.5).
 *
 * startupProfileId vine din sesiune (getCurrentStartupProfile), nu din client.
 */
export async function getInvestorsForStartup(
  startupProfileId: string,
  filters: InvestorForStartupFilters = {},
): Promise<InvestorForStartupCard[]> {
  const and: Array<Record<string, unknown>> = [
    // Poarta reală: investitorul a TERMINAT onboarding-ul — nu „are nume".
    // Un profil valid dar cu nume gol pe InvestorProfile (numele a rămas doar
    // pe User) rămânea invizibil pentru toate startup-urile. Vizibilitatea nu
    // mai depinde de un câmp de afișare.
    { user: { onboardingStatus: "COMPLETED" } },
  ];

  if (filters.search?.trim()) {
    const q = filters.search.trim();
    and.push({
      OR: [
        { firstName: { contains: q, mode: "insensitive" } },
        { lastName: { contains: q, mode: "insensitive" } },
        { professionalTitle: { contains: q, mode: "insensitive" } },
        { sectors: { hasSome: SECTORS.variants(q) } },
      ],
    });
  }

  if (filters.investorType?.trim()) {
    and.push({ investorType: { in: INVESTOR_TYPES.variants(filters.investorType.trim()) } });
  }

  if (filters.sector?.trim()) {
    and.push({ sectors: { hasSome: SECTORS.variants(filters.sector.trim()) } });
  }

  const investors = await prisma.investorProfile.findMany({
    where: { AND: and },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      professionalTitle: true,
      investorType: true,
      investorTypeOther: true,
      country: true,
      city: true,
      sectors: true,
      stages: true,
      ticketMinUsd: true,
      ticketMaxUsd: true,
      user: { select: { name: true } },
      investmentInterests: {
        where: {
          startupProfileId,
          status: { in: ["PENDING", "ACCEPTED"] },
        },
        select: { id: true },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 60,
  });

  return investors.map((inv) => ({
    investorProfileId: inv.id,
    name: nameFrom(inv.firstName, inv.lastName, inv.user?.name),
    title: inv.professionalTitle,
    investorType: investorTypeLabel(inv.investorType, inv.investorTypeOther),
    location: locationOf(inv.country, inv.city),
    sectors: SECTORS.labels(inv.sectors).slice(0, 4),
    stages: STAGES.labels(inv.stages).slice(0, 4),
    ticketMinUsd: inv.ticketMinUsd ?? null,
    ticketMaxUsd: inv.ticketMaxUsd ?? null,
    hasPendingInterest: inv.investmentInterests.length > 0,
  }));
}

/** Tipurile de investitor prezente, ca etichete, în ordinea din taxonomie. */
export async function getInvestorTypes(): Promise<string[]> {
  const rows = await prisma.investorProfile.findMany({
    where: { investorType: { not: null }, user: { onboardingStatus: "COMPLETED" } },
    select: { investorType: true, investorTypeOther: true },
    distinct: ["investorType", "investorTypeOther"],
  });
  return INVESTOR_TYPES.sortedLabels(rows.map((r) => investorTypeLabel(r.investorType, r.investorTypeOther)));
}
