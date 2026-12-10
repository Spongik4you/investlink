"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, Loader2, Lock, MessageSquare, Upload as UploadIcon, Users, WifiOff } from "lucide-react";

import { typingChannel } from "@/lib/realtime/channels";
import { Composer } from "./Composer";
import { MessageList } from "./MessageList";
import { publishTyping, useChannel } from "./realtime-client";
import { Avatar, cn, useNow } from "./ui";
import { useThread, type UiMessage } from "./use-thread";
import { useUploads } from "./use-uploads";

const TYPING_TTL_MS = 4_000;
const TYPING_THROTTLE_MS = 2_500;

export function Thread({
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
  const t = useThread(conversationId, onActivity);
  const uploads = useUploads(conversationId);
  const now = useNow(30_000);

  const [showMembers, setShowMembers] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [editBusy, setEditBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  // ─── derulare ────────────────────────────────────────────────────

  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const prependAnchor = useRef<number | null>(null);
  const [atBottom, setAtBottom] = useState(true);
  const [awayAt, setAwayAt] = useState(0);

  const messages = t.data?.messages;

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

  // Când apare primul conținut, mergem jos (și după încărcarea imaginilor).
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onLoad = () => {
      if (stickToBottom.current) el.scrollTop = el.scrollHeight;
    };
    el.addEventListener("load", onLoad, true);
    return () => el.removeEventListener("load", onLoad, true);
  }, [t.data !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  function onScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const bottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    stickToBottom.current = bottom;
    if (bottom !== atBottom) {
      setAtBottom(bottom);
      if (!bottom) setAwayAt(Date.now());
    }
  }

  function jumpToLatest() {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottom.current = true;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }

  const hasNewBelow = !atBottom && t.lastIncoming !== null && t.lastIncoming.at > awayAt;

  async function loadOlder() {
    const el = scrollRef.current;
    prependAnchor.current = el ? el.scrollHeight - el.scrollTop : null;
    const ok = await t.loadOlder();
    if (!ok) prependAnchor.current = null;
  }

  // ─── „scrie…" ────────────────────────────────────────────────────

  const [typing, setTyping] = useState<Record<string, number>>({});
  useChannel(t.live ? typingChannel(conversationId) : null, (m) => {
    if (!m.clientId) return;
    const id = m.clientId;
    setTyping((prev) => ({ ...prev, [id]: Date.now() + TYPING_TTL_MS }));
  });
  useEffect(() => {
    const expiries = Object.values(typing);
    if (expiries.length === 0) return;
    const timer = setTimeout(
      () => {
        const at = Date.now();
        setTyping((prev) => Object.fromEntries(Object.entries(prev).filter(([, exp]) => exp > at)));
      },
      Math.max(50, Math.min(...expiries) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [typing]);

  const lastTypingSent = useRef(0);
  const onTyping = useCallback(() => {
    const at = Date.now();
    if (at - lastTypingSent.current < TYPING_THROTTLE_MS) return;
    lastTypingSent.current = at;
    void publishTyping(conversationId);
  }, [conversationId]);

  // ─── acțiuni ─────────────────────────────────────────────────────

  async function saveEdit() {
    const body = editDraft.trim();
    if (!editingId || editBusy) return;
    setEditBusy(true);
    setActionError(null);
    try {
      await t.edit(editingId, body);
      setEditingId(null);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not edit the message.");
    } finally {
      setEditBusy(false);
    }
  }

  async function deleteMessage(id: string) {
    if (!window.confirm("Delete this message? Others will see “Message deleted”.")) return;
    setActionError(null);
    try {
      await t.remove(id);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not delete the message.");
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
      setActionError("Could not open a private conversation with this person.");
    }
  }

  // ─── randare ─────────────────────────────────────────────────────

  if (!t.data) {
    if (t.error) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-[13px] text-danger">{t.error}</p>
          <button onClick={onBack} className="text-[12.5px] font-semibold text-accent hover:underline">
            Back to conversations
          </button>
        </div>
      );
    }
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-ink-4" />
      </div>
    );
  }

  const { header, meId, otherRead, hasMore } = t.data;
  const isDirect = header.type === "DIRECT";
  const canAttach = header.attachmentsEnabled && !header.readOnly;
  const typingNames = Object.keys(typing)
    .filter((id) => id !== meId)
    .map((id) => header.members.find((m) => m.id === id)?.name.split(" ")[0])
    .filter((n): n is string => Boolean(n));

  return (
    <div
      className="relative flex min-h-0 flex-1 flex-col"
      onDragOver={(e) => {
        if (!canAttach || !e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        if (!dragging) setDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        setDragging(false);
      }}
      onDrop={(e) => {
        if (!canAttach) return;
        e.preventDefault();
        setDragging(false);
        uploads.addFiles(Array.from(e.dataTransfer.files));
      }}
    >
      {dragging && (
        <div className="pointer-events-none absolute inset-2 z-30 flex flex-col items-center justify-center gap-2 rounded-[12px] border-2 border-dashed border-accent bg-accent-soft/90 text-[13px] font-semibold text-accent">
          <UploadIcon className="h-6 w-6" />
          Drop files to attach
        </div>
      )}

      {/* Antet */}
      <div className="relative flex items-center gap-2 border-b border-line-soft px-3 py-2 md:gap-3 md:px-4 md:py-[10px]">
        <button onClick={onBack} className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] text-ink-3 hover:bg-fill hover:text-ink md:hidden" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <Avatar text={header.members.find((m) => !m.me)?.initials ?? "?"} channel={!isDirect} size={34} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-bold text-ink">{header.title}</div>
          <div className="truncate text-[11.5px] text-ink-4">
            {typingNames.length > 0 ? (
              <span className="text-accent">
                {typingNames.length === 1 ? `${typingNames[0]} is typing…` : `${typingNames.join(", ")} are typing…`}
              </span>
            ) : (
              header.subtitle
            )}
          </div>
        </div>
        {!t.live && t.data && (
          <span
            className="hidden items-center gap-1 text-[10.5px] text-ink-4 sm:flex"
            title="Live updates are unavailable; checking for new messages every few seconds."
          >
            <WifiOff className="h-3 w-3" />
          </span>
        )}
        {!isDirect && (
          <button
            onClick={() => setShowMembers((s) => !s)}
            className="flex items-center gap-[6px] rounded-[9px] border border-line px-[10px] py-[6px] text-[12px] font-semibold text-ink-2 hover:bg-fill"
          >
            <Users className="h-[14px] w-[14px]" />
            {header.members.length}
          </button>
        )}

        {showMembers && (
          <div className="absolute right-3 top-[52px] z-20 w-[min(280px,calc(100%-24px))] overflow-hidden rounded-card border border-line bg-surface shadow-xl">
            <div className="border-b border-line-soft px-4 py-[10px] text-[12.5px] font-bold text-ink">Members</div>
            <div className="max-h-[320px] overflow-y-auto py-1">
              {header.members.map((m) => (
                <div key={m.id} className="flex items-center gap-3 px-4 py-2">
                  <Avatar text={m.initials} size={30} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-semibold text-ink">
                      {m.name} {m.me && <span className="font-normal text-ink-4">(you)</span>}
                    </div>
                    <div className="truncate text-[11px] text-ink-4">{m.subtitle}</div>
                  </div>
                  {m.canDirect && (
                    <button
                      onClick={() => openDirect(m.id)}
                      className="rounded-[6px] p-[6px] text-ink-3 hover:bg-accent-soft hover:text-accent"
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
      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="h-full overflow-y-auto px-3 py-3 md:px-4 md:py-4"
          onClick={() => setShowMembers(false)}
        >
          {hasMore && (
            <div className="mb-3 flex justify-center">
              <button
                onClick={() => void loadOlder()}
                disabled={t.loadingOlder}
                className="flex items-center gap-2 rounded-full border border-line px-3 py-1 text-[11.5px] font-semibold text-ink-3 hover:bg-fill disabled:opacity-50"
              >
                {t.loadingOlder && <Loader2 className="h-3 w-3 animate-spin" />}
                Load older messages
              </button>
            </div>
          )}
          {t.data.messages.length === 0 ? (
            <div className="flex h-full items-center justify-center text-[12.5px] text-ink-4">No messages yet. Say hello 👋</div>
          ) : (
            <MessageList
              messages={t.data.messages}
              meId={meId}
              showNames={!isDirect}
              canModify={!header.readOnly}
              now={now}
              receipts={isDirect}
              otherRead={otherRead}
              editing={{
                id: editingId,
                draft: editDraft,
                busy: editBusy,
                start: (m: UiMessage) => {
                  setEditingId(m.id);
                  setEditDraft(m.body ?? "");
                },
                change: setEditDraft,
                save: () => void saveEdit(),
                cancel: () => setEditingId(null),
              }}
              onDelete={(id) => void deleteMessage(id)}
              onRetry={t.retry}
              onDiscard={t.discard}
            />
          )}
        </div>
        {!atBottom && (
          <button
            onClick={jumpToLatest}
            className={cn(
              "absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border px-3 py-[5px] text-[11.5px] font-semibold shadow-md transition",
              hasNewBelow ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink-2",
            )}
          >
            <ArrowDown className="h-3 w-3" />
            {hasNewBelow ? "New messages" : "Latest"}
          </button>
        )}
      </div>

      {actionError && (
        <div className="border-t border-line-soft px-4 pt-2 text-[12px] text-danger">{actionError}</div>
      )}

      {/* Câmpul de scriere sau bara de doar-citire */}
      {header.readOnly ? (
        <div className="flex items-center gap-2 border-t border-line-soft bg-fill px-4 py-3 text-[12.5px] text-ink-3">
          <Lock className="h-4 w-4 shrink-0" />
          {header.readOnlyReason}
        </div>
      ) : (
        <Composer
          key={conversationId}
          placeholder={isDirect ? `Message ${header.title}` : `Message #${header.title.toLowerCase()}`}
          members={header.members}
          mentionable={!isDirect}
          attachmentsEnabled={canAttach}
          uploads={uploads}
          onTyping={onTyping}
          onSend={(payload, previews) => {
            stickToBottom.current = true;
            t.send(payload, previews);
          }}
        />
      )}
    </div>
  );
}
