import { after, NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { canMessageDirect } from "@/lib/messaging/access";
import { getOrCreateDirect } from "@/lib/messaging/membership";
import { getChatUserId } from "@/lib/messaging/server";
import { publishToUsers } from "@/lib/realtime/server";

const schema = z.object({ otherUserId: z.string().min(1).max(64) });

/**
 * Deschide (sau găsește) conversația privată cu alt utilizator.
 * Permisă doar după regulile din canMessageDirect — de ex. expert ↔ investor nu.
 */
export async function POST(req: Request) {
  const userId = await getChatUserId();
  if (!userId) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Date invalide." }, { status: 400 });

  const { otherUserId } = parsed.data;

  // Dacă conversația există deja, o putem redeschide pentru citire chiar dacă
  // relația s-a încheiat (devine doar citire). Una nouă cere permisiunea.
  const existing = await prisma.conversation.findFirst({
    where: {
      type: "DIRECT",
      participants: { some: { userId } },
      AND: [{ participants: { some: { userId: otherUserId } } }],
    },
    select: { id: true },
  });
  if (existing) return NextResponse.json({ ok: true, id: existing.id });

  if (!(await canMessageDirect(prisma, userId, otherUserId))) {
    return NextResponse.json(
      { error: "Nu poți începe o conversație privată cu acest utilizator." },
      { status: 403 },
    );
  }

  const conversation = await prisma.$transaction((tx) => getOrCreateDirect(tx, userId, otherUserId));
  // Conversație nouă pentru amândoi: token nou (canal nou) și listă reîncărcată.
  after(() => publishToUsers([userId, otherUserId], "inbox", { membership: true }).then(() => undefined));
  return NextResponse.json({ ok: true, id: conversation.id }, { status: 201 });
}
