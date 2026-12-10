import type { UserType, Prisma } from "@prisma/client";

import {
  AVAILABILITY,
  EXPERT_CATEGORIES,
  GEOGRAPHIES,
  INVESTMENT_FREQUENCIES,
  INVESTOR_TYPES,
  RISK_APPETITES,
  SECTORS,
  STAGES,
  canonicalCountry,
  cleanLabel,
  cleanLabels,
} from "./taxonomy";
import { ENGAGEMENT_MODELS, TICKET_SIZE_OPTIONS, firstNumber } from "./profile-options";

export type OnboardingStepPayload = Record<
  string,
  Record<string, unknown> | undefined
>;

function toJsonValue(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

function toJsonObject(value: Record<string, unknown>): Prisma.InputJsonObject {
  return value as Prisma.InputJsonObject;
}

export type CompleteOnboardingBody = {
  role: UserType;
  investorType?: string;
  payload: {
    steps: OnboardingStepPayload;
  };
};

function step(steps: OnboardingStepPayload, n: number): Record<string, unknown> {
  const raw = steps[String(n)];
  return raw && typeof raw === "object" ? raw : {};
}

function parseYearsExperience(label: unknown): number | null {
  const s = String(label ?? "");
  const m = s.match(/(\d+)/);
  return m ? parseInt(m[1], 10) : null;
}

function parseUsdRange(value: unknown): { min: number | null; max: number | null } {
  const s = String(value ?? "").toLowerCase().trim();
  if (!s) return { min: null, max: null };

  const nums = [...s.matchAll(/(\d+(?:[.,]\d+)?)\s*(k|m)?/g)].map((m) => {
    let n = parseFloat(m[1].replace(",", "."));
    const unit = m[2];
    if (unit === "k") n *= 1_000;
    if (unit === "m") n *= 1_000_000;
    return Math.round(n);
  });

  if (nums.length >= 2) return { min: nums[0], max: nums[1] };
  if (nums.length === 1) return { min: nums[0], max: nums[0] };

  return { min: null, max: null };
}

function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.map((x) => String(x).trim()).filter(Boolean)
    : [];
}

function cleanString(value: unknown): string | null {
  const s = String(value ?? "").trim();
  return s || null;
}

/** Cheia aleasă sau, pentru „other”, textul scris de utilizator. */
function pickOther(key: unknown, otherText: unknown): unknown {
  return String(key ?? "").trim().toLowerCase() === "other" ? otherText : key ?? otherText;
}

/** Alegere unică cu „Other”: textul liber când e bifat „Other”, altfel opțiunea. */
function choice(value: unknown, otherText: unknown, isOther: unknown): string | null {
  return cleanString(isOther === true ? otherText : value) ?? cleanString(otherText);
}

/** Primul număr întreg („4–10” → 4, „1 (Solo founder)” → 1). */
function leadingInt(value: unknown): number | null {
  const n = firstNumber(value);
  return n == null ? null : Math.round(n);
}

function cleanInt(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : null;
}

function cleanFloat(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function buildUserUpdateFromPayload(
  role: UserType,
  steps: OnboardingStepPayload
): { name?: string } {
  const s1 = step(steps, 1);

  if (role === "STARTUP") {
    const name = String(s1.companyName ?? "").trim();
    return name ? { name } : {};
  }

  const first = String(s1.firstName ?? "").trim();
  const last = String(s1.lastName ?? "").trim();
  const display = [first, last].filter(Boolean).join(" ").trim();
  return display ? { name: display } : {};
}

export function buildInvestorProfileData(
  investorType: string | undefined,
  steps: OnboardingStepPayload
): Prisma.InvestorProfileUncheckedUpdateInput {
  const s1 = step(steps, 1);
  const s2 = step(steps, 2);
  const s3 = step(steps, 3);
  const s4 = step(steps, 4);
  const s5 = step(steps, 5);
  const s6 = step(steps, 6);

  // Tipul e un cod din taxonomie. Un text liber necunoscut devine „other”
  // + investorTypeOther, ca filtrul să rămână curat.
  const typeRaw = [investorType, s2.investorType].map((x) => String(x ?? "").trim()).find(Boolean);
  const typeOther = cleanLabel(s2.otherInvestorType);
  const typeCode = INVESTOR_TYPES.code(typeRaw) ?? (typeRaw || typeOther ? "other" : null);
  const typeOtherResolved = typeCode === "other" ? typeOther ?? cleanLabel(typeRaw) : null;

  const budgetParsed = parseUsdRange(s4.budgetRange ?? s4.budget ?? s4.totalBudget);
  // Tichetul vine ca cheie („25k-250k”) sau ca text liber la „Other”.
  const ticketOption = TICKET_SIZE_OPTIONS.find((o) => o.key === s4.ticketSize);
  const ticketParsed = ticketOption
    ? { min: ticketOption.min, max: ticketOption.max }
    : parseUsdRange(s4.otherTicket ?? s4.ticketSize);

  const involvementTypes = [
    ...toStringArray(s5.involvementTypes),
    ...toStringArray(s5.involvementStyle),
    ...toStringArray(s5.collaborationStyle),
  ];

  return {
    firstName: cleanString(s1.firstName),
    lastName: cleanString(s1.lastName),
    country: canonicalCountry(s1.country),
    city: cleanString(s1.city),
    professionalTitle: cleanString(s1.professionalTitle),
    linkedinUrl: cleanString(s1.linkedIn),
    bio: cleanString(s1.bio),

    investorType: typeCode,
    investorTypeOther: typeOtherResolved,

    sectors: SECTORS.normalizeList([
      ...toStringArray(s3.sectors),
      ...toStringArray(s3.otherSector ? [s3.otherSector] : []),
    ]),
    stages: STAGES.normalizeList([
      ...toStringArray(s3.stages),
      ...toStringArray(s3.otherStage ? [s3.otherStage] : []),
    ]),
    geographies: GEOGRAPHIES.normalizeList([
      ...toStringArray(s3.geographies),
      ...toStringArray(s3.otherGeo ? [s3.otherGeo] : []),
    ]),

    budgetMinUsd: budgetParsed.min,
    budgetMaxUsd: budgetParsed.max,
    ticketMinUsd: ticketParsed.min,
    ticketMaxUsd: ticketParsed.max,
    riskAppetite: RISK_APPETITES.normalize(s4.riskTolerance),
    investmentFrequency: INVESTMENT_FREQUENCIES.normalize(
      pickOther(s4.investmentFrequency, s4.otherFrequency),
    ),

    preferredStartupValues: cleanLabels([
      ...toStringArray(s5.startupValues),
      ...toStringArray(s5.otherValue ? [s5.otherValue] : []),
    ]),
    involvementTypes: cleanLabels(involvementTypes),
    boardPreference: cleanString(s5.otherBoard) ?? cleanString(s5.boardPreference),
    coInvestingPreference: cleanString(s5.otherCoInvesting) ?? cleanString(s5.coInvesting),
    hearAboutSource: cleanString(s5.hearAbout),

    previousInvestments: cleanString(s1.prevInvestmentsOther) ?? cleanString(s1.prevInvestments),
    successfulExits: cleanString(s1.successfulExitsOther) ?? cleanString(s1.successfulExits),

    strategicNotes: toJsonValue({
      step1: toJsonObject(s1),
      step4: toJsonObject(s4),
      step5: toJsonObject(s5),
      step6: toJsonObject(s6),
    }),
    extras: toJsonValue({
      raw: {
        step2: toJsonObject(s2),
        step3: toJsonObject(s3),
        step6: toJsonObject(s6),
      },
    }),
  };
}

export function buildStartupProfileData(
  steps: OnboardingStepPayload
): Prisma.StartupProfileUncheckedUpdateInput {
  const s1 = step(steps, 1);
  const s2 = step(steps, 2);
  const s3 = step(steps, 3);
  const s4 = step(steps, 4);
  const s5 = step(steps, 5);
  const s6 = step(steps, 6);

  const fundraisingParsed = parseUsdRange(
    s3.fundraisingGoal ?? s3.fundingGoal ?? s3.raiseAmount
  );
  // Pasul 3 are doar investiția minimă (minInvestment); formele vechi rămân acceptate.
  const minCheck = parseUsdRange(s3.minInvestment ?? s3.minCheck ?? s3.checkSize).min;
  const maxCheck = parseUsdRange(s3.maxCheck).max;

  return {
    companyName: cleanString(s1.companyName),
    legalEntityType: cleanString(s1.legalEntityType ?? s1.legalType),
    country: canonicalCountry(s1.country),
    city: cleanString(s1.city),
    website: cleanString(s1.website),
    linkedinUrl: cleanString(s1.linkedIn),

    oneLiner: cleanString(s1.oneLiner),
    shortPitch: cleanString(s1.shortPitch ?? s1.pitch ?? s1.description),
    keyMetric: cleanString(s1.keyMetric),
    problem: cleanString(s1.problem),
    solution: cleanString(s1.solution),

    industries: SECTORS.normalizeList([
      ...toStringArray(s2.industries),
      ...toStringArray(s2.industryOther ? [s2.industryOther] : []),
    ]),
    businessModels: cleanLabels([
      ...toStringArray(s2.businessModels),
      ...toStringArray(s2.businessModelOther ? [s2.businessModelOther] : []),
    ]),
    companyStage: cleanLabel(s2.companyStage ?? s2.stage),
    fundingStage: STAGES.normalize(pickOther(s2.fundingStage, s2.stageOther)),
    foundedYear: cleanInt(s1.foundedYear ?? s1.yearFounded),

    fundraisingGoalUsd: fundraisingParsed.max ?? fundraisingParsed.min,
    minCheckUsd: minCheck,
    maxCheckUsd: maxCheck,
    equityOfferedPct: firstNumber(s3.equityOffered),
    preMoneyValuationUsd: parseUsdRange(s3.preMoney).max,
    revenueRange: choice(s3.revenue, s3.revenueOther, s3.revenueIsOther),
    useOfFunds: cleanLabels([
      ...toStringArray(s3.fundUse ?? s3.useOfFunds),
      ...toStringArray(s3.fundUseOther ? [s3.fundUseOther] : []),
    ]),

    // Intervalele („4–10”) se salvează ca limita de jos.
    founderCount: leadingInt(s4.founderCount),
    teamSize: leadingInt(s4.teamSize),
    founderBackgrounds: cleanLabels([
      ...toStringArray(s4.founderBg),
      ...toStringArray(s4.founderBgOther ? [s4.founderBgOther] : []),
    ]),
    tractionHighlights: cleanLabels([
      ...toStringArray(s4.traction),
      ...toStringArray(s4.tractionOther ? [s4.tractionOther] : []),
    ]),
    previousFunding: choice(s4.prevFunding, s4.prevFundingOther, s4.prevFundingIsOther),
    tractionSummary: cleanString(s4.tractionSummary),
    monthlyRevenueUsd: cleanInt(s4.monthlyRevenueUsd),
    monthlyGrowthRate: cleanFloat(s4.monthlyGrowthRate),
    usersCount: cleanInt(s4.usersCount ?? s4.users),

    expertNeeds: cleanLabels([
      ...toStringArray(s5.categories),
      ...toStringArray(s5.categoriesOther ? [s5.categoriesOther] : []),
      ...toStringArray(s5.otherCategory ? [s5.otherCategory] : []),
    ]),
    // Cheia modelului („hourly”) sau textul scris la „Other”.
    expertEngagementModel: ENGAGEMENT_MODELS.some((m) => m.key === s5.engagement)
      ? String(s5.engagement)
      : cleanString(s5.engageOther),
    expertBudget: choice(s5.budget, s5.budgetOther, s5.budgetIsOther),
    hiringNeeds: cleanLabels([
      ...toStringArray(s5.hiringNeeds),
      ...toStringArray(s5.hiringOther ? [s5.hiringOther] : []),
    ]),
    startupValues: cleanLabels(toStringArray(s5.startupValues)),

    deckUrl: cleanString(s1.deckUrl),
    pitchVideoUrl: cleanString(s1.pitchVideoUrl),

    extras: toJsonValue({
      raw: {
        step6: toJsonObject(s6),
      },
    }),
  };
}

export function buildExpertProfileData(
  steps: OnboardingStepPayload
): Prisma.ExpertProfileUncheckedUpdateInput {
  const s1 = step(steps, 1);
  const s2 = step(steps, 2);
  const s3 = step(steps, 3);
  const s4 = step(steps, 4);
  const s5 = step(steps, 5);
  const s6 = step(steps, 6);

  return {
    firstName: cleanString(s1.firstName),
    lastName: cleanString(s1.lastName),
    title: cleanString(s1.title),
    headline: cleanString(s1.headline ?? s1.title),
    bio: cleanString(s1.bio),
    country: canonicalCountry(s1.country),
    city: cleanString(s1.city),
    linkedinUrl: cleanString(s1.linkedIn),
    website: cleanString(s1.website),
    education: choice(s1.education, s1.educationOther, s1.educationIsOther),
    notableBrands: cleanString(s1.brands),
    portfolioUrl: cleanString(s4.portfolioUrl),

    yearsExperience: parseYearsExperience(s1.yearsExp),
    primaryCategory: EXPERT_CATEGORIES.normalize(
      pickOther(s2.primaryCategory ?? s2.category, s2.categoryOther),
    ),
    skills: cleanLabels([
      ...toStringArray(s2.skills),
      ...toStringArray(s2.skillsOther ? [s2.skillsOther] : []),
    ]),
    industries: SECTORS.normalizeList([
      ...toStringArray(s2.industries),
      ...toStringArray(s2.industriesOther ? [s2.industriesOther] : []),
    ]),
    // Etichete (nu coduri): e o listă de afișare, competențe + sectoare.
    areasOfExpertise: cleanLabels([
      ...toStringArray(s2.skills),
      ...SECTORS.labels(SECTORS.normalizeList(toStringArray(s2.industries))),
    ]),

    // Tariful se alege ca interval („$50–$100/h”); hourlyRateUsd = limita de jos,
    // folosită de filtrul „< $X/h” din directorul de experți.
    rateRange: choice(s3.rate, s3.rateOther, s3.rateIsOther),
    hourlyRateUsd: cleanInt(s3.hourlyRate) ?? leadingInt(s3.rateIsOther === true ? s3.rateOther : s3.rate),
    equityPreference: choice(s3.equity, s3.equityOther, s3.equityIsOther),
    minProjectBudgetUsd: cleanInt(s3.minProjectBudgetUsd ?? s3.projectBudget),
    availability: AVAILABILITY.normalize(pickOther(s3.availability, s3.availOther)),
    noticePeriod: choice(s5.notice, s5.noticeOther, s5.noticeIsOther),
    ndaPreference: choice(s5.nda, s5.ndaOther, s5.ndaIsOther),

    collaborationTypes: cleanLabels([
      ...toStringArray(s5.collab),
      ...toStringArray(s5.collabOther ? [s5.collabOther] : []),
    ]),
    // Etapele se aleg la pasul 3 (ExpertStep3); s5.startupStages e forma veche.
    preferredStartupStages: STAGES.normalizeList([
      ...toStringArray(s3.stages ?? s5.startupStages),
      ...toStringArray(s3.stageOther ? [s3.stageOther] : s5.stageOther ? [s5.stageOther] : []),
    ]),
    collaborationInterests: cleanLabels([
      ...toStringArray(s5.projects),
      ...toStringArray(s5.projectsOther ? [s5.projectsOther] : []),
    ]),

    pastClients: cleanString(s4.pastClients),
    certifications: [
      ...toStringArray(s4.credentials),
      ...toStringArray(s4.credOther ? [s4.credOther] : []),
    ],

    extras: toJsonValue({
      raw: {
        step4: toJsonObject(s4),
        step6: toJsonObject(s6),
      },
    }),
  };
}