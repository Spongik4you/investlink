import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { isImageType } from "@/lib/messaging/constants";
import { getChatUserId } from "@/lib/messaging/server";
import { presignDownload } from "@/lib/storage";

/**
 * Descărcarea unui atașament: verifică dreptul de acces, apoi redirect spre
 * un URL semnat valabil 5 minute. Reguli:
 *  - încă neatașat unui mesaj → doar cel care l-a încărcat
 *  - mesaj șters → nimeni
 *  - membru care a ieșit → doar fișierele de până la ieșire
 * 404 în toate cazurile refuzate: nu confirmăm că fișierul există.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getChatUserId();
  if (!userId) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });

  const notFound = () => NextResponse.json({ error: "Fișierul nu a fost găsit." }, { status: 404 });

  const a = await prisma.messageAttachment.findUnique({
    where: { id },
    select: {
      storageKey: true,
      fileName: true,
      contentType: true,
      uploaderId: true,
      conversationId: true,
      message: { select: { createdAt: true, deletedAt: true } },
    },
  });
  if (!a) return notFound();

  if (!a.message) {
    if (a.uploaderId !== userId) return notFound();
  } else {
    if (a.message.deletedAt) return notFound();
    const part = await prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId: a.conversationId, userId } },
      select: { leftAt: true },
    });
    if (!part) return notFound();
    if (part.leftAt && a.message.createdAt > part.leftAt) return notFound();
  }

  const inline = new URL(req.url).searchParams.get("inline") === "1" && isImageType(a.contentType);
  const url = await presignDownload(a.storageKey, a.fileName, a.contentType, inline);
  return NextResponse.redirect(new URL(url, req.url), {
    status: 302,
    // Imaginile din fir nu se mai cer la fiecare randare; URL-ul semnat ține 5 min.
    headers: { "Cache-Control": "private, max-age=240" },
  });
}
