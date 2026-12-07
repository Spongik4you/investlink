import type { Prisma, PrismaClient } from "@prisma/client";

/**
 * Client Prisma SAU client de tranzacție — ca la notificări: sincronizarea
 * membrilor rulează în aceeași tranzacție cu acțiunea care o declanșează.
 *
 * Fișierele din src/lib/messaging NU importă prin alias „@/", ca să poată fi
 * folosite și din scripturi ts-node (prisma/backfill-conversations.ts).
 */
export type Db = PrismaClient | Prisma.TransactionClient;

/** Statusurile de colaborare care înseamnă „încă lucrăm împreună". */
export const LIVE_COLLABORATION_STATUSES = ["ACTIVE", "BUSY", "PAUSED"] as const;
