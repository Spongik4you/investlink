"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { InboundMessage } from "@ably/pubsub-device";

import type { ChatAttachmentDto, ChatMessageDto, ConversationHeader } from "@/lib/messaging/types";
import { convChannel } from "@/lib/realtime/channels";
import { useChannel, useRealtimeReconnect, useRealtimeStatus } from "./realtime-client";
import { announceMessagesRead, usePolling } from "./use-polling";

/**
 * Starea unei conversații deschise: mesaje, antet, „Seen", trimitere.
 *
 *  - Cache per conversație (în memorie): revenirea într-o conversație e instantă,
 *    datele se reîmprospătează în fundal.
 *  - Timp real: mesajele vin pe canalul Ably; polling-ul rămâne doar plasă de
 *    siguranță (60 s). Fără timp real: polling la 4 s, ca înainte.
 *  - Trimitere optimistă cu nonce: mesajul apare imediat, se reîncearcă singur
 *    la erori de rețea, iar o retrimitere nu-l dublează pe server.
 */

export type SendPayload = { body: string; mentionIds: string[]; attachmentIds: string[] };
type LocalState = { status: "sending" | "failed"; error?: string; payload: SendPayload };
export type UiMessage = ChatMessageDto & { local?: LocalState };

type ThreadData = {
  header: ConversationHeader;
  meId: string;
  messages: UiMessage[];
  hasMore: boolean;
  /** Când a citit celălalt (doar privat) — pentru „Seen". */
  otherRead: string | null;
  /** serverTime din ultimul răspuns: de aici cerem editările/ștergerile noi. */
  since: string | null;
};

const cache = new Map<string, ThreadData>();

function compare(a: UiMessage, b: UiMessage) {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

function maxIso(a: string | null, b: string | null) {
  if (!a) return b;
  if (!b) return a;
  return a > b ? a : b;
}

const lastConfirmed = (list: UiMessage[]) => {
  for (let i = list.length - 1; i >= 0; i--) if (!list[i].local) return list[i];
  return undefined;
};
const firstConfirmed = (list: UiMessage[]) => list.find((m) => !m.local);

/**
 * Îmbină mesaje noi/modificate în listă (după id; nonce-ul înlocuiește mesajul
 * optimist). Mesajele mai vechi decât fereastra încărcată se ignoră, cu
 * excepția paginării în sus (`allowOlder`) — altfel ar apărea „găuri".
 * Mesajele încă netrimise rămân la final.
 */
export function mergeMessages(list: UiMessage[], incoming: ChatMessageDto[], allowOlder = false): UiMessage[] {
  if (incoming.length === 0) return list;
  const oldest = firstConfirmed(list);
  const byId = new Map(list.map((m) => [m.id, m]));
  let changed = false;
  for (const m of incoming) {
    const known = byId.has(m.id) || (m.clientNonce !== null && byId.has(`local:${m.clientNonce}`));
    if (!known && !allowOlder && oldest && m.createdAt < oldest.createdAt) continue;
    if (m.clientNonce) byId.delete(`local:${m.clientNonce}`);
    byId.set(m.id, m);
    changed = true;
  }
  if (!changed) return list;
  const all = Array.from(byId.values());
  return [...all.filter((m) => !m.local).sort(compare), ...all.filter((m) => m.local)];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function useThread(conversationId: string, onActivity: () => void) {
  const [data, setData] = useState<ThreadData | null>(() => cache.get(conversationId) ?? null);
  const [error, setError] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const status = useRealtimeStatus();
  const live = status === "live";

  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
    if (data) cache.set(conversationId, data);
  }, [data, conversationId]);

  const update = useCallback((fn: (d: ThreadData) => ThreadData) => {
    setData((prev) => (prev ? fn(prev) : prev));
  }, []);

  // ─── citire ──────────────────────────────────────────────────────

  const readTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRead = useRef(false);

  const markRead = useCallback(() => {
    if (document.visibilityState !== "visible") {
      pendingRead.current = true;
      return;
    }
    pendingRead.current = false;
    if (readTimer.current) clearTimeout(readTimer.current);
    // Mai multe mesaje la rând → o singură cerere.
    readTimer.current = setTimeout(async () => {
      try {
        await fetch(`/api/conversations/${conversationId}/read`, { method: "POST" });
        announceMessagesRead();
        onActivity();
      } catch {
        /* se reîncearcă la următorul mesaj */
      }
    }, 400);
  }, [conversationId, onActivity]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && pendingRead.current) markRead();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      if (readTimer.current) clearTimeout(readTimer.current);
    };
  }, [markRead]);

  // ─── încărcare și sincronizare ───────────────────────────────────

  /** Antet + ultimele 50 de mesaje (prima încărcare sau „resync"). */
  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`);
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d?.error || "Could not load the conversation.");
        return;
      }
      setError(null);
      setData((prev) => {
        const fresh: ThreadData = {
          header: d.header,
          meId: d.meId,
          messages: d.messages,
          hasMore: d.hasMore,
          otherRead: d.otherReadAt ?? null,
          since: d.serverTime ?? null,
        };
        if (!prev) return fresh;
        const locals = prev.messages.filter((m) => m.local);
        const prevNewest = lastConfirmed(prev.messages);
        // Au venit mai multe mesaje decât încape într-o pagină: cache-ul vechi
        // ar lăsa o gaură în istoric, deci îl înlocuim.
        const gap = d.hasMore && prevNewest && d.messages[0] && d.messages[0].createdAt > prevNewest.createdAt;
        if (gap) return { ...fresh, messages: [...d.messages, ...locals] };
        const prevOldest = firstConfirmed(prev.messages);
        const keepOlder = prevOldest && d.messages[0] && prevOldest.createdAt < d.messages[0].createdAt;
        return {
          ...fresh,
          messages: mergeMessages(prev.messages, d.messages),
          hasMore: keepOlder ? prev.hasMore : d.hasMore,
          otherRead: maxIso(prev.otherRead, fresh.otherRead),
          // Păstrăm `since` vechi: sincronizarea următoare prinde editările din cache.
          since: prev.since ?? fresh.since,
        };
      });
      markRead();
    } catch {
      if (!dataRef.current) setError("Could not load the conversation.");
    }
  }, [conversationId, markRead]);

  /** Mesajele noi + editările/ștergerile de la ultimul răspuns. */
  const syncNew = useCallback(async () => {
    const cur = dataRef.current;
    if (!cur) return;
    const qs = new URLSearchParams({ after: lastConfirmed(cur.messages)?.id ?? "" });
    if (cur.since) qs.set("since", cur.since);
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages?${qs}`);
      if (!res.ok) return;
      const d: {
        messages: ChatMessageDto[];
        changed: ChatMessageDto[];
        serverTime: string;
        otherReadAt: string | null;
      } = await res.json();
      update((prev) => ({
        ...prev,
        messages: mergeMessages(prev.messages, [...d.messages, ...d.changed]),
        since: d.serverTime,
        otherRead: maxIso(prev.otherRead, d.otherReadAt),
      }));
      if (d.messages.some((m) => m.sender?.id !== cur.meId)) markRead();
    } catch {
      /* rețea instabilă: următorul ciclu reîncearcă */
    }
  }, [conversationId, update, markRead]);

  useEffect(() => {
    const hadCache = dataRef.current !== null;
    void refresh();
    // Din cache: prindem și editările/ștergerile făcute cât am lipsit.
    if (hadCache) void syncNew();
  }, [refresh, syncNew]);

  usePolling(syncNew, live ? 60_000 : 4_000, data !== null);
  useRealtimeReconnect(() => void syncNew());

  // ─── timp real ───────────────────────────────────────────────────

  const [lastIncoming, setLastIncoming] = useState<{ senderId: string; at: number } | null>(null);

  useChannel(convChannel(conversationId), (m: InboundMessage) => {
    const cur = dataRef.current;
    if (!cur) return;
    if (m.name === "message") {
      const dto = m.data as ChatMessageDto;
      update((prev) => ({ ...prev, messages: mergeMessages(prev.messages, [dto]) }));
      const fromOther = dto.sender && dto.sender.id !== cur.meId;
      if (fromOther && !dto.editedAt && !dto.deleted) {
        setLastIncoming({ senderId: dto.sender!.id, at: Date.now() });
        markRead();
      }
    } else if (m.name === "read") {
      const { userId, at } = m.data as { userId: string; at: string };
      if (userId !== cur.meId) update((prev) => ({ ...prev, otherRead: maxIso(prev.otherRead, at) }));
    } else if (m.name === "resync") {
      void refresh();
    }
  });

  // ─── trimitere ───────────────────────────────────────────────────

  const setLocal = useCallback(
    (nonce: string, local: LocalState | null) => {
      update((prev) => ({
        ...prev,
        messages: local
          ? prev.messages.map((m) => (m.id === `local:${nonce}` ? { ...m, local } : m))
          : prev.messages.filter((m) => m.id !== `local:${nonce}`),
      }));
    },
    [update],
  );

  const deliver = useCallback(
    async (nonce: string, payload: SendPayload) => {
      let lastError = "Message not sent. Check your connection.";
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await fetch(`/api/conversations/${conversationId}/messages`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...payload, clientNonce: nonce }),
          });
          const d = await res.json().catch(() => ({}));
          if (res.ok) {
            update((prev) => ({ ...prev, messages: mergeMessages(prev.messages, [d.message], true) }));
            onActivity();
            return;
          }
          lastError = d?.error || "Message not sent.";
          // Eroare definitivă (fără drept, mesaj invalid): nu are rost să reîncercăm.
          if (res.status < 500 && res.status !== 429) break;
        } catch {
          /* rețea: reîncercăm */
        }
        await sleep(800 * 2 ** attempt);
      }
      setLocal(nonce, { status: "failed", error: lastError, payload });
    },
    [conversationId, update, setLocal, onActivity],
  );

  const send = useCallback(
    (payload: SendPayload, previewAttachments: ChatAttachmentDto[]) => {
      const cur = dataRef.current;
      if (!cur) return;
      const nonce = crypto.randomUUID();
      const me = cur.header.members.find((m) => m.me);
      const local: UiMessage = {
        id: `local:${nonce}`,
        kind: "USER",
        body: payload.body,
        deleted: false,
        createdAt: new Date().toISOString(),
        editedAt: null,
        sender: me ? { id: me.id, name: me.name, initials: me.initials } : null,
        clientNonce: nonce,
        mentions: payload.mentionIds.map((id) => ({
          id,
          name: cur.header.members.find((x) => x.id === id)?.name ?? "",
        })),
        attachments: previewAttachments,
        local: { status: "sending", payload },
      };
      update((prev) => ({ ...prev, messages: [...prev.messages, local] }));
      void deliver(nonce, payload);
    },
    [update, deliver],
  );

  const retry = useCallback(
    (nonce: string) => {
      const m = dataRef.current?.messages.find((x) => x.id === `local:${nonce}`);
      if (!m?.local) return;
      setLocal(nonce, { status: "sending", payload: m.local.payload });
      void deliver(nonce, m.local.payload);
    },
    [setLocal, deliver],
  );

  const discard = useCallback((nonce: string) => setLocal(nonce, null), [setLocal]);

  // ─── editare / ștergere (optimiste, cu revenire la eroare) ───────

  const mutate = useCallback(
    async (id: string, optimistic: (m: UiMessage) => UiMessage, request: () => Promise<Response>, fallbackError: string) => {
      const before = dataRef.current?.messages.find((m) => m.id === id);
      if (!before) return;
      update((prev) => ({ ...prev, messages: prev.messages.map((m) => (m.id === id ? optimistic(m) : m)) }));
      try {
        const res = await request();
        const d = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(d?.error || fallbackError);
        update((prev) => ({ ...prev, messages: mergeMessages(prev.messages, [d.message]) }));
        onActivity();
      } catch (e) {
        update((prev) => ({ ...prev, messages: prev.messages.map((m) => (m.id === id ? before : m)) }));
        throw e instanceof Error ? e : new Error(fallbackError);
      }
    },
    [update, onActivity],
  );

  const edit = useCallback(
    (id: string, body: string) =>
      mutate(
        id,
        (m) => ({ ...m, body, editedAt: new Date().toISOString() }),
        () =>
          fetch(`/api/messages/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ body }),
          }),
        "Could not edit the message.",
      ),
    [mutate],
  );

  const remove = useCallback(
    (id: string) =>
      mutate(
        id,
        (m) => ({ ...m, deleted: true, body: null, attachments: [], mentions: [] }),
        () => fetch(`/api/messages/${id}`, { method: "DELETE" }),
        "Could not delete the message.",
      ),
    [mutate],
  );

  const loadOlder = useCallback(async () => {
    const first = dataRef.current && firstConfirmed(dataRef.current.messages);
    if (!first || loadingOlder) return false;
    setLoadingOlder(true);
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages?before=${first.id}`);
      if (!res.ok) return false;
      const d: { messages: ChatMessageDto[]; hasMore: boolean } = await res.json();
      update((prev) => ({ ...prev, messages: mergeMessages(prev.messages, d.messages, true), hasMore: d.hasMore }));
      return true;
    } catch {
      return false;
    } finally {
      setLoadingOlder(false);
    }
  }, [conversationId, loadingOlder, update]);

  return {
    data,
    error,
    live,
    loadingOlder,
    lastIncoming,
    send,
    retry,
    discard,
    edit,
    remove,
    loadOlder,
  };
}
