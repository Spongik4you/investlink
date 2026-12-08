import { after, NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { EDIT_WINDOW_MS, MAX_MESSAGE_LENGTH } from "@/lib/messaging/constants";
import { loadChatUsers } from "@/lib/messaging/names";
import {
  getChatUserId,
  getParticipation,
  messageSelect,
  toDtos,
  writeAccess,
} from "@/lib/messaging/server";
import { refreshMessagePreview } from "@/lib/notifications/notify";
import { publishToConversation, publishToUsers } from "@/lib/realtime/server";
import { deleteObject } from "@/lib/storage";

/**
 * Găsește un mesaj pe care utilizatorul are voie să-l modifice:
 *  - e al lui, scris de un om (nu SYSTEM) și încă neșters
 *  - a fost trimis acum cel mult 15 minute
 *  - încă poate scrie în conversație (n-a ieșit, relația privată există)
 * Răspunde cu eroarea potrivită altfel. 404 dacă mesajul nu e al lui — nu
 * confirmăm că există mesaje în conversațiile altora.
 */
async function loadEditable(messageId: string, userId: string) {
  const msg = await prisma.message.findUnique({
    where: { id: messageId },
    select: {
      id: true,
      senderId: true,
      kind: true,
      body: true,
      mentionIds: true,
      createdAt: true,
      deletedAt: true,
      conversationId: true,
      attachments: { select: { storageKey: true } },
    },
  });
  if (!msg || msg.senderId !== userId || msg.kind !== "USER") {
    return { error: NextResponse.json({ error: "Mesajul nu a fost găsit." }, { status: 404 }) };
  }
  if (msg.deletedAt) {
    return { error: NextResponse.json({ error: "Mesajul a fost deja șters." }, { status: 409 }) };
  }
  if (Date.now() - msg.createdAt.getTime() > EDIT_WINDOW_MS) {
    return {
      error: NextResponse.json(
        { error: "Mesajele se pot modifica doar în primele 15 minute." },
        { status: 403 },
      ),
    };
  }

  const part = await getParticipation(msg.conversationId, userId);
  if (!part) {
    return { error: NextResponse.json({ error: "Mesajul nu a fost găsit." }, { status: 404 }) };
  }
  const access = await writeAccess(part, userId);
  if (!access.ok) return { error: NextResponse.json({ error: access.reason }, { status: 403 }) };

  return { msg, part };
}

/** Timp real după o modificare: mesajul nou pe canal + lista membrilor reîmprospătată. */
function announce(conversationId: string, memberIds: string[], dto: Awaited<ReturnType<typeof toDtos>>[number]) {
  after(async () => {
    await Promise.all([
      publishToConversation(conversationId, "message", dto),
      publishToUsers(memberIds, "inbox", { conversationId, notifications: true }),
    ]);
  });
}

const editSchema = z.object({
  body: z
    .string()
    .trim()
    .max(MAX_MESSAGE_LENGTH, `Mesajul e prea lung (max ${MAX_MESSAGE_LENGTH} de caractere).`),
});

/** Editează propriul mesaj (în primele 15 minute). Editarea nu trimite notificări noi de mențiune. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getChatUserId();
  if (!userId) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });

  const parsed = editSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Date invalide." },
      { status: 400 },
    );
  }

  const res = await loadEditable(id, userId);
  if ("error" in res) return res.error;
  const { msg, part } = res;
  const body = parsed.data.body;
  if (!body && msg.attachments.length === 0) {
    return NextResponse.json({ error: "Mesajul e gol." }, { status: 400 });
  }

  // Mențiunile rămân doar dacă `@Nume` mai apare în textul nou.
  const names = await loadChatUsers(prisma, msg.mentionIds);
  const mentionIds = msg.mentionIds.filter((mid) => {
    const name = names.get(mid)?.name;
    return Boolean(name) && body.includes(`@${name}`);
  });

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.message.update({
      where: { id },
      data: { body, mentionIds, editedAt: new Date() },
      select: messageSelect,
    });
    await refreshMessagePreview(tx, msg.conversationId, userId, msg.body, body, msg.attachments.length);
    return row;
  });
  const [dto] = await toDtos([updated]);
  announce(
    msg.conversationId,
    part.conversation.participants.map((p) => p.userId),
    dto,
  );
  return NextResponse.json({ ok: true, message: dto });
}

/**
 * Șterge propriul mesaj (în primele 15 minute). Ștergere „soft": rândul rămâne
 * cu deletedAt, iar ceilalți văd „Message deleted". Fișierele atașate se șterg
 * din stocare (după răspuns) — nu mai sunt accesibile nimănui.
 */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getChatUserId();
  if (!userId) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });

  const res = await loadEditable(id, userId);
  if ("error" in res) return res.error;
  const { msg, part } = res;

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.message.update({
      where: { id },
      data: { deletedAt: new Date() },
      select: messageSelect,
    });
    await refreshMessagePreview(tx, msg.conversationId, userId, msg.body, null, msg.attachments.length);
    return row;
  });
  const [dto] = await toDtos([updated]);
  announce(
    msg.conversationId,
    part.conversation.participants.map((p) => p.userId),
    dto,
  );
  if (msg.attachments.length) {
    after(() => Promise.all(msg.attachments.map((a) => deleteObject(a.storageKey))).then(() => undefined));
  }
  return NextResponse.json({ ok: true, message: dto });
}
