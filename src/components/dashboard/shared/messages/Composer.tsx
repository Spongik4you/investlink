"use client";

import { useMemo, useRef, useState } from "react";
import { AlertCircle, FileText, Loader2, Paperclip, SendHorizontal, X } from "lucide-react";

import { ATTACHMENT_ACCEPT, MAX_MESSAGE_LENGTH, formatBytes } from "@/lib/messaging/constants";
import type { ChatAttachmentDto, ConversationHeader } from "@/lib/messaging/types";
import { Avatar, cn } from "./ui";
import type { UploadsApi } from "./use-uploads";
import type { SendPayload } from "./use-thread";

/** Dispozitiv doar cu touch (telefon/tabletă fără tastatură): fără hover, pointer grosier. */
function isTouchOnly() {
  return typeof window !== "undefined" && window.matchMedia("(hover: none) and (pointer: coarse)").matches;
}

type Member = ConversationHeader["members"][number];

/** `@cuvânt` chiar înaintea cursorului → căutăm un membru. */
const MENTION_QUERY = /(?:^|\s)@([^\s@]{0,30})$/;

export function Composer({
  placeholder,
  members,
  mentionable,
  attachmentsEnabled,
  uploads,
  onSend,
  onTyping,
}: {
  placeholder: string;
  members: Member[];
  mentionable: boolean;
  attachmentsEnabled: boolean;
  uploads: UploadsApi;
  onSend: (payload: SendPayload, previews: ChatAttachmentDto[]) => void;
  onTyping: () => void;
}) {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<Array<{ id: string; name: string }>>([]);
  const [mention, setMention] = useState<{ query: string; index: number } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const candidates = useMemo(() => {
    if (!mention) return [];
    const q = mention.query.toLowerCase();
    return members
      .filter((m) => !m.me)
      .filter((m) => !q || m.name.toLowerCase().split(/\s+/).some((w) => w.startsWith(q)) || m.name.toLowerCase().startsWith(q))
      .slice(0, 6);
  }, [mention, members]);

  const popoverOpen = mention !== null && candidates.length > 0;

  function detectMention(value: string, caret: number) {
    if (!mentionable) return;
    const m = MENTION_QUERY.exec(value.slice(0, caret));
    setMention(m ? { query: m[1], index: 0 } : null);
  }

  function pick(member: Member) {
    const el = textareaRef.current;
    if (!el) return;
    const caret = el.selectionStart;
    const before = text.slice(0, caret).replace(/@([^\s@]{0,30})$/, `@${member.name} `);
    const next = before + text.slice(caret);
    setText(next);
    setPicked((prev) => (prev.some((p) => p.id === member.id) ? prev : [...prev, { id: member.id, name: member.name }]));
    setMention(null);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(before.length, before.length);
    });
  }

  const canSend = (text.trim().length > 0 || uploads.ready.length > 0) && !uploads.busy;

  function submit() {
    if (!canSend) return;
    const body = text.trim();
    const mentionIds = picked.filter((p) => body.includes(`@${p.name}`)).map((p) => p.id);
    const done = uploads.ready;
    onSend(
      { body, mentionIds, attachmentIds: done.map((u) => u.id!) },
      done.map((u) => ({
        id: u.id!,
        name: u.name,
        size: u.size,
        contentType: u.contentType,
        isImage: u.isImage,
        url: u.previewUrl ?? `/api/attachments/${u.id}`,
      })),
    );
    setText("");
    setPicked([]);
    setMention(null);
    uploads.reset();
    textareaRef.current?.focus();
  }

  return (
    <div className="border-t border-[#F1F3F5] px-3 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] md:px-4 md:pb-3">
      {uploads.error && (
        <div className="mb-2 flex items-center gap-2 text-[12px] text-[#DC2626]">
          <AlertCircle className="h-[14px] w-[14px] shrink-0" />
          {uploads.error}
          <button onClick={() => uploads.setError(null)} className="ml-auto text-[#9CA3AF] hover:text-[#6B7280]" aria-label="Dismiss">
            <X className="h-[14px] w-[14px]" />
          </button>
        </div>
      )}

      {uploads.uploads.length > 0 && (
        <div className="mb-2 flex max-h-[120px] flex-wrap gap-2 overflow-y-auto">
          {uploads.uploads.map((u) => (
            <div
              key={u.key}
              className={cn(
                "relative flex w-[200px] items-center gap-2 overflow-hidden rounded-[9px] border px-2 py-[6px]",
                u.status === "error" ? "border-[#FCA5A5] bg-[#FEF2F2]" : "border-[#E5E7EB] bg-[#F9FAFB]",
              )}
            >
              {u.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={u.previewUrl} alt="" className="h-8 w-8 shrink-0 rounded-[5px] object-cover" />
              ) : (
                <FileText className="h-8 w-8 shrink-0 p-[6px] text-[#6B7280]" />
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11.5px] font-semibold text-[#374151]">{u.name}</div>
                <div className="truncate text-[10.5px] text-[#9CA3AF]">
                  {u.status === "error" ? <span className="text-[#DC2626]">{u.error}</span> : u.status === "uploading" ? `${u.progress}%` : formatBytes(u.size)}
                </div>
              </div>
              <button onClick={() => uploads.remove(u.key)} className="shrink-0 text-[#9CA3AF] hover:text-[#374151]" aria-label={`Remove ${u.name}`}>
                <X className="h-[14px] w-[14px]" />
              </button>
              {u.status === "uploading" && (
                <div className="absolute bottom-0 left-0 h-[2px] bg-[#2563EB] transition-all" style={{ width: `${u.progress}%` }} />
              )}
            </div>
          ))}
        </div>
      )}

      <div className="relative flex items-end gap-2">
        {popoverOpen && (
          <div className="absolute bottom-full left-0 z-20 mb-2 w-[min(260px,100%)] overflow-hidden rounded-[10px] border border-[#E5E7EB] bg-white py-1 shadow-xl" role="listbox">
            {candidates.map((m, i) => (
              <button
                key={m.id}
                role="option"
                aria-selected={i === mention!.index}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(m);
                }}
                className={cn("flex w-full items-center gap-2 px-3 py-[6px] text-left", i === mention!.index ? "bg-[#EFF4FF]" : "hover:bg-[#F9FAFB]")}
              >
                <Avatar text={m.initials} size={24} />
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-semibold text-[#111827]">{m.name}</span>
                  <span className="block truncate text-[10.5px] text-[#9CA3AF]">{m.subtitle}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {attachmentsEnabled && (
          <>
            <button
              onClick={() => fileRef.current?.click()}
              className="flex h-[44px] w-[40px] shrink-0 md:h-[40px] md:w-[36px] items-center justify-center rounded-[9px] text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#2563EB]"
              aria-label="Attach files"
              title="Attach files (max 10 MB each)"
            >
              <Paperclip className="h-[18px] w-[18px]" />
            </button>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept={ATTACHMENT_ACCEPT}
              className="hidden"
              onChange={(e) => {
                uploads.addFiles(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
          </>
        )}

        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            detectMention(e.target.value, e.target.selectionStart);
            if (e.target.value.trim()) onTyping();
          }}
          onClick={(e) => detectMention(text, e.currentTarget.selectionStart)}
          onBlur={() => setMention(null)}
          onPaste={(e) => {
            if (!attachmentsEnabled) return;
            const files = Array.from(e.clipboardData.files);
            if (files.length) {
              e.preventDefault();
              uploads.addFiles(files);
            }
          }}
          onKeyDown={(e) => {
            if (popoverOpen) {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                const dir = e.key === "ArrowDown" ? 1 : -1;
                setMention((m) => m && { ...m, index: (m.index + dir + candidates.length) % candidates.length });
                return;
              }
              if (e.key === "Enter" || e.key === "Tab") {
                e.preventDefault();
                pick(candidates[mention!.index]);
                return;
              }
              if (e.key === "Escape") {
                e.preventDefault();
                setMention(null);
                return;
              }
            }
            // Pe telefon (fără tastatură fizică) Enter face rând nou; se trimite cu butonul.
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !isTouchOnly()) {
              e.preventDefault();
              submit();
            }
          }}
          rows={1}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder={placeholder}
          className="max-h-[140px] min-h-[44px] flex-1 md:min-h-[40px] resize-none rounded-[9px] border border-[#D1D5DB] px-3 py-[9px] text-[16px] leading-snug outline-none md:text-[13px] focus:border-[#2563EB] [field-sizing:content]"
        />
        <button
          onClick={submit}
          disabled={!canSend}
          className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[9px] bg-[#2563EB] md:h-[40px] md:w-[40px] text-white transition hover:bg-[#1d4ed8] disabled:opacity-40"
          aria-label="Send"
          title={uploads.busy ? "Waiting for uploads to finish" : "Send"}
        >
          {uploads.busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizontal className="h-4 w-4" />}
        </button>
      </div>
      <div className="mt-1 hidden text-[10.5px] text-[#9CA3AF] md:block">
        Enter to send · Shift+Enter for a new line{mentionable ? " · @ to mention" : ""}
        {attachmentsEnabled ? " · paste or drop files" : ""}
      </div>
    </div>
  );
}
