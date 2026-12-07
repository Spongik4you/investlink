"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Hash, Loader2, Lock, MessageSquare, Pencil, SendHorizontal, Trash2, Users } from "lucide-react";

import { EDIT_WINDOW_MS } from "@/lib/messaging/constants";
import type { ChatMessageDto, ConversationHeader, ConversationListItem } from "@/lib/messaging/types";
import { announceMessagesRead, usePolling } from "./use-polling";

// ─── utilitare de afișare ────────────────────────────────────────────

function cn(...c: Array<string | false | null | undefined>) {
  return c.filter(Boolean).join(" ");
}

function shortTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  }
  const diffDays = (now.getTime() - d.getTime()) / 86_400_000;
  if (diffDays < 7) return d.toLocaleDateString("en-US", { weekday: "short" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function clockTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

function Avatar({ text, channel, size = 36 }: { text: string; channel?: boolean; size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full text-[12px] font-bold",
        channel ? "rounded-[9px] bg-[#EFF4FF] text-[#2563EB]" : "bg-[linear-gradient(135deg,#60a5fa,#2563EB)] text-white",
      )}
    >
      {channel ? <Hash className="h-4 w-4" /> : text}
    </div>
  );
}

// ─── pagina ──────────────────────────────────────────────────────────

/** Ordinea canalelor sub fiecare startup. */
const CHANNEL_ORDER: Record<ConversationListItem["type"], number> = {
  STARTUP_GENERAL: 0,
  STARTUP_EXPERTS: 1,
  STARTUP_INVESTORS: 2,
  DIRECT: 3,
};

const ROLE_EMPTY_HINT: Record<string, string> = {
  startup:
    "Conversations appear when an expert joins your team or an investor's interest is accepted.",
  expert: "Conversations appear when a startup collaboration starts.",
  investor: "Conversations appear when a startup accepts your interest, or you accept theirs.",
};

export function MessagesPageContent({ role }: { role: "startup" | "expert" | "investor" }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("c");

  const [conversations, setConversations] = useState<ConversationListItem[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    try {
      const res = await fetch("/api/conversations");
      if (!res.ok) throw new Error();
      const data = await res.json();
      setConversations(data.conversations);
      setListError(null);
    } catch {
      setListError("Could not load conversations.");
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);
  usePolling(loadList, 30_000);

  const select = useCallback(
    (id: string | null) => {
      router.replace(id ? `${pathname}?c=${id}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  // Fără selecție pe desktop: deschide automat cea mai recentă conversație.
  useEffect(() => {
    if (selectedId || !conversations?.length) return;
    if (window.matchMedia("(min-width: 768px)").matches) select(conversations[0].id);
  }, [selectedId, conversations, select]);

  return (
    <div className="flex h-[calc(100vh-60px-56px)] min-h-[480px] overflow-hidden rounded-[12px] border border-[#E8EBF0] bg-white">
      {/* Lista */}
      <aside
        className={cn(
          "w-full shrink-0 flex-col border-r border-[#F1F3F5] md:flex md:w-[300px]",
          selectedId ? "hidden" : "flex",
        )}
      >
        <div className="border-b border-[#F1F3F5] px-4 py-[14px] text-[14px] font-bold text-[#111827]">
          Conversations
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations === null && !listError ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-[#9CA3AF]" />
            </div>
          ) : listError ? (
            <div className="px-4 py-8 text-center text-[12.5px] text-[#DC2626]">{listError}</div>
          ) : conversations!.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <MessageSquare className="mx-auto h-8 w-8 text-[#D1D5DB]" />
              <p className="mt-3 text-[13px] font-semibold text-[#374151]">No conversations yet</p>
              <p className="mt-1 text-[12px] leading-relaxed text-[#9CA3AF]">{ROLE_EMPTY_HINT[role]}</p>
            </div>
          ) : (
            <ConversationList items={conversations!} selectedId={selectedId} onSelect={select} />
          )}
        </div>
      </aside>

      {/* Firul */}
      <section className={cn("min-w-0 flex-1 flex-col", selectedId ? "flex" : "hidden md:flex")}>
        {selectedId ? (
          <Thread
            key={selectedId}
            conversationId={selectedId}
            onBack={() => select(null)}
            onActivity={loadList}
            onOpenConversation={select}
          />
        ) : (
          <div className="flex flex-1 items-center justify-center text-[13px] text-[#9CA3AF]">
            Select a conversation
          </div>
        )}
      </section>
    </div>
  );
}

// ─── lista ───────────────────────────────────────────────────────────

function ConversationList({
  items,
  selectedId,
  onSelect,
}: {
  items: ConversationListItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  // Grupare: un grup per startup (în ordinea activității), apoi conversațiile private.
  const groups = useMemo(() => {
    const byStartup = new Map<string, { name: string; items: ConversationListItem[] }>();
    const direct: ConversationListItem[] = [];
    for (const c of items) {
      if (!c.startup) {
        direct.push(c);
        continue;
      }
      const g = byStartup.get(c.startup.id) ?? { name: c.startup.name, items: [] };
      g.items.push(c);
      byStartup.set(c.startup.id, g);
    }
    // În cadrul unui startup: General înaintea Experts, stabil.
    for (const g of byStartup.values()) {
      g.items.sort((a, b) => CHANNEL_ORDER[a.type] - CHANNEL_ORDER[b.type]);
    }
    return { startups: Array.from(byStartup.values()), direct };
  }, [items]);

  return (
    <div className="py-1">
      {groups.startups.map((g) => (
        <div key={g.name + g.items[0].id}>
          <div className="px-4 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9CA3AF]">
            {g.name}
          </div>
          {g.items.map((c) => (
            <ConversationRow key={c.id} c={c} active={c.id === selectedId} onClick={() => onSelect(c.id)} />
          ))}
        </div>
      ))}
      {groups.direct.length > 0 && (
        <div>
          <div className="px-4 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9CA3AF]">
            Direct messages
          </div>
          {groups.direct.map((c) => (
            <ConversationRow key={c.id} c={c} active={c.id === selectedId} onClick={() => onSelect(c.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function ConversationRow({ c, active, onClick }: { c: ConversationListItem; active: boolean; onClick: () => void }) {
  const preview = c.lastMessage
    ? c.lastMessage.system
      ? c.lastMessage.body
      : c.type !== "DIRECT" && c.lastMessage.senderName
        ? `${c.lastMessage.senderName.split(" ")[0]}: ${c.lastMessage.body}`
        : c.lastMessage.body
    : "No messages yet";

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 px-4 py-[10px] text-left transition",
        active ? "bg-[#EFF4FF]" : "hover:bg-[#F9FAFB]",
      )}
    >
      <Avatar text={c.initials} channel={c.type !== "DIRECT"} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={cn("truncate text-[13px] text-[#111827]", c.unread > 0 ? "font-bold" : "font-semibold")}>
            {c.title}
          </span>
          {c.left && <Lock className="h-3 w-3 shrink-0 text-[#9CA3AF]" aria-label="Read-only" />}
          {c.lastMessage && (
            <span className="ml-auto shrink-0 text-[10.5px] text-[#9CA3AF]">{shortTime(c.lastMessage.at)}</span>
          )}
        </span>
        <span className="mt-[2px] flex items-center gap-2">
          <span className={cn("truncate text-[12px]", c.unread > 0 ? "text-[#374151]" : "text-[#9CA3AF]")}>
            {preview}
          </span>
          {c.unread > 0 && (
            <span className="ml-auto flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-[#2563EB] px-[5px] text-[10.5px] font-bold text-white">
              {c.unread > 99 ? "99+" : c.unread}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}

// ─── firul de mesaje ─────────────────────────────────────────────────

function Thread({
  conversationId,
  onBack,
  onActivity,
  onOpenConversation,
}: {
  conversationId: string;
  onBack: () => void;
  onActivity: () => void;
  onOpenConversation: (id: string) => void;
}) {
  const [header, setHeader] = useState<ConversationHeader | null>(null);
  const [meId, setMeId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [showMembers, setShowMembers] = useState(false);
  /** Când a citit celălalt (doar conversații private) — pentru „Seen". */
  const [otherRead, setOtherRead] = useState<string | null>(null);
  /** Ceasul folosit pentru fereastra de editare; actualizat la fiecare încărcare/poll. */
  const [clock, setClock] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [editBusy, setEditBusy] = useState(false);
  /** serverTime din ultimul răspuns: de aici cerem editările/ștergerile noi. */
  const sinceRef = useRef<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const prependAnchor = useRef<number | null>(null);
  const messagesRef = useRef<ChatMessageDto[]>([]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const markRead = useCallback(async () => {
    try {
      await fetch(`/api/conversations/${conversationId}/read`, { method: "POST" });
      announceMessagesRead();
      onActivity();
    } catch {
      /* ignorăm: se reîncearcă la următorul mesaj */
    }
  }, [conversationId, onActivity]);

  // Încărcarea inițială.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/conversations/${conversationId}/messages`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || "Could not load the conversation.");
        if (cancelled) return;
        setHeader(data.header);
        setMeId(data.meId);
        setMessages(data.messages);
        setHasMore(data.hasMore);
        setOtherRead(data.otherReadAt ?? null);
        setClock(Date.now());
        sinceRef.current = data.serverTime ?? null;
        stickToBottom.current = true;
        void markRead();
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load the conversation.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [conversationId, markRead]);

  // Polling: mesaje noi + editări/ștergeri + „Seen".
  const pollNew = useCallback(async () => {
    const last = messagesRef.current[messagesRef.current.length - 1];
    const qs = new URLSearchParams({ after: last?.id ?? "" });
    if (sinceRef.current) qs.set("since", sinceRef.current);
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages?${qs}`);
      if (!res.ok) return;
      const data: {
        messages: ChatMessageDto[];
        changed: ChatMessageDto[];
        serverTime: string;
        otherReadAt: string | null;
      } = await res.json();
      sinceRef.current = data.serverTime;
      setOtherRead(data.otherReadAt);
      setClock(Date.now());
      if (!data.messages.length && !data.changed.length) return;

      const el = scrollRef.current;
      stickToBottom.current = !el || el.scrollHeight - el.scrollTop - el.clientHeight < 120;
      const changed = new Map(data.changed.map((m) => [m.id, m]));
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        return [
          ...prev.map((m) => changed.get(m.id) ?? m),
          ...data.messages.filter((m) => !seen.has(m.id)),
        ];
      });
      if (data.messages.some((m) => m.sender?.id !== meId)) void markRead();
    } catch {
      /* rețea instabilă: următorul ciclu reîncearcă */
    }
  }, [conversationId, meId, markRead]);
  usePolling(pollNew, 4_000, !loading && !error);

  // Scroll: la fund la mesaje noi (dacă eram deja jos), sau păstrează poziția la paginare în sus.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (prependAnchor.current !== null) {
      el.scrollTop = el.scrollHeight - prependAnchor.current;
      prependAnchor.current = null;
    } else if (stickToBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  async function loadOlder() {
    const first = messages[0];
    if (!first || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages?before=${first.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error();
      const el = scrollRef.current;
      prependAnchor.current = el ? el.scrollHeight - el.scrollTop : null;
      setMessages((prev) => [...data.messages, ...prev]);
      setHasMore(data.hasMore);
    } catch {
      /* butonul rămâne, se poate reîncerca */
    } finally {
      setLoadingOlder(false);
    }
  }

  async function send() {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setSendError(null);
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Message not sent.");
      stickToBottom.current = true;
      setMessages((prev) => (prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message]));
      setDraft("");
      onActivity();
    } catch (e) {
      setSendError(e instanceof Error ? e.message : "Message not sent.");
    } finally {
      setSending(false);
    }
  }

  function replaceMessage(m: ChatMessageDto) {
    setMessages((prev) => prev.map((x) => (x.id === m.id ? m : x)));
  }

  async function saveEdit() {
    const body = editDraft.trim();
    if (!editingId || !body || editBusy) return;
    setEditBusy(true);
    setSendError(null);
    try {
      const res = await fetch(`/api/messages/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Could not edit the message.");
      replaceMessage(data.message);
      setEditingId(null);
      onActivity();
    } catch (e) {
      setSendError(e instanceof Error ? e.message : "Could not edit the message.");
    } finally {
      setEditBusy(false);
    }
  }

  async function deleteMessage(id: string) {
    if (!window.confirm("Delete this message? Others will see “Message deleted”.")) return;
    setSendError(null);
    try {
      const res = await fetch(`/api/messages/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Could not delete the message.");
      replaceMessage(data.message);
      onActivity();
    } catch (e) {
      setSendError(e instanceof Error ? e.message : "Could not delete the message.");
    }
  }

  async function openDirect(otherUserId: string) {
    setShowMembers(false);
    try {
      const res = await fetch("/api/conversations/direct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otherUserId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error);
      onActivity();
      onOpenConversation(data.id);
    } catch {
      setSendError("Could not open a private conversation with this person.");
    }
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-[#9CA3AF]" />
      </div>
    );
  }
  if (error || !header) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-[13px] text-[#DC2626]">{error ?? "Conversation not found."}</p>
        <button onClick={onBack} className="text-[12.5px] font-semibold text-[#2563EB] hover:underline">
          Back to conversations
        </button>
      </div>
    );
  }

  const isDirect = header.type === "DIRECT";

  return (
    <>
      {/* Antet */}
      <div className="relative flex items-center gap-3 border-b border-[#F1F3F5] px-4 py-[10px]">
        <button onClick={onBack} className="text-[#6B7280] hover:text-[#111827] md:hidden" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <Avatar
          text={header.members.find((m) => !m.me)?.initials ?? "?"}
          channel={!isDirect}
          size={34}
        />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-bold text-[#111827]">{header.title}</div>
          <div className="truncate text-[11.5px] text-[#9CA3AF]">{header.subtitle}</div>
        </div>
        {!isDirect && (
          <button
            onClick={() => setShowMembers((s) => !s)}
            className="flex items-center gap-[6px] rounded-[7px] border border-[#E5E7EB] px-[10px] py-[6px] text-[12px] font-semibold text-[#4B5563] hover:bg-[#F9FAFB]"
          >
            <Users className="h-[14px] w-[14px]" />
            {header.members.length}
          </button>
        )}

        {showMembers && (
          <div className="absolute right-4 top-[52px] z-20 w-[280px] overflow-hidden rounded-[10px] border border-[#E5E7EB] bg-white shadow-xl">
            <div className="border-b border-[#F1F3F5] px-4 py-[10px] text-[12.5px] font-bold text-[#111827]">
              Members
            </div>
            <div className="max-h-[320px] overflow-y-auto py-1">
              {header.members.map((m) => (
                <div key={m.id} className="flex items-center gap-3 px-4 py-2">
                  <Avatar text={m.initials} size={30} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-semibold text-[#111827]">
                      {m.name} {m.me && <span className="font-normal text-[#9CA3AF]">(you)</span>}
                    </div>
                    <div className="truncate text-[11px] text-[#9CA3AF]">{m.subtitle}</div>
                  </div>
                  {m.canDirect && (
                    <button
                      onClick={() => openDirect(m.id)}
                      className="rounded-[6px] p-[6px] text-[#6B7280] hover:bg-[#EFF4FF] hover:text-[#2563EB]"
                      title={`Message ${m.name}`}
                    >
                      <MessageSquare className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mesaje */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4" onClick={() => setShowMembers(false)}>
        {hasMore && (
          <div className="mb-3 flex justify-center">
            <button
              onClick={loadOlder}
              disabled={loadingOlder}
              className="flex items-center gap-2 rounded-full border border-[#E5E7EB] px-3 py-1 text-[11.5px] font-semibold text-[#6B7280] hover:bg-[#F9FAFB] disabled:opacity-50"
            >
              {loadingOlder && <Loader2 className="h-3 w-3 animate-spin" />}
              Load older messages
            </button>
          </div>
        )}
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-[12.5px] text-[#9CA3AF]">
            No messages yet. Say hello 👋
          </div>
        ) : (
          <MessageList
            messages={messages}
            meId={meId}
            showNames={!isDirect}
            canModify={!header.readOnly}
            clock={clock}
            otherRead={isDirect ? otherRead : null}
            editing={{
              id: editingId,
              draft: editDraft,
              busy: editBusy,
              start: (m) => {
                setEditingId(m.id);
                setEditDraft(m.body ?? "");
              },
              change: setEditDraft,
              save: () => void saveEdit(),
              cancel: () => setEditingId(null),
            }}
            onDelete={(id) => void deleteMessage(id)}
          />
        )}
      </div>

      {/* Câmpul de scriere sau bara de doar-citire */}
      {header.readOnly ? (
        <div className="flex items-center gap-2 border-t border-[#F1F3F5] bg-[#F9FAFB] px-4 py-3 text-[12.5px] text-[#6B7280]">
          <Lock className="h-4 w-4 shrink-0" />
          {header.readOnlyReason}
        </div>
      ) : (
        <div className="border-t border-[#F1F3F5] px-4 py-3">
          {sendError && <div className="mb-2 text-[12px] text-[#DC2626]">{sendError}</div>}
          <div className="flex items-end gap-2">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void send();
                }
              }}
              rows={1}
              maxLength={4000}
              placeholder={isDirect ? `Message ${header.title}` : `Message #${header.title.toLowerCase()}`}
              className="max-h-[140px] min-h-[40px] flex-1 resize-none rounded-[9px] border border-[#D1D5DB] px-3 py-[9px] text-[13px] leading-snug outline-none focus:border-[#2563EB] [field-sizing:content]"
            />
            <button
              onClick={() => void send()}
              disabled={!draft.trim() || sending}
              className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[9px] bg-[#2563EB] text-white transition hover:bg-[#1d4ed8] disabled:opacity-40"
              aria-label="Send"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizontal className="h-4 w-4" />}
            </button>
          </div>
          <div className="mt-1 text-[10.5px] text-[#9CA3AF]">Enter to send · Shift+Enter for a new line</div>
        </div>
      )}
    </>
  );
}

type EditingState = {
  id: string | null;
  draft: string;
  busy: boolean;
  start: (m: ChatMessageDto) => void;
  change: (v: string) => void;
  save: () => void;
  cancel: () => void;
};

function MessageList({
  messages,
  meId,
  showNames,
  canModify,
  clock,
  otherRead,
  editing,
  onDelete,
}: {
  messages: ChatMessageDto[];
  meId: string | null;
  showNames: boolean;
  canModify: boolean;
  clock: number;
  /** Doar în conversații private: când a citit celălalt. */
  otherRead: string | null;
  editing: EditingState;
  onDelete: (id: string) => void;
}) {
  // Ultimul mesaj al meu, neșters — sub el afișăm „Sent" / „Seen" (doar privat).
  let lastMineId: string | null = null;
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.kind === "USER" && m.sender?.id === meId && !m.deleted) {
      lastMineId = m.id;
      break;
    }
    // Dacă celălalt a scris după mine, indicatorul nu mai are sens.
    if (m.kind === "USER" && m.sender?.id !== meId) break;
  }

  return (
    <div className="space-y-[2px]">
      {messages.map((m, i) => {
        const prev = messages[i - 1];
        const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
        // Grupăm mesajele consecutive ale aceleiași persoane, la mai puțin de 5 minute.
        const grouped =
          !newDay &&
          prev &&
          prev.kind === "USER" &&
          m.kind === "USER" &&
          prev.sender?.id === m.sender?.id &&
          new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() < 5 * 60_000;

        const dayHeader = newDay ? (
          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#F1F3F5]" />
            <span className="text-[11px] font-semibold text-[#9CA3AF]">{dayLabel(m.createdAt)}</span>
            <div className="h-px flex-1 bg-[#F1F3F5]" />
          </div>
        ) : null;

        if (m.kind === "SYSTEM") {
          return (
            <div key={m.id}>
              {dayHeader}
              <div className="my-2 text-center text-[11.5px] text-[#9CA3AF]">
                {m.body} · {clockTime(m.createdAt)}
              </div>
            </div>
          );
        }

        const mine = m.sender?.id === meId;
        const isEditing = editing.id === m.id;
        const modifiable =
          mine && canModify && !m.deleted && clock > 0 && clock - new Date(m.createdAt).getTime() < EDIT_WINDOW_MS;
        const seen = otherRead !== null && new Date(otherRead).getTime() >= new Date(m.createdAt).getTime();

        return (
          <div key={m.id}>
            {dayHeader}
            <div className={cn("group flex gap-2", mine ? "justify-end" : "justify-start", grouped ? "mt-[2px]" : "mt-3")}>
              {!mine && (
                <div className="w-[30px] shrink-0">
                  {!grouped && <Avatar text={m.sender?.initials ?? "?"} size={30} />}
                </div>
              )}
              <div className={cn("flex max-w-[75%] flex-col", mine ? "items-end" : "items-start", isEditing && "w-[75%]")}>
                {!grouped && (
                  <div className="mb-[3px] flex items-baseline gap-2 text-[11px]">
                    {!mine && showNames && (
                      <span className="font-semibold text-[#374151]">{m.sender?.name ?? "Former member"}</span>
                    )}
                    <span className="text-[#9CA3AF]">{clockTime(m.createdAt)}</span>
                  </div>
                )}

                {isEditing ? (
                  <div className="w-full">
                    <textarea
                      autoFocus
                      value={editing.draft}
                      onChange={(e) => editing.change(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          editing.save();
                        } else if (e.key === "Escape") {
                          editing.cancel();
                        }
                      }}
                      maxLength={4000}
                      className="min-h-[60px] w-full resize-y rounded-[10px] border border-[#2563EB] px-3 py-2 text-[13px] leading-relaxed outline-none"
                    />
                    <div className="mt-1 flex items-center justify-end gap-2 text-[11.5px]">
                      <span className="mr-auto text-[#9CA3AF]">Enter to save · Esc to cancel</span>
                      <button onClick={editing.cancel} className="font-semibold text-[#6B7280] hover:underline">
                        Cancel
                      </button>
                      <button
                        onClick={editing.save}
                        disabled={editing.busy || !editing.draft.trim()}
                        className="flex items-center gap-1 rounded-[6px] bg-[#2563EB] px-2 py-[3px] font-semibold text-white disabled:opacity-50"
                      >
                        {editing.busy && <Loader2 className="h-3 w-3 animate-spin" />}
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className={cn("flex items-center gap-1", mine ? "flex-row-reverse" : "flex-row")}>
                    <div
                      className={cn(
                        "whitespace-pre-wrap break-words rounded-[12px] px-3 py-2 text-[13px] leading-relaxed",
                        m.deleted
                          ? "border border-dashed border-[#E5E7EB] italic text-[#9CA3AF]"
                          : mine
                            ? "bg-[#2563EB] text-white"
                            : "bg-[#F3F4F6] text-[#111827]",
                      )}
                    >
                      {m.deleted ? "Message deleted" : m.body}
                    </div>
                    {modifiable && (
                      <div className="flex shrink-0 gap-[2px] opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                        <button
                          onClick={() => editing.start(m)}
                          className="rounded-[6px] p-[5px] text-[#9CA3AF] hover:bg-[#F3F4F6] hover:text-[#2563EB]"
                          title="Edit (within 15 minutes)"
                          aria-label="Edit message"
                        >
                          <Pencil className="h-[13px] w-[13px]" />
                        </button>
                        <button
                          onClick={() => onDelete(m.id)}
                          className="rounded-[6px] p-[5px] text-[#9CA3AF] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                          title="Delete (within 15 minutes)"
                          aria-label="Delete message"
                        >
                          <Trash2 className="h-[13px] w-[13px]" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {!isEditing && (m.editedAt && !m.deleted || (otherRead !== null && m.id === lastMineId)) && (
                  <div className="mt-[2px] flex gap-2 text-[10.5px] text-[#9CA3AF]">
                    {m.editedAt && !m.deleted && <span>edited</span>}
                    {otherRead !== null && m.id === lastMineId && (
                      <span className={seen ? "font-semibold text-[#2563EB]" : ""}>{seen ? "Seen" : "Sent"}</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
