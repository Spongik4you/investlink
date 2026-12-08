import type { Db } from "./db";
import { loadChatUsers } from "./names";

/**
 * Păstrează doar mențiunile valide: membri ACTIVI ai conversației (nu
 * expeditorul) al căror `@Nume` apare efectiv în text. Clientul propune
 * id-urile; serverul decide. Doar în canale de grup.
 */
export async function resolveMentions(
  db: Db,
  opts: {
    conversationType: string;
    activeMemberIds: string[];
    senderId: string;
    body: string;
    candidateIds: string[];
  },
): Promise<string[]> {
  if (opts.conversationType === "DIRECT" || opts.candidateIds.length === 0) return [];
  const active = new Set(opts.activeMemberIds);
  const ids = Array.from(new Set(opts.candidateIds)).filter((id) => id !== opts.senderId && active.has(id));
  if (ids.length === 0) return [];
  const users = await loadChatUsers(db, ids);
  return ids.filter((id) => {
    const name = users.get(id)?.name;
    return Boolean(name) && opts.body.includes(`@${name}`);
  });
}
