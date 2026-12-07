import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { loadChatUsers } from "@/lib/messaging/names";
import {
  getChatUserId,
  getConversationHeader,
  getParticipation,
  writeAccess,
} from "@/lib/messaging/server";
import type { ChatMessageDto } from "@/lib/messaging/types";

const PAGE_SIZE = 50;
const RATE_LIMIT_PER_MINUTE = 30;

const messageSelect = {
  id: true,
  kind: true,
  body: true,
  senderId: true,
  createdAt: true,
  editedAt: true,
  deletedAt: true,
} as const;

type MessageRow = Prisma.MessageGetPayload<{ select: typeof messageSelect }>;

async function toDtos(rows: MessageRow[]): Promise<ChatMessageDto[]> {
  const users = await loadChatUsers(
    prisma,
    rows.flatMap((r) => (r.senderId ? [r.senderId] : [])),
  );
  return rows.map((r) => {
    const u = r.senderId ? users.get(r.senderId) : undefined;
    return {
      id: r.id,
      kind: r.kind,
      body: r.deletedAt ? null : r.body,
      deleted: r.deletedAt !== null,
      createdAt: r.createdAt.toISOString(),
      editedAt: r.editedAt?.toISOString() ?? null,
      sender: u ? { id: u.id, name: u.name, initials: u.initials } : null,
    };
  });
}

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
 *  - ?after=<id>:  doar cele noi (polling)
 * Un membru care a ieșit vede doar mesajele de până la ieșire.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getChatUserId();
  if (!userId) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });

  const part = await getParticipation(id, userId);
  if (!part) return NextResponse.json({ error: "Conversația nu a fost găsită." }, { status: 404 });

  const url = new URL(req.url);
  const before = url.searchParams.get("before");
  const after = url.searchParams.get("after");

  const visible: Prisma.MessageWhereInput = {
    conversationId: id,
    ...(part.leftAt ? { createdAt: { lte: part.leftAt } } : {}),
  };

  if (after) {
    const cw = await cursorWhere(id, after, "after");
    if (!cw) return NextResponse.json({ error: "Cursor invalid." }, { status: 400 });
    const rows = await prisma.message.findMany({
      where: { AND: [visible, cw] },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: 200,
      select: messageSelect,
    });
    return NextResponse.json({ messages: await toDtos(rows) });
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

  const header = await getConversationHeader(part, userId);
  return NextResponse.json({ messages, hasMore, header, meId: userId });
}

const sendSchema = z.object({
  body: z.string().trim().min(1, "Mesajul e gol.").max(4000, "Mesajul e prea lung (max 4000 de caractere)."),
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
    return msg;
  });

  const [dto] = await toDtos([created]);
  return NextResponse.json({ ok: true, message: dto }, { status: 201 });
}
