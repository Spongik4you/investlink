import { NextResponse } from "next/server";

import { getChatUserId, listConversations } from "@/lib/messaging/server";

/** Lista conversațiilor mele (canale + private), cu ultimul mesaj și necitite. */
export async function GET() {
  const userId = await getChatUserId();
  if (!userId) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });

  const conversations = await listConversations(userId);
  return NextResponse.json({ conversations });
}
