import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getChatUserId } from "@/lib/messaging/server";

/** Marchează conversația ca citită (lastReadAt = acum). */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getChatUserId();
  if (!userId) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });

  const res = await prisma.conversationParticipant.updateMany({
    where: { conversationId: id, userId },
    data: { lastReadAt: new Date() },
  });
  if (res.count === 0) {
    return NextResponse.json({ error: "Conversația nu a fost găsită." }, { status: 404 });
  }

  // Notificarea „mesaj nou" pentru conversația asta nu mai e relevantă.
  await prisma.notification.updateMany({
    where: { userId, type: "MESSAGE_RECEIVED", readAt: null, linkPath: { endsWith: `?c=${id}` } },
    data: { readAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
