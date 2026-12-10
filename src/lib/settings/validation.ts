/**
 * Validarea comună pentru API-urile de setări (startup, expert, investitor).
 * Totul se normalizează aici, pe server: clientul nu e de încredere.
 */
import { NextResponse } from "next/server";
import { z } from "zod";

import { type Vocab, canonicalCountry, cleanLabel, cleanLabels } from "@/lib/taxonomy";

/** Text liber; "" devine null („șters”, nu „string gol”). */
export const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v));

/** O alegere dintr-o listă descriptivă (sau textul de la „Other”), curățată. */
export const choiceText = (max = 120) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => cleanLabel(v));

export const url = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), {
    message: "the link must start with http:// or https://",
  })
  .transform((v) => (v === "" ? null : v));

export const int = (max: number) => z.number().int().min(0).max(max).nullable();

export const num = (max: number) => z.number().min(0).max(max).nullable();

const rawTags = z.array(z.string().trim().min(1).max(120)).max(40);

/** Etichete libere: fără emoji, cu majusculă, fără duplicate. */
export const tags = rawTags.transform((arr) => cleanLabels(arr));

/** Valori din taxonomie: salvate ca și coduri. */
export const vocabList = (v: Vocab) => rawTags.transform((arr) => v.normalizeList(arr));
export const vocabOne = (v: Vocab) =>
  z
    .string()
    .trim()
    .max(120)
    .transform((s) => v.normalize(s));

export const country = text(80).transform((v) => canonicalCountry(v));

export const phone = z
  .string()
  .trim()
  .max(30)
  .refine((v) => v === "" || /^\+?[0-9 ()-]{6,30}$/.test(v), { message: "invalid phone number" })
  .transform((v) => (v === "" ? null : v));

export const personName = z.string().trim().min(1).max(60);

/** Răspunsul 400 cu primul câmp invalid, lizibil. */
export function validationError(error: z.ZodError) {
  const first = error.issues[0];
  const field = first?.path.slice(1).join(".") || first?.path.join(".") || "data";
  return NextResponse.json(
    { error: first ? `${field}: ${first.message}` : "Invalid data.", issues: error.flatten() },
    { status: 400 },
  );
}
