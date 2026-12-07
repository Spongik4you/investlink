import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { EDIT_WINDOW_MS, MAX_MESSAGE_LENGTH } from "@/lib/messaging/constants";
import {
  getChatUserId,
  getParticipation,
  messageSelect,
  toDtos,
  writeAccess,
} from "@/lib/messaging/server";
import { refreshMessagePreview } from "@/lib/notifications/notify";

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
      createdAt: true,
      deletedAt: true,
      conversationId: true,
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

  return { msg };
}

const editSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Mesajul e gol.")
    .max(MAX_MESSAGE_LENGTH, `Mesajul e prea lung (max ${MAX_MESSAGE_LENGTH} de caractere).`),
});

/** Editează propriul mesaj (în primele 15 minute). */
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

  const { msg } = res;
  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.message.update({
      where: { id },
      data: { body: parsed.data.body, editedAt: new Date() },
      select: messageSelect,
    });
    await refreshMessagePreview(tx, msg.conversationId, userId, msg.body, parsed.data.body);
    return row;
  });
  const [dto] = await toDtos([updated]);
  return NextResponse.json({ ok: true, message: dto });
}

/**
 * Șterge propriul mesaj (în primele 15 minute). Ștergere „soft": rândul rămâne
 * cu deletedAt, iar ceilalți văd „Message deleted" — firul nu devine confuz.
 */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getChatUserId();
  if (!userId) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });

  const res = await loadEditable(id, userId);
  if ("error" in res) return res.error;

  const { msg } = res;
  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.message.update({
      where: { id },
      data: { deletedAt: new Date() },
      select: messageSelect,
    });
    await refreshMessagePreview(tx, msg.conversationId, userId, msg.body, null);
    return row;
  });
  const [dto] = await toDtos([updated]);
  return NextResponse.json({ ok: true, message: dto });
}
