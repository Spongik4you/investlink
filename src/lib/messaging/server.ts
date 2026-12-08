import { getServerSession } from "next-auth";
import { Prisma } from "@prisma/client";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { storageMode } from "@/lib/storage";
import { canMessageDirect } from "./access";
import { isImageType } from "./constants";
import { loadChatUsers, type ChatUser } from "./names";
import type { ChatMessageDto } from "./types";

/** userId-ul utilizatorului autentificat. NICIODATĂ din input-ul clientului. */
export async function getChatUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}

/**
 * Numărul de mesaje necitite per conversație, într-un singur query.
 * Necitit = mesaj USER, nu al meu, nu șters, după ultima citire (sau după
 * intrare, dacă n-am citit niciodată) și în fereastra mea de membru.
 */
export async function unreadByConversation(userId: string): Promise<Map<string, number>> {
  const rows = await prisma.$queryRaw<Array<{ conversationId: string; unread: number }>>(Prisma.sql`
    SELECT p."conversationId", COUNT(m.id)::int AS unread
    FROM "ConversationParticipant" p
    JOIN "Message" m ON m."conversationId" = p."conversationId"
    WHERE p."userId" = ${userId}
      AND m."kind" = 'USER'
      AND m."deletedAt" IS NULL
      AND (m."senderId" IS NULL OR m."senderId" <> ${userId})
      AND m."createdAt" > COALESCE(p."lastReadAt", p."joinedAt")
      AND (p."leftAt" IS NULL OR m."createdAt" <= p."leftAt")
    GROUP BY p."conversationId"
  `);
  return new Map(rows.map((r) => [r.conversationId, r.unread]));
}

export type ConversationListItem = {
  id: string;
  type: "STARTUP_GENERAL" | "STARTUP_EXPERTS" | "STARTUP_INVESTORS" | "DIRECT";
  title: string;
  subtitle: string;
  initials: string;
  /** Pentru gruparea în listă. null = conversație privată. */
  startup: { id: string; name: string } | null;
  lastMessage: { body: string; at: string; senderName: string | null; system: boolean } | null;
  unread: number;
  /** A ieșit din canal (colaborare încheiată). */
  left: boolean;
};

const CHANNEL_TITLE = {
  STARTUP_GENERAL: "General",
  STARTUP_EXPERTS: "Experts",
  STARTUP_INVESTORS: "Investors",
} as const;

type LastMessageRow = {
  conversationId: string;
  body: string;
  createdAt: Date;
  kind: "USER" | "SYSTEM";
  deletedAt: Date | null;
  senderId: string | null;
  attachmentCount: number;
};

/**
 * Ultimul mesaj vizibil din fiecare conversație a utilizatorului — un singur
 * query (LATERAL + LIMIT 1 folosește indexul conversationId+createdAt).
 */
async function lastMessages(userId: string): Promise<Map<string, LastMessageRow>> {
  const rows = await prisma.$queryRaw<LastMessageRow[]>(Prisma.sql`
    SELECT p."conversationId", lm.body, lm."createdAt", lm.kind, lm."deletedAt", lm."senderId",
      (SELECT COUNT(*) FROM "MessageAttachment" a WHERE a."messageId" = lm.id)::int AS "attachmentCount"
    FROM "ConversationParticipant" p
    CROSS JOIN LATERAL (
      SELECT m.id, m.body, m."createdAt", m.kind, m."deletedAt", m."senderId"
      FROM "Message" m
      WHERE m."conversationId" = p."conversationId"
        AND (p."leftAt" IS NULL OR m."createdAt" <= p."leftAt")
      ORDER BY m."createdAt" DESC, m.id DESC
      LIMIT 1
    ) lm
    WHERE p."userId" = ${userId}
  `);
  return new Map(rows.map((r) => [r.conversationId, r]));
}

/** Textul scurt din listă pentru ultimul mesaj. */
function previewOf(m: LastMessageRow): string {
  if (m.deletedAt) return "Message deleted";
  if (m.body.trim()) return m.body;
  if (m.attachmentCount > 0) return m.attachmentCount === 1 ? "📎 Attachment" : `📎 ${m.attachmentCount} attachments`;
  return "";
}

export async function listConversations(userId: string): Promise<ConversationListItem[]> {
  // Trei query-uri în paralel, indiferent de numărul de conversații.
  const [participations, unread, lastByConv] = await Promise.all([
    prisma.conversationParticipant.findMany({
      where: { userId },
      select: {
        leftAt: true,
        conversation: {
          select: {
            id: true,
            type: true,
            createdAt: true,
            startupProfile: { select: { id: true, companyName: true } },
            participants: { select: { userId: true } },
          },
        },
      },
    }),
    unreadByConversation(userId),
    lastMessages(userId),
  ]);
  const lastMessagesList = participations.map((p) => lastByConv.get(p.conversation.id) ?? null);

  const otherIds = participations.flatMap((p) =>
    p.conversation.type === "DIRECT"
      ? p.conversation.participants.map((x) => x.userId).filter((id) => id !== userId)
      : [],
  );
  const senderIds = lastMessagesList.flatMap((m) => (m?.senderId ? [m.senderId] : []));
  const users = await loadChatUsers(prisma, [...otherIds, ...senderIds]);

  const items = participations.map((p, i): ConversationListItem => {
    const c = p.conversation;
    const last = lastMessagesList[i];
    const startupName = c.startupProfile?.companyName?.trim() || "Startup";

    let title: string;
    let subtitle: string;
    let initials: string;
    if (c.type === "DIRECT") {
      const otherId = c.participants.find((x) => x.userId !== userId)?.userId;
      const other = otherId ? users.get(otherId) : undefined;
      title = other?.name ?? "Unknown user";
      subtitle = other?.subtitle ?? "";
      initials = other?.initials ?? "?";
    } else {
      title = CHANNEL_TITLE[c.type];
      subtitle = startupName;
      initials = "#";
    }

    return {
      id: c.id,
      type: c.type,
      title,
      subtitle,
      initials,
      startup: c.startupProfile ? { id: c.startupProfile.id, name: startupName } : null,
      lastMessage: last
        ? {
            body: previewOf(last),
            at: last.createdAt.toISOString(),
            senderName: last.senderId ? (users.get(last.senderId)?.name ?? null) : null,
            system: last.kind === "SYSTEM",
          }
        : null,
      unread: unread.get(c.id) ?? 0,
      left: p.leftAt !== null,
    };
  });

  // Cele mai recente sus; conversațiile fără mesaje, după data creării.
  const key = (x: ConversationListItem, i: number) =>
    x.lastMessage?.at ?? participations[i].conversation.createdAt.toISOString();
  return items
    .map((x, i) => ({ x, k: key(x, i) }))
    .sort((a, b) => (a.k < b.k ? 1 : -1))
    .map(({ x }) => x);
}

export type ConversationHeader = {
  id: string;
  type: ConversationListItem["type"];
  title: string;
  subtitle: string;
  readOnly: boolean;
  readOnlyReason: string | null;
  members: Array<ChatUser & { me: boolean; canDirect: boolean }>;
  /** Fișierele atașate sunt disponibile (stocare configurată). */
  attachmentsEnabled: boolean;
};

/**
 * Apartenența mea la conversație. null → nu sunt (și n-am fost) membru:
 * conversația nu există pentru mine (404, nu 403 — nu confirmăm că există).
 */
export async function getParticipation(conversationId: string, userId: string) {
  return prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId } },
    select: {
      id: true,
      leftAt: true,
      joinedAt: true,
      conversation: {
        select: {
          id: true,
          type: true,
          startupProfile: { select: { companyName: true } },
          participants: { where: { leftAt: null }, select: { userId: true } },
        },
      },
    },
  });
}

type Participation = NonNullable<Awaited<ReturnType<typeof getParticipation>>>;

/** Poate utilizatorul să scrie acum în conversație? */
export async function writeAccess(
  part: Participation,
  userId: string,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (part.leftAt) {
    return { ok: false, reason: "You left this channel when your collaboration ended. It's read-only now." };
  }
  if (part.conversation.type === "DIRECT") {
    const otherId = part.conversation.participants.find((p) => p.userId !== userId)?.userId;
    if (!otherId || !(await canMessageDirect(prisma, userId, otherId))) {
      return { ok: false, reason: "Your collaboration has ended. This conversation is read-only now." };
    }
  }
  return { ok: true };
}

export async function getConversationHeader(part: Participation, userId: string): Promise<ConversationHeader> {
  const c = part.conversation;
  const memberIds = Array.from(new Set([...c.participants.map((p) => p.userId), userId]));
  const [users, access] = await Promise.all([loadChatUsers(prisma, memberIds), writeAccess(part, userId)]);

  const canDirect = await Promise.all(
    memberIds.map((id) => (id === userId ? Promise.resolve(false) : canMessageDirect(prisma, userId, id))),
  );

  const members = memberIds
    .map((id, i) => {
      const u = users.get(id);
      return u ? { ...u, me: id === userId, canDirect: canDirect[i] } : null;
    })
    .filter((m): m is NonNullable<typeof m> => m !== null)
    // Pentru un membru care a ieșit (leftAt), nu-l afișăm pe el însuși ca membru activ.
    .filter((m) => !(m.me && part.leftAt));

  let title: string;
  let subtitle: string;
  if (c.type === "DIRECT") {
    const other = members.find((m) => !m.me);
    title = other?.name ?? "Unknown user";
    subtitle = other?.subtitle ?? "";
  } else {
    title = CHANNEL_TITLE[c.type];
    subtitle = `${c.startupProfile?.companyName?.trim() || "Startup"} · ${members.length} members`;
  }

  return {
    id: c.id,
    type: c.type,
    title,
    subtitle,
    readOnly: !access.ok,
    readOnlyReason: access.ok ? null : access.reason,
    members,
    attachmentsEnabled: storageMode() !== "disabled",
  };
}

// ─── mesaje → DTO ────────────────────────────────────────────────────

export const messageSelect = {
  id: true,
  kind: true,
  body: true,
  senderId: true,
  createdAt: true,
  editedAt: true,
  deletedAt: true,
  clientNonce: true,
  mentionIds: true,
  attachments: {
    select: { id: true, fileName: true, contentType: true, size: true },
    orderBy: { createdAt: "asc" },
  },
} as const satisfies Prisma.MessageSelect;

export type MessageRow = Prisma.MessageGetPayload<{ select: typeof messageSelect }>;

export async function toDtos(rows: MessageRow[]): Promise<ChatMessageDto[]> {
  const users = await loadChatUsers(
    prisma,
    rows.flatMap((r) => [...(r.senderId ? [r.senderId] : []), ...r.mentionIds]),
  );
  return rows.map((r) => {
    const u = r.senderId ? users.get(r.senderId) : undefined;
    const deleted = r.deletedAt !== null;
    return {
      id: r.id,
      kind: r.kind,
      body: deleted ? null : r.body,
      deleted,
      createdAt: r.createdAt.toISOString(),
      editedAt: r.editedAt?.toISOString() ?? null,
      sender: u ? { id: u.id, name: u.name, initials: u.initials } : null,
      clientNonce: r.clientNonce,
      mentions: deleted
        ? []
        : r.mentionIds.flatMap((id) => {
            const m = users.get(id);
            return m ? [{ id, name: m.name }] : [];
          }),
      // Un mesaj șters nu-și mai expune fișierele.
      attachments: deleted
        ? []
        : r.attachments.map((a) => ({
            id: a.id,
            name: a.fileName,
            size: a.size,
            contentType: a.contentType,
            isImage: isImageType(a.contentType),
            url: `/api/attachments/${a.id}`,
          })),
    };
  });
}

/**
 * Doar pentru conversații private: când a citit CEALALTĂ persoană ultima oară.
 * Baza pentru indicatorul „Seen". null în canale de grup.
 */
export async function otherReadAt(conversationId: string, userId: string): Promise<string | null> {
  const other = await prisma.conversationParticipant.findFirst({
    where: { conversationId, userId: { not: userId }, conversation: { type: "DIRECT" } },
    select: { lastReadAt: true },
  });
  return other?.lastReadAt?.toISOString() ?? null;
}
