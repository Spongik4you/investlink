import type { Db } from "./db";
import { LIVE_COLLABORATION_STATUSES } from "./db";

/**
 * Regulile pentru conversațiile private (docs/messenger-plan.md, secțiunea 1):
 *  - fondator ↔ expert:   au cel puțin o colaborare vie
 *  - fondator ↔ investor: au un interes ACCEPTED
 *  - expert ↔ expert:     colaborează amândoi, viu, cu același startup
 *  - orice altceva (inclusiv expert ↔ investor): NU
 *
 * Se verifică la FIECARE mesaj trimis, nu doar la deschiderea conversației:
 * când relația dispare, conversația devine doar citire.
 */
export async function canMessageDirect(db: Db, userAId: string, userBId: string): Promise<boolean> {
  if (userAId === userBId) return false;

  const users = await db.user.findMany({
    where: { id: { in: [userAId, userBId] } },
    select: {
      id: true,
      type: true,
      startupProfile: { select: { id: true } },
      expertProfile: { select: { id: true } },
      investorProfile: { select: { id: true } },
    },
  });
  if (users.length !== 2) return false;

  const startup = users.find((u) => u.type === "STARTUP");
  const experts = users.filter((u) => u.type === "EXPERT");
  const investor = users.find((u) => u.type === "INVESTOR");

  // fondator ↔ expert
  if (startup?.startupProfile && experts.length === 1 && experts[0].expertProfile) {
    const n = await db.startupExpertCollaboration.count({
      where: {
        startupProfileId: startup.startupProfile.id,
        expertProfileId: experts[0].expertProfile.id,
        status: { in: [...LIVE_COLLABORATION_STATUSES] },
      },
    });
    return n > 0;
  }

  // fondator ↔ investitor
  if (startup?.startupProfile && investor?.investorProfile) {
    const n = await db.investmentInterest.count({
      where: {
        startupProfileId: startup.startupProfile.id,
        investorProfileId: investor.investorProfile.id,
        status: "ACCEPTED",
      },
    });
    return n > 0;
  }

  // expert ↔ expert: un startup comun cu colaborare vie pentru amândoi
  if (experts.length === 2 && experts[0].expertProfile && experts[1].expertProfile) {
    const live = { in: [...LIVE_COLLABORATION_STATUSES] };
    const n = await db.startupProfile.count({
      where: {
        AND: [
          { expertCollaborations: { some: { expertProfileId: experts[0].expertProfile.id, status: live } } },
          { expertCollaborations: { some: { expertProfileId: experts[1].expertProfile.id, status: live } } },
        ],
      },
    });
    return n > 0;
  }

  return false;
}

/** Cheia unică a unei conversații private: id-urile sortate, ca A:B == B:A. */
export function directKeyFor(userAId: string, userBId: string): string {
  return [userAId, userBId].sort().join(":");
}
