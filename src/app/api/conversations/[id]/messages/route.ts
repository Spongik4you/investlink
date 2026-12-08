import { after, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { MAX_ATTACHMENTS_PER_MESSAGE, MAX_MESSAGE_LENGTH } from "@/lib/messaging/constants";
import { resolveMentions } from "@/lib/messaging/mentions";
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
import { publishToConversation, publishToUsers } from "@/lib/realtime/server";
import { objectSize } from "@/lib/storage";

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

  const loadPage = async () => {
    const rows = await prisma.message.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: PAGE_SIZE + 1,
      select: messageSelect,
    });
    return {
      hasMore: rows.length > PAGE_SIZE,
      messages: await toDtos(rows.slice(0, PAGE_SIZE).reverse()),
    };
  };

  if (before) return NextResponse.json(await loadPage());

  // Prima încărcare: mesajele, antetul și „Seen" în paralel.
  const [page, header, readAt] = await Promise.all([
    loadPage(),
    getConversationHeader(part, userId),
    otherReadAt(id, userId),
  ]);
  return NextResponse.json({ ...page, header, meId: userId, serverTime, otherReadAt: readAt });
}

const sendSchema = z
  .object({
    body: z
      .string()
      .trim()
      .max(MAX_MESSAGE_LENGTH, `Mesajul e prea lung (max ${MAX_MESSAGE_LENGTH} de caractere).`)
      .default(""),
    /** Generat de client; o retrimitere cu același nonce întoarce mesajul existent. */
    clientNonce: z.string().min(8).max(64).optional(),
    mentionIds: z.array(z.string()).max(50).default([]),
    attachmentIds: z.array(z.string()).max(MAX_ATTACHMENTS_PER_MESSAGE).default([]),
  })
  .refine((d) => d.body.length > 0 || d.attachmentIds.length > 0, { message: "Mesajul e gol." });

async function existingByNonce(conversationId: string, userId: string, nonce: string | undefined) {
  if (!nonce) return null;
  const row = await prisma.message.findUnique({
    where: { senderId_clientNonce: { senderId: userId, clientNonce: nonce } },
    select: { ...messageSelect, conversationId: true },
  });
  return row && row.conversationId === conversationId ? row : null;
}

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
  const { body, clientNonce, attachmentIds } = parsed.data;

  // Retrimitere (rețeaua a căzut după ce serverul salvase): același mesaj, fără dublură.
  const duplicate = await existingByNonce(id, userId, clientNonce);
  if (duplicate) {
    const [dto] = await toDtos([duplicate]);
    return NextResponse.json({ ok: true, message: dto });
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

  // Fișierele: ale mele, din conversația asta, încă nelegate și încărcate complet.
  const attachments = attachmentIds.length
    ? await prisma.messageAttachment.findMany({
        where: { id: { in: attachmentIds }, uploaderId: userId, conversationId: id, messageId: null },
        select: { id: true, storageKey: true, size: true },
      })
    : [];
  if (attachments.length !== new Set(attachmentIds).size) {
    return NextResponse.json({ error: "Some attachments are no longer available." }, { status: 400 });
  }
  const sizes = await Promise.all(attachments.map((a) => objectSize(a.storageKey)));
  if (sizes.some((size, i) => size !== attachments[i].size)) {
    return NextResponse.json({ error: "An upload has not finished. Try again." }, { status: 400 });
  }

  const activeMemberIds = part.conversation.participants.map((p) => p.userId);
  const mentionIds = await resolveMentions(prisma, {
    conversationType: part.conversation.type,
    activeMemberIds,
    senderId: userId,
    body,
    candidateIds: parsed.data.mentionIds,
  });

  const now = new Date();
  let created;
  let recipients: string[] = [];
  try {
    created = await prisma.$transaction(async (tx) => {
      const msg = await tx.message.create({
        data: { conversationId: id, senderId: userId, body, clientNonce, mentionIds, createdAt: now },
        select: { id: true },
      });
      if (attachments.length) {
        const linked = await tx.messageAttachment.updateMany({
          where: { id: { in: attachments.map((a) => a.id) }, messageId: null },
          data: { messageId: msg.id },
        });
        if (linked.count !== attachments.length) throw new Error("ATTACHMENT_RACE");
      }
      await tx.conversation.update({ where: { id }, data: { lastMessageAt: now } });
      // Propriul mesaj nu e „necitit" pentru mine.
      await tx.conversationParticipant.update({
        where: { id: part.id },
        data: { lastReadAt: now },
      });
      recipients = await notifyMessageReceived(tx, id, userId, body, {
        mentionIds,
        attachmentCount: attachments.length,
      });
      return tx.message.findUniqueOrThrow({ where: { id: msg.id }, select: messageSelect });
    });
  } catch (e) {
    // Două cereri cu același nonce în paralel: a doua pierde pe indexul unic.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const existing = await existingByNonce(id, userId, clientNonce);
      if (existing) {
        const [dto] = await toDtos([existing]);
        return NextResponse.json({ ok: true, message: dto });
      }
    }
    if (e instanceof Error && e.message === "ATTACHMENT_RACE") {
      return NextResponse.json({ error: "Some attachments are no longer available." }, { status: 400 });
    }
    throw e;
  }

  const [dto] = await toDtos([created]);

  // După răspuns: evenimentele de timp real (nu întârzie trimiterea).
  after(async () => {
    await Promise.all([
      publishToConversation(id, "message", dto),
      publishToUsers(recipients, "inbox", { conversationId: id, notifications: true }),
      publishToUsers([userId], "inbox", { conversationId: id }),
    ]);
  });

  return NextResponse.json({ ok: true, message: dto }, { status: 201 });
}
