import type { ConversationType } from "@prisma/client";
import type { Db } from "./db";
import { LIVE_COLLABORATION_STATUSES } from "./db";
import { directKeyFor } from "./access";
import { loadChatUser } from "./names";

/**
 * Sincronizarea automată a membrilor din canalele unui startup.
 *
 * Se apelează DIN tranzacțiile rutelor existente (accept invitație, final de
 * colaborare, accept interes), ca membrii să nu poată diverge de relațiile
 * reale. Fondatorul nu adaugă nimeni manual.
 *
 * Toate funcțiile sunt idempotente: rulate de două ori, nu duplică nimic.
 * Asta permite și scriptul de backfill să le refolosească.
 */

/** Găsește sau creează un canal de grup și se asigură că fondatorul e membru. */
async function ensureStartupChannel(db: Db, startupProfileId: string, type: ConversationType) {
  const startup = await db.startupProfile.findUnique({
    where: { id: startupProfileId },
    select: { userId: true },
  });
  if (!startup) return null;

  const conversation = await db.conversation.upsert({
    where: { startupProfileId_type: { startupProfileId, type } },
    update: {},
    create: { startupProfileId, type },
    select: { id: true },
  });

  await db.conversationParticipant.upsert({
    where: { conversationId_userId: { conversationId: conversation.id, userId: startup.userId } },
    update: { leftAt: null },
    create: { conversationId: conversation.id, userId: startup.userId },
  });

  return conversation;
}

/**
 * Adaugă (sau readaugă) un membru. Întoarce true dacă s-a schimbat ceva —
 * folosit ca să nu scriem mesajul SYSTEM de două ori.
 */
async function joinConversation(db: Db, conversationId: string, userId: string): Promise<boolean> {
  const existing = await db.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId } },
    select: { id: true, leftAt: true },
  });
  if (existing && existing.leftAt === null) return false;

  if (existing) {
    await db.conversationParticipant.update({
      where: { id: existing.id },
      data: { leftAt: null },
    });
  } else {
    await db.conversationParticipant.create({ data: { conversationId, userId } });
  }
  return true;
}

async function leaveConversation(db: Db, conversationId: string, userId: string): Promise<boolean> {
  const res = await db.conversationParticipant.updateMany({
    where: { conversationId, userId, leftAt: null },
    data: { leftAt: new Date() },
  });
  return res.count > 0;
}

export async function postSystemMessage(db: Db, conversationId: string, body: string, at = new Date()) {
  await db.message.create({
    data: { conversationId, kind: "SYSTEM", body, createdAt: at },
  });
  await db.conversation.update({
    where: { id: conversationId },
    data: { lastMessageAt: at },
  });
}

async function channelId(db: Db, startupProfileId: string, type: ConversationType) {
  const c = await db.conversation.findUnique({
    where: { startupProfileId_type: { startupProfileId, type } },
    select: { id: true },
  });
  return c?.id ?? null;
}

// ─── evenimente ──────────────────────────────────────────────────────

/** Un expert începe o colaborare (invitație/aplicație acceptată). */
export async function onExpertJoined(db: Db, startupProfileId: string, expertProfileId: string) {
  const expert = await db.expertProfile.findUnique({
    where: { id: expertProfileId },
    select: { userId: true },
  });
  if (!expert) return;

  const name = (await loadChatUser(db, expert.userId))?.name ?? "An expert";

  for (const type of ["STARTUP_GENERAL", "STARTUP_EXPERTS"] as const) {
    const conv = await ensureStartupChannel(db, startupProfileId, type);
    if (!conv) return;
    if (await joinConversation(db, conv.id, expert.userId)) {
      await postSystemMessage(db, conv.id, `${name} joined the team.`);
    }
  }
}

/**
 * O colaborare s-a încheiat. Expertul iese din canale DOAR dacă nu mai are
 * nicio altă colaborare vie cu același startup.
 */
export async function onExpertCollaborationEnded(db: Db, startupProfileId: string, expertProfileId: string) {
  const stillLive = await db.startupExpertCollaboration.count({
    where: {
      startupProfileId,
      expertProfileId,
      status: { in: [...LIVE_COLLABORATION_STATUSES] },
    },
  });
  if (stillLive > 0) return;

  const expert = await db.expertProfile.findUnique({
    where: { id: expertProfileId },
    select: { userId: true },
  });
  if (!expert) return;

  const name = (await loadChatUser(db, expert.userId))?.name ?? "An expert";

  for (const type of ["STARTUP_GENERAL", "STARTUP_EXPERTS"] as const) {
    const id = await channelId(db, startupProfileId, type);
    if (!id) continue;
    // Mesajul se scrie ÎNAINTE de ieșire, ca expertul să-l vadă ca ultim mesaj.
    const isMember = await db.conversationParticipant.count({
      where: { conversationId: id, userId: expert.userId, leftAt: null },
    });
    if (!isMember) continue;
    const at = new Date();
    await postSystemMessage(db, id, `${name} left the team (collaboration ended).`, at);
    await leaveConversation(db, id, expert.userId);
  }
}

/** Un interes investitor ↔ startup a fost acceptat → General + Investors + privat cu fondatorul. */
export async function onInvestorAccepted(db: Db, startupProfileId: string, investorProfileId: string) {
  const [investor, startup] = await Promise.all([
    db.investorProfile.findUnique({ where: { id: investorProfileId }, select: { userId: true } }),
    db.startupProfile.findUnique({ where: { id: startupProfileId }, select: { userId: true } }),
  ]);
  if (!investor || !startup) return;

  const name = (await loadChatUser(db, investor.userId))?.name ?? "An investor";

  // General (cu toată echipa) + canalul „Doar investitori" (fără experți).
  // Un interes acceptat e definitiv, deci nu există eveniment de ieșire.
  for (const type of ["STARTUP_GENERAL", "STARTUP_INVESTORS"] as const) {
    const conv = await ensureStartupChannel(db, startupProfileId, type);
    if (!conv) break;
    if (await joinConversation(db, conv.id, investor.userId)) {
      await postSystemMessage(db, conv.id, `${name} joined as an investor.`);
    }
  }

  await getOrCreateDirect(db, startup.userId, investor.userId);
}

/** Conversația privată dintre doi utilizatori. Permisiunea se verifică de apelant. */
export async function getOrCreateDirect(db: Db, userAId: string, userBId: string) {
  const directKey = directKeyFor(userAId, userBId);
  const conversation = await db.conversation.upsert({
    where: { directKey },
    update: {},
    create: { type: "DIRECT", directKey },
    select: { id: true },
  });
  for (const userId of [userAId, userBId]) {
    await db.conversationParticipant.upsert({
      where: { conversationId_userId: { conversationId: conversation.id, userId } },
      update: {},
      create: { conversationId: conversation.id, userId },
    });
  }
  return conversation;
}
