import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getChatUserId } from "@/lib/messaging/server";
import { createTokenRequest, realtimeEnabled } from "@/lib/realtime/server";

/**
 * Token Ably pentru clientul autentificat (folosit ca `authUrl` de SDK, care
 * îl reînnoiește singur). Drepturile se calculează din DB la fiecare cerere:
 * cine a ieșit dintr-un canal nu-l mai primește la următoarea reînnoire.
 * 404 = timpul real nu e configurat → clientul rămâne pe polling.
 */
export async function GET() {
  if (!realtimeEnabled()) {
    return NextResponse.json({ enabled: false }, { status: 404 });
  }
  const userId = await getChatUserId();
  if (!userId) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });

  const parts = await prisma.conversationParticipant.findMany({
    where: { userId, leftAt: null },
    select: { conversationId: true },
  });
  const token = await createTokenRequest(
    userId,
    parts.map((p) => p.conversationId),
  );
  return NextResponse.json(token, { headers: { "Cache-Control": "no-store" } });
}
