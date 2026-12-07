import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { MAX_MESSAGE_LENGTH } from "@/lib/messaging/constants";
import {
  getChatUserId,
  getConversationHeader,
  getParticipation,
  messageSelect,
  otherReadAt,
  toDtos,
  writeAccess,
} from "@/lib/messaging/server";
import { notifyMessageReceived } from "@/lib/notifications/notify";

const PAGE_SIZE = 50;
const RATE_LIMIT_PER_MINUTE = 30;

/** Condiție pentru „mesaje strict după/înainte de mesajul cursor" (createdAt, apoi id). */
async function cursorWhere(
  conversationId: string,
  cursorId: string,
  dir: "after" | "before",
): Promise<Prisma.MessageWhereInput | null> {
  const cursor = await prisma.message.findFirst({
    where: { id: cursorId, conversationId },
    select: { createdAt: true, id: true },
  });
  if (!cursor) return null;
  const op = dir === "after" ? "gt" : "lt";
  return {
    OR: [
      { createdAt: { [op]: cursor.createdAt } },
      { createdAt: cursor.createdAt, id: { [op]: cursor.id } },
    ],
  };
}

/**
 * Mesajele unei conversații.
 *  - fără cursor: ultimele 50 + antetul conversației (titlu, membri, doar-citire)
 *  - ?before=<id>: 50 mai vechi (paginare în sus)
 *  - ?after=<id>&since=<iso>: polling — mesajele noi + cele editate/șterse
 *    de la `since` (serverTime din răspunsul anterior)
 * Un membru care a ieșit vede doar mesajele de până la ieșire.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getChatUserId();
  if (!userId) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });

  const part = await getParticipation(id, userId);
  if (!part) return NextResponse.json({ error: "Conversația nu a fost găsită." }, { status: 404 });

  // Momentul serverului ÎNAINTE de citire: clientul îl trimite înapoi ca `since`,
  // deci o editare făcută în timpul acestei cereri e prinsă la următorul ciclu.
  const serverTime = new Date().toISOString();

  const url = new URL(req.url);
  const before = url.searchParams.get("before");
  const after = url.searchParams.get("after");
  const sinceRaw = url.searchParams.get("since");

  const visible: Prisma.MessageWhereInput = {
    conversationId: id,
    ...(part.leftAt ? { createdAt: { lte: part.leftAt } } : {}),
  };

  // `after` prezent dar gol = conversație goală la client: orice mesaj e nou.
  if (after !== null) {
    const cw = after ? await cursorWhere(id, after, "after") : {};
    if (!cw) return NextResponse.json({ error: "Cursor invalid." }, { status: 400 });

    const since = sinceRaw ? new Date(sinceRaw) : null;
    const validSince = since && !Number.isNaN(since.getTime()) ? since : null;

    const [rows, changedRows, readAt] = await Promise.all([
      prisma.message.findMany({
        where: { AND: [visible, cw] },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        take: 200,
        select: messageSelect,
      }),
      validSince
        ? prisma.message.findMany({
            where: {
              AND: [
                visible,
                { OR: [{ editedAt: { gt: validSince } }, { deletedAt: { gt: validSince } }] },
              ],
            },
            take: 200,
            select: messageSelect,
          })
        : Promise.resolve([]),
      otherReadAt(id, userId),
    ]);

    const [messages, changed] = await Promise.all([toDtos(rows), toDtos(changedRows)]);
    return NextResponse.json({ messages, changed, serverTime, otherReadAt: readAt });
  }

  let where: Prisma.MessageWhereInput = visible;
  if (before) {
    const cw = await cursorWhere(id, before, "before");
    if (!cw) return NextResponse.json({ error: "Cursor invalid." }, { status: 400 });
    where = { AND: [visible, cw] };
  }

  const rows = await prisma.message.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
    select: messageSelect,
  });
  const hasMore = rows.length > PAGE_SIZE;
  const page = rows.slice(0, PAGE_SIZE).reverse();

  const messages = await toDtos(page);
  if (before) return NextResponse.json({ messages, hasMore });

  const [header, readAt] = await Promise.all([
    getConversationHeader(part, userId),
    otherReadAt(id, userId),
  ]);
  return NextResponse.json({ messages, hasMore, header, meId: userId, serverTime, otherReadAt: readAt });
}

const sendSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Mesajul e gol.")
    .max(MAX_MESSAGE_LENGTH, `Mesajul e prea lung (max ${MAX_MESSAGE_LENGTH} de caractere).`),
});

/** Trimite un mesaj. Verifică apartenența și dreptul de scriere LA FIECARE mesaj. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getChatUserId();
  if (!userId) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });

  const parsed = sendSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Date invalide." },
      { status: 400 },
    );
  }

  const part = await getParticipation(id, userId);
  if (!part) return NextResponse.json({ error: "Conversația nu a fost găsită." }, { status: 404 });

  const access = await writeAccess(part, userId);
  if (!access.ok) return NextResponse.json({ error: access.reason }, { status: 403 });

  const recent = await prisma.message.count({
    where: { senderId: userId, createdAt: { gt: new Date(Date.now() - 60_000) } },
  });
  if (recent >= RATE_LIMIT_PER_MINUTE) {
    return NextResponse.json(
      { error: "Trimiți prea multe mesaje. Așteaptă un minut." },
      { status: 429 },
    );
  }

  const now = new Date();
  const created = await prisma.$transaction(async (tx) => {
    const msg = await tx.message.create({
      data: { conversationId: id, senderId: userId, body: parsed.data.body, createdAt: now },
      select: messageSelect,
    });
    await tx.conversation.update({ where: { id }, data: { lastMessageAt: now } });
    // Propriul mesaj nu e „necitit" pentru mine.
    await tx.conversationParticipant.update({
      where: { id: part.id },
      data: { lastReadAt: now },
    });
    await notifyMessageReceived(tx, id, userId, parsed.data.body);
    return msg;
  });

  const [dto] = await toDtos([created]);
  return NextResponse.json({ ok: true, message: dto }, { status: 201 });
}
