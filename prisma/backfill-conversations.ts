/**
 * Backfill pentru mesagerie: creează canalele și conversațiile private pentru
 * relațiile care existau ÎNAINTE de introducerea mesageriei.
 *
 *  - fiecare colaborare vie (ACTIVE/BUSY/PAUSED) → expertul intră în
 *    General + Experți ai startup-ului
 *  - fiecare interes ACCEPTED → investitorul intră în General + Investors + conversație
 *    privată cu fondatorul
 *
 * Idempotent: funcțiile din membership.ts nu duplică nimic, deci scriptul se
 * poate rula de mai multe ori fără efecte secundare.
 *
 * Rulare:
 *   npx ts-node --compiler-options '{"module":"CommonJS"}' prisma/backfill-conversations.ts
 */
import { PrismaClient } from "@prisma/client";

import { LIVE_COLLABORATION_STATUSES } from "../src/lib/messaging/db";
import { onExpertJoined, onInvestorAccepted } from "../src/lib/messaging/membership";

const prisma = new PrismaClient();

async function main() {
  const collaborations = await prisma.startupExpertCollaboration.findMany({
    where: {
      expertProfileId: { not: null },
      status: { in: [...LIVE_COLLABORATION_STATUSES] },
    },
    select: { startupProfileId: true, expertProfileId: true },
    orderBy: { createdAt: "asc" },
  });

  for (const c of collaborations) {
    await onExpertJoined(prisma, c.startupProfileId, c.expertProfileId!);
  }
  console.log(`✔ Colaborări vii procesate: ${collaborations.length}`);

  const interests = await prisma.investmentInterest.findMany({
    where: { status: "ACCEPTED" },
    select: { startupProfileId: true, investorProfileId: true },
    orderBy: { createdAt: "asc" },
  });

  for (const i of interests) {
    await onInvestorAccepted(prisma, i.startupProfileId, i.investorProfileId);
  }
  console.log(`✔ Interese acceptate procesate: ${interests.length}`);

  const [conversations, participants] = await Promise.all([
    prisma.conversation.count(),
    prisma.conversationParticipant.count(),
  ]);
  console.log(`→ Total: ${conversations} conversații, ${participants} participanți.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
