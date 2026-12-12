import { createHttpClient, type PubSubHttpClient } from "@ably/pubsub-server";

import { convChannel, type ConvEvents, typingChannel, userChannel, type UserEvents } from "./channels";

/**
 * Timp real pe server: publicare de evenimente + token-uri pentru clienți.
 * Fără ABLY_API_KEY (local) totul e no-op, iar clienții rămân pe polling.
 */

const globalForAbly = globalThis as unknown as { ablyHttp?: PubSubHttpClient };

function rest(): PubSubHttpClient | null {
  const key = process.env.ABLY_API_KEY;
  if (!key) return null;
  globalForAbly.ablyHttp ??= createHttpClient({ key });
  return globalForAbly.ablyHttp;
}

export function realtimeEnabled() {
  return Boolean(process.env.ABLY_API_KEY);
}

/** Token valabil 10 minute; clientul îl reînnoiește singur prin authUrl. */
const TOKEN_TTL_MS = 10 * 60_000;

/**
 * Token pentru un utilizator: poate asculta canalul lui și canalele
 * conversațiilor unde e membru ACTIV; poate publica doar „scrie…".
 * clientId = userId, deci nu se poate da drept altcineva.
 */
export async function createTokenRequest(userId: string, conversationIds: string[]) {
  const client = rest();
  if (!client) return null;
  const capability: Record<string, string[]> = { [userChannel(userId)]: ["subscribe"] };
  for (const id of conversationIds) {
    capability[convChannel(id)] = ["subscribe"];
    capability[typingChannel(id)] = ["subscribe", "publish"];
  }
  return client.auth.createTokenRequest({
    clientId: userId,
    capability: JSON.stringify(capability),
    ttl: TOKEN_TTL_MS,
  });
}

async function publish(channel: string, name: string, data: unknown) {
  const client = rest();
  if (!client) return;
  try {
    await client.channels.get(channel).publish(name, data);
  } catch (e) {
    // Timpul real e un bonus: dacă Ably cade, clienții prind din urmă la resincronizare.
    console.error(`[realtime] publish ${channel}/${name} failed`, e);
  }
}

export function publishToConversation<E extends keyof ConvEvents>(
  conversationId: string,
  event: E,
  data: ConvEvents[E],
) {
  return publish(convChannel(conversationId), event, data);
}

export function publishToUsers<E extends keyof UserEvents>(
  userIds: string[],
  event: E,
  data: UserEvents[E],
) {
  return Promise.all(Array.from(new Set(userIds)).map((id) => publish(userChannel(id), event, data)));
}
