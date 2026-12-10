/**
 * Recuperează răspunsurile de onboarding care nu ajungeau în profil.
 *
 * Până la 2026-12-10, o parte din răspunsuri se salvau doar în
 * User.onboardingPayload (JSON brut), din cauza unor nume de câmpuri
 * nepotrivite. Exemple: utilizarea banilor, equity, background-ul fondatorilor,
 * NDA, preferința pentru board.
 * Scriptul recalculează profilul din payload cu builder-ele actuale
 * (onboarding-persist.ts) și completează DOAR câmpurile din listele de mai jos
 * care sunt încă goale. Nu suprascrie nimic din ce a editat omul între timp.
 *
 * Implicit e DRY RUN: arată ce ar completa. Cu --apply scrie. Idempotent.
 *
 *   npm run db:backfill-profile-fields
 *   npm run db:backfill-profile-fields -- --apply
 */
import { PrismaClient } from "@prisma/client";

import {
  type OnboardingStepPayload,
  buildExpertProfileData,
  buildInvestorProfileData,
  buildStartupProfileData,
} from "../src/lib/onboarding-persist";

const prisma = new PrismaClient({
  datasources: { db: { url: process.env.DIRECT_URL ?? process.env.DATABASE_URL } },
});
const APPLY = process.argv.includes("--apply");

const STARTUP_FIELDS = [
  "keyMetric",
  "equityOfferedPct",
  "preMoneyValuationUsd",
  "revenueRange",
  "useOfFunds",
  "minCheckUsd",
  "founderCount",
  "teamSize",
  "founderBackgrounds",
  "tractionHighlights",
  "previousFunding",
  "expertNeeds",
  "expertEngagementModel",
  "expertBudget",
] as const;

const EXPERT_FIELDS = [
  "education",
  "notableBrands",
  "rateRange",
  "hourlyRateUsd",
  "equityPreference",
  "ndaPreference",
  "noticePeriod",
  "preferredStartupStages",
  "availability",
  "primaryCategory",
] as const;

const INVESTOR_FIELDS = [
  "boardPreference",
  "preferredStartupValues",
  "coInvestingPreference",
  "previousInvestments",
  "successfulExits",
  "ticketMinUsd",
  "ticketMaxUsd",
] as const;

const isEmpty = (v: unknown) => v == null || v === "" || (Array.isArray(v) && v.length === 0);

/** Câmpurile goale în profil, dar cu valoare în payload-ul recalculat. */
function missing(current: Record<string, unknown>, rebuilt: Record<string, unknown>, fields: readonly string[]) {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    if (isEmpty(current[f]) && !isEmpty(rebuilt[f])) out[f] = rebuilt[f];
  }
  return out;
}

function stepsOf(payload: unknown): OnboardingStepPayload | null {
  const steps = (payload as { steps?: unknown } | null)?.steps;
  return steps && typeof steps === "object" ? (steps as OnboardingStepPayload) : null;
}

let records = 0;
let fields = 0;

async function report(label: string, data: Record<string, unknown>, write: () => Promise<unknown>) {
  const keys = Object.keys(data);
  if (keys.length === 0) return;
  records++;
  fields += keys.length;
  console.log(`\n• ${label}`);
  for (const k of keys) console.log(`    ${k}: ${JSON.stringify(data[k])}`);
  if (APPLY) await write();
}

async function main() {
  console.log(APPLY ? "MOD: APPLY — se scrie în DB." : "MOD: DRY RUN — nu se scrie nimic.");

  const users = await prisma.user.findMany({
    where: { onboardingStatus: "COMPLETED" },
    select: {
      email: true,
      type: true,
      onboardingPayload: true,
      startupProfile: true,
      expertProfile: true,
      investorProfile: true,
    },
  });

  for (const u of users) {
    const steps = stepsOf(u.onboardingPayload);
    if (!steps) continue;

    if (u.type === "STARTUP" && u.startupProfile) {
      const p = u.startupProfile;
      const data = missing(p, buildStartupProfileData(steps) as Record<string, unknown>, STARTUP_FIELDS);
      await report(`Startup ${p.companyName ?? u.email}`, data, () =>
        prisma.startupProfile.update({ where: { id: p.id }, data }),
      );
    } else if (u.type === "EXPERT" && u.expertProfile) {
      const p = u.expertProfile;
      const data = missing(p, buildExpertProfileData(steps) as Record<string, unknown>, EXPERT_FIELDS);
      await report(`Expert ${[p.firstName, p.lastName].filter(Boolean).join(" ") || u.email}`, data, () =>
        prisma.expertProfile.update({ where: { id: p.id }, data }),
      );
    } else if (u.type === "INVESTOR" && u.investorProfile) {
      const p = u.investorProfile;
      const type = (u.onboardingPayload as { investorType?: string } | null)?.investorType;
      const data = missing(p, buildInvestorProfileData(type, steps) as Record<string, unknown>, INVESTOR_FIELDS);
      await report(`Investor ${[p.firstName, p.lastName].filter(Boolean).join(" ") || u.email}`, data, () =>
        prisma.investorProfile.update({ where: { id: p.id }, data }),
      );
    }
  }

  console.log(`\n${records} profiluri, ${fields} câmpuri ${APPLY ? "completate" : "de completat"}.`);
  if (!APPLY && records > 0) console.log("Rulează cu --apply ca să scrii.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
