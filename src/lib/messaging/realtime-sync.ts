import { prisma } from "@/lib/prisma";
import { publishToConversation, publishToUsers } from "@/lib/realtime/server";

/**
 * După o schimbare de membri într-un startup (expert intrat/ieșit, investitor
 * acceptat): canalele startup-ului primesc „resync" (au apărut mesaje automate),
 * iar toți cei implicați își reîncarcă lista și își reînnoiesc token-ul
 * (au apărut/dispărut canale). Se apelează DUPĂ commit, din `after()`.
 */
export async function announceStartupMembershipChanged(startupProfileId: string, extraUserIds: string[] = []) {
  const conversations = await prisma.conversation.findMany({
    where: { startupProfileId },
    select: { id: true, participants: { select: { userId: true } } },
  });
  const users = new Set(extraUserIds);
  for (const c of conversations) for (const p of c.participants) users.add(p.userId);

  await Promise.all([
    ...conversations.map((c) => publishToConversation(c.id, "resync", {})),
    publishToUsers(Array.from(users), "inbox", { membership: true, notifications: true }),
  ]);
}
