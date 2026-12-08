import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { getCurrentStartupProfile } from "@/lib/dashboard/get-current-startup";
import { SECTORS, STAGES, canonicalCountry, cleanLabels } from "@/lib/taxonomy";

// ── helpers de validare ──────────────────────────────────────────────
// Câmpurile text goale ("") devin null în DB — „șters", nu „string gol".
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v));

const url = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), {
    message: "URL-ul trebuie să înceapă cu http:// sau https://",
  })
  .transform((v) => (v === "" ? null : v));

const int = (max: number) => z.number().int().min(0).max(max).nullable();

const rawTags = z.array(z.string().trim().min(1).max(80)).max(30);
// Etichete libere: fără emoji, cu Majusculă, fără duplicate.
const tags = rawTags.transform((arr) => cleanLabels(arr));

const schema = z
  .object({
    account: z.object({
      name: z.string().trim().min(2).max(120),
      phone: z
        .string()
        .trim()
        .max(30)
        .refine((v) => v === "" || /^\+?[0-9 ()-]{6,30}$/.test(v), {
          message: "Număr de telefon invalid.",
        })
        .transform((v) => (v === "" ? null : v)),
    }),
    profile: z.object({
      companyName: z.string().trim().min(2).max(120),
      legalEntityType: text(60),
      country: text(80).transform((v) => canonicalCountry(v)),
      city: text(80),
      website: url,
      linkedinUrl: url,
      oneLiner: text(160),
      shortPitch: text(1000),
      problem: text(2000),
      solution: text(2000),
      // Sectoarele se salvează ca și coduri din taxonomie (ex. „fintech”).
      industries: rawTags.transform((arr) => SECTORS.normalizeList(arr)),
      businessModels: tags,
      fundingStage: text(40).transform((v) => STAGES.normalize(v)),
      foundedYear: z
        .number()
        .int()
        .min(1900)
        .max(new Date().getFullYear() + 1)
        .nullable(),
      fundraisingGoalUsd: int(2_000_000_000),
      minCheckUsd: int(2_000_000_000),
      maxCheckUsd: int(2_000_000_000),
      useOfFunds: tags,
      founderCount: int(100),
      teamSize: int(1_000_000),
      tractionSummary: text(2000),
      monthlyRevenueUsd: int(2_000_000_000),
      usersCount: int(2_000_000_000),
      expertNeeds: tags,
      hiringNeeds: tags,
      deckUrl: url,
      pitchVideoUrl: url,
    }),
  })
  .refine(
    (d) =>
      d.profile.minCheckUsd == null ||
      d.profile.maxCheckUsd == null ||
      d.profile.minCheckUsd <= d.profile.maxCheckUsd,
    { message: "Tichetul minim nu poate depăși tichetul maxim.", path: ["profile", "minCheckUsd"] },
  );

/**
 * Startup-ul își actualizează contul și profilul public.
 *
 * Securitate: profilul și userul se derivă DIN SESIUNE (getCurrentStartupProfile),
 * niciodată din body. Email-ul nu se poate schimba de aici (e identitatea de
 * login; schimbarea lui cere un flux separat cu verificare).
 */
export async function PATCH(req: Request) {
  const startup = await getCurrentStartupProfile();
  if (!startup) {
    return NextResponse.json(
      { error: "Doar conturile de startup își pot edita setările aici." },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body invalid." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: first
          ? `${first.path.slice(1).join(".") || "date"}: ${first.message}`
          : "Date invalide.",
        issues: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const { account, profile } = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.startupProfile.update({
        where: { id: startup.startupProfileId },
        data: profile,
        select: { userId: true },
      });
      await tx.user.update({
        where: { id: updated.userId },
        data: { name: account.name, phone: account.phone },
      });
    });
  } catch (e) {
    // Telefonul e @unique pe User.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return NextResponse.json(
        { error: "Acest număr de telefon este deja folosit de alt cont." },
        { status: 409 },
      );
    }
    throw e;
  }

  return NextResponse.json({ ok: true });
}
