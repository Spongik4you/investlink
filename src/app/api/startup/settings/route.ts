import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { getCurrentStartupProfile } from "@/lib/dashboard/get-current-startup";
import { ENGAGEMENT_MODELS } from "@/lib/profile-options";
import { SECTORS, STAGES, cleanLabel } from "@/lib/taxonomy";
import {
  choiceText,
  country,
  int,
  num,
  phone,
  tags,
  text,
  url,
  validationError,
  vocabList,
  vocabOne,
} from "@/lib/settings/validation";

const MAX_USD = 2_000_000_000;

const schema = z
  .object({
    name: z.string().trim().min(2).max(120),
    phone,
    companyName: z.string().trim().min(2).max(120),
    legalEntityType: choiceText(60),
    country,
    city: text(80),
    foundedYear: z
      .number()
      .int()
      .min(1900)
      .max(new Date().getFullYear() + 1)
      .nullable(),
    website: url,
    linkedinUrl: url,
    oneLiner: text(160),
    shortPitch: text(1000),
    keyMetric: text(200),
    problem: text(2000),
    solution: text(2000),
    // Sectoarele și etapa: coduri din taxonomie (ex. „fintech”, „seed”).
    industries: vocabList(SECTORS),
    businessModels: tags,
    companyStage: choiceText(60),
    fundingStage: vocabOne(STAGES),
    fundraisingGoalUsd: int(MAX_USD),
    equityOfferedPct: num(100),
    preMoneyValuationUsd: int(MAX_USD),
    minCheckUsd: int(MAX_USD),
    maxCheckUsd: int(MAX_USD),
    revenueRange: choiceText(),
    monthlyRevenueUsd: int(MAX_USD),
    useOfFunds: tags,
    founderCount: int(100),
    teamSize: int(1_000_000),
    founderBackgrounds: tags,
    tractionHighlights: tags,
    tractionSummary: text(2000),
    previousFunding: choiceText(),
    usersCount: int(MAX_USD),
    monthlyGrowthRate: num(10_000),
    expertNeeds: tags,
    // Cheia modelului („hourly”) sau textul scris la „Other”.
    expertEngagementModel: z
      .string()
      .trim()
      .max(120)
      .transform((v) => (ENGAGEMENT_MODELS.some((m) => m.key === v) ? v : cleanLabel(v))),
    expertBudget: choiceText(),
    hiringNeeds: tags,
    startupValues: tags,
    deckUrl: url,
    pitchVideoUrl: url,
  })
  .refine((d) => d.minCheckUsd == null || d.maxCheckUsd == null || d.minCheckUsd <= d.maxCheckUsd, {
    message: "the minimum check can't be larger than the maximum",
    path: ["minCheckUsd"],
  });

/**
 * Startup-ul își actualizează contul și profilul: tot ce a completat la onboarding.
 *
 * Securitate: profilul și userul se derivă DIN SESIUNE (getCurrentStartupProfile),
 * niciodată din body. Email-ul nu se poate schimba de aici (e identitatea de
 * login; schimbarea lui cere un flux separat cu verificare).
 */
export async function PATCH(req: Request) {
  const startup = await getCurrentStartupProfile();
  if (!startup) {
    return NextResponse.json({ error: "Only startup accounts can edit these settings." }, { status: 403 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return validationError(parsed.error);

  const { name, phone: phoneValue, ...profile } = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.startupProfile.update({
        where: { id: startup.startupProfileId },
        data: profile,
        select: { userId: true },
      });
      await tx.user.update({
        where: { id: updated.userId },
        data: { name, phone: phoneValue },
      });
    });
  } catch (e) {
    // Telefonul e @unique pe User.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return NextResponse.json({ error: "This phone number is already used by another account." }, { status: 409 });
    }
    throw e;
  }

  return NextResponse.json({ ok: true });
}
