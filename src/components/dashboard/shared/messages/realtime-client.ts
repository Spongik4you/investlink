"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import type { InboundMessage, PubSubClient, TokenRequest } from "@ably/pubsub-device";

import { typingChannel, TYPING_EVENT, userChannel } from "@/lib/realtime/channels";

/**
 * O singură conexiune Ably per tab, partajată de pagina Messages, badge și
 * clopoțel. SDK-ul se încarcă dinamic, doar dacă timpul real e configurat.
 *
 * Stări:
 *  - "live":     conectat; polling-ul devine doar plasă de siguranță (lent)
 *  - "offline":  conexiunea a căzut; se trece pe polling până revine
 *  - "disabled": fără Ably (dev local sau eroare) → polling, ca în faza 2
 */
export type RealtimeStatus = "connecting" | "live" | "offline" | "disabled";

let client: PubSubClient | null = null;
let initPromise: Promise<PubSubClient | null> | null = null;
let status: RealtimeStatus = "connecting";
const statusListeners = new Set<() => void>();
const reconnectListeners = new Set<() => void>();

function setStatus(next: RealtimeStatus) {
  if (status === next) return;
  status = next;
  statusListeners.forEach((l) => l());
}

async function fetchToken(): Promise<TokenRequest> {
  const res = await fetch("/api/realtime/token", { cache: "no-store" });
  if (!res.ok) throw new Error(`token ${res.status}`);
  return res.json();
}

export function initRealtime(): Promise<PubSubClient | null> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {
      // Prima cerere spune și dacă timpul real e configurat (404 = nu).
      const res = await fetch("/api/realtime/token", { cache: "no-store" });
      if (!res.ok) {
        setStatus("disabled");
        return null;
      }
      let firstToken: TokenRequest | null = await res.json();
      const { createClient } = await import("@ably/pubsub-device");

      const c = createClient({
        authCallback: (_params, callback) => {
          if (firstToken) {
            const t = firstToken;
            firstToken = null;
            callback(null, t);
            return;
          }
          fetchToken().then(
            (t) => callback(null, t),
            (e) => callback(String(e), null),
          );
        },
        // Nu ne primim înapoi propriile „scrie…".
        echoMessages: false,
      });

      let wasConnected = false;
      c.connection.on((change) => {
        if (change.current === "connected") {
          setStatus("live");
          // După o cădere: lumea a mers mai departe — resincronizăm din DB.
          if (wasConnected) reconnectListeners.forEach((l) => l());
          wasConnected = true;
        } else if (["disconnected", "suspended", "failed", "closed"].includes(change.current)) {
          setStatus("offline");
        }
      });

      client = c;
      return c;
    } catch {
      setStatus("disabled");
      return null;
    }
  })();
  return initPromise;
}

/** Starea conexiunii. `live` = evenimentele vin singure; altfel, polling. */
export function useRealtimeStatus(): RealtimeStatus {
  useEffect(() => {
    void initRealtime();
  }, []);
  return useSyncExternalStore(
    (cb) => {
      statusListeners.add(cb);
      return () => statusListeners.delete(cb);
    },
    () => status,
    () => "connecting",
  );
}

/** Rulează `cb` când conexiunea revine după o cădere. */
export function useRealtimeReconnect(cb: () => void) {
  const ref = useRef(cb);
  useEffect(() => {
    ref.current = cb;
  }, [cb]);
  useEffect(() => {
    const l = () => ref.current();
    reconnectListeners.add(l);
    return () => {
      reconnectListeners.delete(l);
    };
  }, []);
}

/** Token nou (de ex. am intrat într-un canal nou și token-ul vechi nu-l acoperă). */
export async function refreshRealtimeAuth() {
  const c = await initRealtime();
  if (!c) return;
  try {
    await c.auth.authorize();
  } catch {
    /* următoarea reînnoire automată reîncearcă */
  }
}

// Mai multe componente pot asculta același canal; îl detașăm când pleacă ultima.
const channelRefs = new Map<string, number>();

/**
 * Ascultă un canal. `name` = null → nimic. Dacă token-ul nu acoperă încă
 * canalul (conversație nouă), cere un token nou și reîncearcă o dată.
 */
export function useChannel(name: string | null, handler: (msg: InboundMessage) => void) {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!name) return;
    let cancelled = false;
    let cleanup: (() => void) | null = null;

    void initRealtime().then(async (c) => {
      if (!c || cancelled) return;
      const channel = c.channels.get(name);
      const listener = (m: InboundMessage) => handlerRef.current(m);
      try {
        await channel.subscribe(listener);
      } catch {
        try {
          await c.auth.authorize();
          if (cancelled) return;
          await channel.subscribe(listener);
        } catch {
          return;
        }
      }
      channelRefs.set(name, (channelRefs.get(name) ?? 0) + 1);
      cleanup = () => {
        channel.unsubscribe(listener);
        const left = (channelRefs.get(name) ?? 1) - 1;
        if (left <= 0) {
          channelRefs.delete(name);
          void channel.detach().catch(() => {});
        } else {
          channelRefs.set(name, left);
        }
      };
      if (cancelled) cleanup();
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [name]);
}

/** Canalul personal al utilizatorului (lista, badge, clopoțel). */
export function useUserChannel(handler: (msg: InboundMessage) => void) {
  const userId = useClientId();
  useChannel(userId ? userChannel(userId) : null, handler);
}

let clientId: string | null = null;
const clientIdListeners = new Set<() => void>();

/** userId-ul din token (clientId Ably) — ca să știm ce canal personal ascultăm. */
function useClientId(): string | null {
  useEffect(() => {
    void initRealtime().then((c) => {
      if (!c || clientId) return;
      const update = () => {
        const id = c.auth.clientId;
        if (id && id !== clientId) {
          clientId = id;
          clientIdListeners.forEach((l) => l());
        }
      };
      update();
      c.connection.once("connected", update);
    });
  }, []);
  return useSyncExternalStore(
    (cb) => {
      clientIdListeners.add(cb);
      return () => clientIdListeners.delete(cb);
    },
    () => clientId,
    () => null,
  );
}

/** „Scriu…" — publicat pe canalul de typing al conversației (clientId = eu). */
export async function publishTyping(conversationId: string) {
  if (status !== "live" || !client) return;
  try {
    await client.channels.get(typingChannel(conversationId)).publish(TYPING_EVENT, {});
  } catch {
    /* indicatorul e cosmetic */
  }
}
