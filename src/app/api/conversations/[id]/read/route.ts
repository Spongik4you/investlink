import { after, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getChatUserId } from "@/lib/messaging/server";
import { publishToConversation, publishToUsers } from "@/lib/realtime/server";

/** Marchează conversația ca citită (lastReadAt = acum). */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getChatUserId();
  if (!userId) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });

  const now = new Date();
  const res = await prisma.conversationParticipant.updateMany({
    where: { conversationId: id, userId },
    data: { lastReadAt: now },
  });
  if (res.count === 0) {
    return NextResponse.json({ error: "Conversația nu a fost găsită." }, { status: 404 });
  }

  // Notificările de mesaj/mențiune pentru conversația asta nu mai sunt relevante.
  await prisma.notification.updateMany({
    where: {
      userId,
      type: { in: ["MESSAGE_RECEIVED", "MESSAGE_MENTION"] },
      readAt: null,
      linkPath: { endsWith: `?c=${id}` },
    },
    data: { readAt: now },
  });

  after(async () => {
    await Promise.all([
      // „Seen" la celălalt, instant.
      publishToConversation(id, "read", { userId, at: now.toISOString() }),
      // Badge-ul și clopoțelul din celelalte tab-uri ale mele.
      publishToUsers([userId], "inbox", { conversationId: id, notifications: true }),
    ]);
  });

  return NextResponse.json({ ok: true });
}
