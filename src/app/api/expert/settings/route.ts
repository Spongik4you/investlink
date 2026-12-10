import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { getCurrentExpertProfile } from "@/lib/dashboard/get-current-expert";
import { AVAILABILITY, EXPERT_CATEGORIES, SECTORS, STAGES } from "@/lib/taxonomy";
import { firstNumber } from "@/lib/profile-options";
import {
  choiceText,
  country,
  int,
  personName,
  phone,
  tags,
  text,
  url,
  validationError,
  vocabList,
  vocabOne,
} from "@/lib/settings/validation";

const schema = z.object({
  firstName: personName,
  lastName: personName,
  phone,
  title: text(120),
  headline: text(160),
  bio: text(2000),
  country,
  city: text(80),
  linkedinUrl: url,
  website: url,
  portfolioUrl: url,
  yearsExperience: int(70),
  education: choiceText(),
  notableBrands: text(300),
  primaryCategory: vocabOne(EXPERT_CATEGORIES),
  skills: tags,
  industries: vocabList(SECTORS),
  rateRange: choiceText(),
  hourlyRateUsd: int(100_000),
  minProjectBudgetUsd: int(100_000_000),
  availability: vocabOne(AVAILABILITY),
  equityPreference: choiceText(),
  preferredStartupStages: vocabList(STAGES),
  collaborationTypes: tags,
  collaborationInterests: tags,
  ndaPreference: choiceText(),
  noticePeriod: choiceText(),
  pastClients: text(2000),
  certifications: tags,
});

/**
 * Expertul își editează profilul: tot ce a completat la onboarding.
 * Profilul și userul se iau din sesiune, niciodată din body.
 */
export async function PATCH(req: Request) {
  const expert = await getCurrentExpertProfile();
  if (!expert) {
    return NextResponse.json({ error: "Only expert accounts can edit these settings." }, { status: 403 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return validationError(parsed.error);

  const { phone: phoneValue, ...profile } = parsed.data;
  // Fără tarif exact: limita de jos a intervalului, ca filtrul „< $X/h” să funcționeze.
  const fromRange = firstNumber(profile.rateRange);
  const hourlyRateUsd = profile.hourlyRateUsd ?? (fromRange == null ? null : Math.round(fromRange));

  try {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.expertProfile.update({
        where: { id: expert.expertProfileId },
        data: { ...profile, hourlyRateUsd },
        select: { userId: true },
      });
      await tx.user.update({
        where: { id: updated.userId },
        data: { name: `${profile.firstName} ${profile.lastName}`, phone: phoneValue },
      });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return NextResponse.json({ error: "This phone number is already used by another account." }, { status: 409 });
    }
    throw e;
  }

  return NextResponse.json({ ok: true });
}
