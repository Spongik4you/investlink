/**
 * Curățarea datelor de profil după unificarea bazei de date.
 *
 * Aduce valorile vechi la forma din src/lib/taxonomy:
 *  - câmpurile cu listă fixă (tip investitor, sectoare, etape, regiuni,
 *    categorie expert, disponibilitate, risc, frecvență) → coduri
 *    („Angel” / „angel” → „angel”; „🤖 AI / ML” → „ai”);
 *  - țările → numele din lista de țări („România” → „Romania”);
 *  - listele libere (nevoi, competențe, modele de business…) → fără emoji,
 *    cu Majusculă, fără duplicate.
 *
 * Implicit rulează în modul DRY RUN: afișează fiecare modificare și valorile
 * necunoscute (cele care nu au cod și rămân text liber), fără să scrie nimic.
 * Cu --apply scrie modificările. Idempotent: a doua rulare nu mai schimbă nimic.
 *
 * Rulare:
 *   npm run db:normalize-taxonomy             # dry run
 *   npm run db:normalize-taxonomy -- --apply  # scrie în DB
 */
import { PrismaClient } from "@prisma/client";

import {
  AVAILABILITY,
  EXPERT_CATEGORIES,
  GEOGRAPHIES,
  INVESTMENT_FREQUENCIES,
  INVESTOR_TYPES,
  RISK_APPETITES,
  SECTORS,
  STAGES,
  type Vocab,
  canonicalCountry,
  cleanLabel,
  cleanLabels,
} from "../src/lib/taxonomy";

// Conexiunea directă (fără -pooler), ca la seed.
const prisma = new PrismaClient({
  datasources: { db: { url: process.env.DIRECT_URL ?? process.env.DATABASE_URL } },
});
const APPLY = process.argv.includes("--apply");

/** Valorile fără cod, per câmp: „Sectors” → {„Investments”: 1}. */
const unknown = new Map<string, Map<string, number>>();

function noteUnknown(field: string, values: (string | null)[], v: Vocab) {
  for (const value of values) {
    if (!value || v.isCode(value)) continue;
    const m = unknown.get(field) ?? new Map<string, number>();
    m.set(value, (m.get(value) ?? 0) + 1);
    unknown.set(field, m);
  }
}

function one(v: Vocab, field: string, value: string | null): string | null {
  const n = v.normalize(value);
  noteUnknown(field, [n], v);
  return n;
}

function list(v: Vocab, field: string, values: string[]): string[] {
  const n = v.normalizeList(values);
  noteUnknown(field, n, v);
  return n;
}

/** Competențe + sectoare amestecate: sectoarele devin eticheta lor. */
function expertiseLabels(values: string[]): string[] {
  return cleanLabels(values.map((x) => (SECTORS.code(x) ? SECTORS.label(x) : x)));
}

function country(value: string | null): string | null {
  return canonicalCountry(value);
}

type Change = { field: string; from: unknown; to: unknown };

function diff(before: Record<string, unknown>, after: Record<string, unknown>): Change[] {
  return Object.keys(after)
    .filter((k) => JSON.stringify(before[k] ?? null) !== JSON.stringify(after[k] ?? null))
    .map((k) => ({ field: k, from: before[k], to: after[k] }));
}

const fmt = (v: unknown) => JSON.stringify(v ?? null);
let changedRecords = 0;
let changedFields = 0;

async function apply(
  label: string,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
  write: (data: Record<string, unknown>) => Promise<unknown>,
) {
  const changes = diff(before, after);
  if (changes.length === 0) return;
  changedRecords++;
  changedFields += changes.length;
  console.log(`\n• ${label}`);
  for (const c of changes) console.log(`    ${c.field}: ${fmt(c.from)} → ${fmt(c.to)}`);
  if (APPLY) {
    await write(Object.fromEntries(changes.map((c) => [c.field, c.to])));
  }
}

async function investors() {
  const rows = await prisma.investorProfile.findMany({ orderBy: { createdAt: "asc" } });
  for (const r of rows) {
    const code = INVESTOR_TYPES.code(r.investorType);
    // Text liber necunoscut → „other” + textul în investorTypeOther.
    const typeCode = code ?? (r.investorType || r.investorTypeOther ? "other" : null);
    const typeOther =
      typeCode === "other" ? cleanLabel(r.investorTypeOther) ?? cleanLabel(code ? null : r.investorType) : null;
    if (typeCode === "other" && typeOther) {
      noteUnknown("Investor type (other)", [typeOther], INVESTOR_TYPES);
    }

    await apply(
      `Investor ${[r.firstName, r.lastName].filter(Boolean).join(" ") || r.id}`,
      r,
      {
        country: country(r.country),
        investorType: typeCode,
        investorTypeOther: typeOther,
        sectors: list(SECTORS, "Sectors", r.sectors),
        stages: list(STAGES, "Stages", r.stages),
        geographies: list(GEOGRAPHIES, "Geographies", r.geographies),
        riskAppetite: one(RISK_APPETITES, "Risk appetite", r.riskAppetite),
        investmentFrequency: one(INVESTMENT_FREQUENCIES, "Investment frequency", r.investmentFrequency),
        involvementTypes: cleanLabels(r.involvementTypes),
        preferredStartupValues: cleanLabels(r.preferredStartupValues),
      },
      (data) => prisma.investorProfile.update({ where: { id: r.id }, data }),
    );
  }
}

async function experts() {
  const rows = await prisma.expertProfile.findMany({ orderBy: { createdAt: "asc" } });
  for (const r of rows) {
    await apply(
      `Expert ${[r.firstName, r.lastName].filter(Boolean).join(" ") || r.id}`,
      r,
      {
        country: country(r.country),
        primaryCategory: one(EXPERT_CATEGORIES, "Expert category", r.primaryCategory),
        availability: one(AVAILABILITY, "Availability", r.availability),
        industries: list(SECTORS, "Sectors", r.industries),
        preferredStartupStages: list(STAGES, "Stages", r.preferredStartupStages),
        skills: cleanLabels(r.skills),
        areasOfExpertise: expertiseLabels(r.areasOfExpertise),
        collaborationTypes: cleanLabels(r.collaborationTypes),
        collaborationInterests: cleanLabels(r.collaborationInterests),
      },
      (data) => prisma.expertProfile.update({ where: { id: r.id }, data }),
    );
  }
}

async function startups() {
  const rows = await prisma.startupProfile.findMany({ orderBy: { createdAt: "asc" } });
  for (const r of rows) {
    await apply(
      `Startup ${r.companyName ?? r.id}`,
      r,
      {
        country: country(r.country),
        industries: list(SECTORS, "Sectors", r.industries),
        fundingStage: one(STAGES, "Funding stage", r.fundingStage),
        companyStage: cleanLabel(r.companyStage),
        businessModels: cleanLabels(r.businessModels),
        useOfFunds: cleanLabels(r.useOfFunds),
        expertNeeds: cleanLabels(r.expertNeeds),
        hiringNeeds: cleanLabels(r.hiringNeeds),
        startupValues: cleanLabels(r.startupValues),
      },
      (data) => prisma.startupProfile.update({ where: { id: r.id }, data }),
    );
  }
}

async function main() {
  console.log(APPLY ? "MOD: APPLY — modificările se scriu în DB." : "MOD: DRY RUN — nu se scrie nimic.");

  await investors();
  await experts();
  await startups();

  console.log(`\n${changedRecords} profiluri, ${changedFields} câmpuri ${APPLY ? "actualizate" : "de actualizat"}.`);

  if (unknown.size > 0) {
    console.log("\nValori fără cod în taxonomie (rămân text liber, curățat):");
    for (const [field, m] of unknown) {
      const items = [...m].map(([v, n]) => (n > 1 ? `${v} ×${n}` : v)).join(", ");
      console.log(`  ${field}: ${items}`);
    }
  }
  if (!APPLY && changedRecords > 0) console.log("\nRulează cu --apply ca să scrii modificările.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
