import { NextResponse } from "next/server";

import { getChatUserId, unreadByConversation } from "@/lib/messaging/server";

/** Totalul de mesaje necitite — pentru badge-ul din meniu. */
export async function GET() {
  const userId = await getChatUserId();
  if (!userId) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });

  const byConversation = await unreadByConversation(userId);
  let total = 0;
  for (const n of byConversation.values()) total += n;
  return NextResponse.json({ total });
}
