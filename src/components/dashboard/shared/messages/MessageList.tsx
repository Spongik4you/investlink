"use client";

import { Fragment, type ReactNode } from "react";
import { AlertCircle, Download, FileText, Loader2, Pencil, Trash2 } from "lucide-react";

import { ATTACHMENT_TYPES, EDIT_WINDOW_MS, MAX_MESSAGE_LENGTH, formatBytes } from "@/lib/messaging/constants";
import type { ChatAttachmentDto } from "@/lib/messaging/types";
import { Avatar, clockTime, cn, dayLabel } from "./ui";
import type { UiMessage } from "./use-thread";

export type EditingState = {
  id: string | null;
  draft: string;
  busy: boolean;
  start: (m: UiMessage) => void;
  change: (v: string) => void;
  save: () => void;
  cancel: () => void;
};

const URL_RE = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g;

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Linkuri http(s) clicabile într-o bucată de text. */
function linkify(text: string, mine: boolean, keyPrefix: string): ReactNode[] {
  return text.split(URL_RE).map((part, i) =>
    i % 2 === 1 ? (
      <a
        key={`${keyPrefix}-l${i}`}
        href={part}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className={cn("underline underline-offset-2 break-all", mine ? "text-white" : "text-[#2563EB]")}
      >
        {part}
      </a>
    ) : (
      <Fragment key={`${keyPrefix}-t${i}`}>{part}</Fragment>
    ),
  );
}

/** Textul mesajului: mențiunile evidențiate (mai puternic dacă ești tu), linkurile clicabile. */
function MessageBody({ m, meId, mine }: { m: UiMessage; meId: string; mine: boolean }) {
  const body = m.body ?? "";
  if (m.mentions.length === 0) return <>{linkify(body, mine, "b")}</>;

  const byToken = new Map(m.mentions.filter((x) => x.name).map((x) => [`@${x.name}`, x.id]));
  const tokens = Array.from(byToken.keys()).sort((a, b) => b.length - a.length).map(escapeRe);
  if (tokens.length === 0) return <>{linkify(body, mine, "b")}</>;
  const parts = body.split(new RegExp(`(${tokens.join("|")})`, "g"));
  return (
    <>
      {parts.map((part, i) => {
        const id = byToken.get(part);
        if (!id) return <Fragment key={i}>{linkify(part, mine, String(i))}</Fragment>;
        return (
          <span
            key={i}
            className={cn(
              "rounded-[4px] px-[2px] font-semibold",
              mine ? "bg-white/20" : id === meId ? "bg-[#FEF3C7] text-[#92400E]" : "bg-[#DBEAFE] text-[#1D4ED8]",
            )}
          >
            {part}
          </span>
        );
      })}
    </>
  );
}

function Attachments({ items, mine, pending }: { items: ChatAttachmentDto[]; mine: boolean; pending: boolean }) {
  const images = items.filter((a) => a.isImage);
  const files = items.filter((a) => !a.isImage);
  // Previzualizările locale (blob:) se afișează direct; cele de pe server cer varianta inline.
  const imgSrc = (a: ChatAttachmentDto) => (a.url.startsWith("blob:") ? a.url : `${a.url}?inline=1`);
  return (
    <div className={cn("flex flex-col gap-1", mine ? "items-end" : "items-start", pending && "opacity-70")}>
      {images.length > 0 && (
        <div className={cn("grid gap-1", images.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
          {images.map((a) => (
            <a
              key={a.id}
              href={pending ? undefined : imgSrc(a)}
              target="_blank"
              rel="noopener noreferrer"
              className="block overflow-hidden rounded-[10px] border border-[#E5E7EB] bg-[#F9FAFB]"
              title={a.name}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imgSrc(a)}
                alt={a.name}
                loading="lazy"
                className={cn("block object-cover", images.length > 1 ? "h-[120px] w-[120px]" : "max-h-[260px] max-w-full")}
              />
            </a>
          ))}
        </div>
      )}
      {files.map((a) => (
        <a
          key={a.id}
          href={pending ? undefined : a.url}
          className="flex w-[240px] max-w-full items-center gap-3 rounded-[10px] border border-[#E5E7EB] bg-white px-3 py-2 text-left transition hover:border-[#BFDBFE] hover:bg-[#F8FAFF]"
          title={`Download ${a.name}`}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#EFF4FF] text-[#2563EB]">
            <FileText className="h-[18px] w-[18px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] font-semibold text-[#111827]">{a.name}</span>
            <span className="block text-[11px] text-[#9CA3AF]">
              {formatBytes(a.size)} · {ATTACHMENT_TYPES[a.contentType]?.label ?? "File"}
            </span>
          </span>
          {!pending && <Download className="h-4 w-4 shrink-0 text-[#9CA3AF]" />}
        </a>
      ))}
    </div>
  );
}

export function MessageList({
  messages,
  meId,
  showNames,
  canModify,
  now,
  receipts,
  otherRead,
  editing,
  onDelete,
  onRetry,
  onDiscard,
}: {
  messages: UiMessage[];
  meId: string;
  showNames: boolean;
  canModify: boolean;
  now: number;
  /** Afișăm „Sent"/„Seen" (doar în conversații private). */
  receipts: boolean;
  /** Când a citit celălalt ultima oară (null = niciodată). */
  otherRead: string | null;
  editing: EditingState;
  onDelete: (id: string) => void;
  onRetry: (nonce: string) => void;
  onDiscard: (nonce: string) => void;
}) {
  // Ultimul mesaj al meu, trimis și neșters — sub el afișăm „Sent" / „Seen" (doar privat).
  let lastMineId: string | null = null;
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.local) continue;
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
        const pending = m.local?.status === "sending";
        const failed = m.local?.status === "failed";
        const isEditing = editing.id === m.id;
        const modifiable =
          mine && !m.local && canModify && !m.deleted && now - new Date(m.createdAt).getTime() < EDIT_WINDOW_MS;
        const seen = otherRead !== null && otherRead >= m.createdAt;
        const mentionsMe = !mine && m.mentions.some((x) => x.id === meId);
        const hasText = !m.deleted && (m.body ?? "").length > 0;

        return (
          <div key={m.id}>
            {dayHeader}
            <div className={cn("group flex gap-2", mine ? "justify-end" : "justify-start", grouped ? "mt-[2px]" : "mt-3")}>
              {!mine && (
                <div className="w-[30px] shrink-0">
                  {!grouped && <Avatar text={m.sender?.initials ?? "?"} size={30} />}
                </div>
              )}
              <div className={cn("flex max-w-[75%] flex-col gap-1", mine ? "items-end" : "items-start", isEditing && "w-[75%]")}>
                {!grouped && (
                  <div className="flex items-baseline gap-2 text-[11px]">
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
                      maxLength={MAX_MESSAGE_LENGTH}
                      className="min-h-[60px] w-full resize-y rounded-[10px] border border-[#2563EB] px-3 py-2 text-[16px] leading-relaxed outline-none md:text-[13px]"
                    />
                    <div className="mt-1 flex items-center justify-end gap-2 text-[11.5px]">
                      <span className="mr-auto hidden text-[#9CA3AF] md:inline">Enter to save · Esc to cancel</span>
                      <button onClick={editing.cancel} className="px-2 py-[6px] font-semibold text-[#6B7280] hover:underline md:p-0">
                        Cancel
                      </button>
                      <button
                        onClick={editing.save}
                        disabled={editing.busy || (!editing.draft.trim() && m.attachments.length === 0)}
                        className="flex items-center gap-1 rounded-[6px] bg-[#2563EB] px-3 py-[6px] font-semibold text-white disabled:opacity-50 md:px-2 md:py-[3px]"
                      >
                        {editing.busy && <Loader2 className="h-3 w-3 animate-spin" />}
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className={cn("flex items-center gap-1", mine ? "flex-row-reverse" : "flex-row")}>
                    <div className={cn("flex flex-col gap-1", mine ? "items-end" : "items-start")}>
                      {m.deleted ? (
                        <div className="rounded-[12px] border border-dashed border-[#E5E7EB] px-3 py-2 text-[13px] italic text-[#9CA3AF]">
                          Message deleted
                        </div>
                      ) : (
                        hasText && (
                          <div
                            className={cn(
                              "whitespace-pre-wrap break-words rounded-[12px] px-3 py-2 text-[13px] leading-relaxed",
                              mine ? "bg-[#2563EB] text-white" : "bg-[#F3F4F6] text-[#111827]",
                              mentionsMe && "ring-2 ring-[#FCD34D]",
                              (pending || failed) && "opacity-70",
                            )}
                          >
                            <MessageBody m={m} meId={meId} mine={mine} />
                          </div>
                        )
                      )}
                      {m.attachments.length > 0 && <Attachments items={m.attachments} mine={mine} pending={pending || failed} />}
                    </div>
                    {modifiable && (
                      <div className="flex shrink-0 gap-[2px] opacity-0 transition group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100">
                        {hasText && (
                          <button
                            onClick={() => editing.start(m)}
                            className="rounded-[6px] p-[5px] text-[#9CA3AF] hover:bg-[#F3F4F6] hover:text-[#2563EB] [@media(hover:none)]:p-2"
                            title="Edit (within 15 minutes)"
                            aria-label="Edit message"
                          >
                            <Pencil className="h-[13px] w-[13px]" />
                          </button>
                        )}
                        <button
                          onClick={() => onDelete(m.id)}
                          className="rounded-[6px] p-[5px] text-[#9CA3AF] hover:bg-[#FEF2F2] hover:text-[#DC2626] [@media(hover:none)]:p-2"
                          title="Delete (within 15 minutes)"
                          aria-label="Delete message"
                        >
                          <Trash2 className="h-[13px] w-[13px]" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {pending && <div className="text-[10.5px] text-[#9CA3AF]">Sending…</div>}
                {failed && m.clientNonce && (
                  <div className="flex items-center gap-2 text-[10.5px] text-[#DC2626]">
                    <AlertCircle className="h-3 w-3" />
                    <span>{m.local?.error ?? "Not sent."}</span>
                    <button onClick={() => onRetry(m.clientNonce!)} className="font-semibold underline">
                      Retry
                    </button>
                    <button onClick={() => onDiscard(m.clientNonce!)} className="text-[#9CA3AF] underline">
                      Discard
                    </button>
                  </div>
                )}
                {!isEditing && !m.local && ((m.editedAt && !m.deleted) || (receipts && m.id === lastMineId)) && (
                  <div className="flex gap-2 text-[10.5px] text-[#9CA3AF]">
                    {m.editedAt && !m.deleted && <span>edited</span>}
                    {receipts && m.id === lastMineId && (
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
