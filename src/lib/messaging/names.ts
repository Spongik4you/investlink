import type { UserType } from "@prisma/client";
import type { Db } from "./db";

export type ChatUser = {
  id: string;
  type: UserType;
  name: string;
  /** Subtitlu scurt: compania pentru fondator, „Expert" / „Investor" pentru ceilalți. */
  subtitle: string;
  initials: string;
};

const userSelect = {
  id: true,
  type: true,
  name: true,
  email: true,
  startupProfile: { select: { companyName: true } },
  expertProfile: { select: { firstName: true, lastName: true, title: true } },
  investorProfile: { select: { firstName: true, lastName: true } },
} as const;

function joinName(p: { firstName: string | null; lastName: string | null } | null) {
  if (!p) return "";
  return [p.firstName?.trim(), p.lastName?.trim()].filter(Boolean).join(" ");
}

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0] ?? "?").slice(0, 2).toUpperCase();
}

/**
 * Numele afișat în chat. Fondatorul apare cu numele lui (nu al companiei), ca
 * într-un chat de grup să se vadă OMUL; compania e în subtitlu.
 */
export async function loadChatUsers(db: Db, userIds: string[]): Promise<Map<string, ChatUser>> {
  const unique = Array.from(new Set(userIds));
  if (unique.length === 0) return new Map();

  const users = await db.user.findMany({
    where: { id: { in: unique } },
    select: userSelect,
  });

  const map = new Map<string, ChatUser>();
  for (const u of users) {
    let name = "";
    let subtitle = "";
    if (u.type === "STARTUP") {
      const company = u.startupProfile?.companyName?.trim() || "";
      name = u.name?.trim() || company || u.email;
      subtitle = company ? `Founder · ${company}` : "Founder";
    } else if (u.type === "EXPERT") {
      name = joinName(u.expertProfile) || u.name?.trim() || u.email;
      subtitle = u.expertProfile?.title?.trim() || "Expert";
    } else {
      name = joinName(u.investorProfile) || u.name?.trim() || u.email;
      subtitle = "Investor";
    }
    map.set(u.id, { id: u.id, type: u.type, name, subtitle, initials: initialsOf(name) });
  }
  return map;
}

export async function loadChatUser(db: Db, userId: string): Promise<ChatUser | null> {
  return (await loadChatUsers(db, [userId])).get(userId) ?? null;
}
