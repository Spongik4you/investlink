import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { getCurrentInvestorProfile } from "@/lib/dashboard/get-current-investor";
import {
  GEOGRAPHIES,
  INVESTMENT_FREQUENCIES,
  INVESTOR_TYPES,
  RISK_APPETITES,
  SECTORS,
  STAGES,
  cleanLabel,
} from "@/lib/taxonomy";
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

const MAX_USD = 2_000_000_000;

const schema = z
  .object({
    firstName: personName,
    lastName: personName,
    phone,
    professionalTitle: text(120),
    bio: text(2000),
    country,
    city: text(80),
    linkedinUrl: url,
    previousInvestments: choiceText(),
    successfulExits: choiceText(),
    investorType: z.string().trim().max(120),
    sectors: vocabList(SECTORS),
    stages: vocabList(STAGES),
    geographies: vocabList(GEOGRAPHIES),
    ticketMinUsd: int(MAX_USD),
    ticketMaxUsd: int(MAX_USD),
    riskAppetite: vocabOne(RISK_APPETITES),
    investmentFrequency: vocabOne(INVESTMENT_FREQUENCIES),
    preferredStartupValues: tags,
    boardPreference: choiceText(),
    coInvestingPreference: choiceText(),
    involvementTypes: tags,
  })
  .refine((d) => d.ticketMinUsd == null || d.ticketMaxUsd == null || d.ticketMinUsd <= d.ticketMaxUsd, {
    message: "the minimum ticket can't be larger than the maximum",
    path: ["ticketMinUsd"],
  });

/**
 * Investitorul își editează profilul: tot ce a completat la onboarding.
 * Profilul și userul se iau din sesiune, niciodată din body.
 */
export async function PATCH(req: Request) {
  const investor = await getCurrentInvestorProfile();
  if (!investor) {
    return NextResponse.json({ error: "Only investor accounts can edit these settings." }, { status: 403 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return validationError(parsed.error);

  const { phone: phoneValue, investorType: typeInput, ...profile } = parsed.data;
  // Un cod cunoscut sau „other” + textul scris de investitor.
  const code = INVESTOR_TYPES.code(typeInput);
  const investorType = code && code !== "other" ? code : typeInput ? "other" : null;
  const investorTypeOther = investorType === "other" ? cleanLabel(typeInput) : null;

  try {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.investorProfile.update({
        where: { id: investor.investorProfileId },
        data: { ...profile, investorType, investorTypeOther },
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
