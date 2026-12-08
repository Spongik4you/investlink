import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { ATTACHMENT_TYPES, MAX_ATTACHMENT_BYTES } from "@/lib/messaging/constants";
import { getChatUserId, getParticipation, writeAccess } from "@/lib/messaging/server";
import { presignUpload, storageMode } from "@/lib/storage";

const schema = z.object({
  fileName: z.string().trim().min(1).max(200),
  contentType: z.string(),
  size: z.number().int().positive(),
});

/** Cel mult atâtea încărcări începute pe oră per utilizator (anti-abuz). */
const UPLOADS_PER_HOUR = 60;

/**
 * Pasul 1 al unui atașament: rezervă fișierul și întoarce URL-ul semnat la
 * care browserul îl încarcă direct. Se leagă de mesaj abia la trimitere.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getChatUserId();
  if (!userId) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });

  if (storageMode() === "disabled") {
    return NextResponse.json({ error: "File attachments are not available." }, { status: 503 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Date invalide." }, { status: 400 });
  const { fileName, contentType, size } = parsed.data;

  if (!ATTACHMENT_TYPES[contentType]) {
    return NextResponse.json({ error: "This file type is not allowed." }, { status: 400 });
  }
  if (size > MAX_ATTACHMENT_BYTES) {
    return NextResponse.json({ error: "Files can be at most 10 MB." }, { status: 400 });
  }

  const part = await getParticipation(id, userId);
  if (!part) return NextResponse.json({ error: "Conversația nu a fost găsită." }, { status: 404 });
  const access = await writeAccess(part, userId);
  if (!access.ok) return NextResponse.json({ error: access.reason }, { status: 403 });

  const recent = await prisma.messageAttachment.count({
    where: { uploaderId: userId, createdAt: { gt: new Date(Date.now() - 3_600_000) } },
  });
  if (recent >= UPLOADS_PER_HOUR) {
    return NextResponse.json({ error: "Too many uploads. Try again later." }, { status: 429 });
  }

  // Cheia nu conține numele fișierului: numele stă în DB și se pune la descărcare.
  const storageKey = `conv/${id}/${randomUUID()}`;
  const attachment = await prisma.messageAttachment.create({
    data: { conversationId: id, uploaderId: userId, storageKey, fileName, contentType, size },
    select: { id: true },
  });

  const uploadUrl = await presignUpload(storageKey, contentType, size);
  return NextResponse.json({ id: attachment.id, uploadUrl }, { status: 201 });
}
