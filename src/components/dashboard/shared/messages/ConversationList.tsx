"use client";

import { useMemo } from "react";
import { Lock } from "lucide-react";

import type { ConversationListItem } from "@/lib/messaging/types";
import { Avatar, cn, shortTime } from "./ui";

/** Ordinea canalelor sub fiecare startup. */
const CHANNEL_ORDER: Record<ConversationListItem["type"], number> = {
  STARTUP_GENERAL: 0,
  STARTUP_EXPERTS: 1,
  STARTUP_INVESTORS: 2,
  DIRECT: 3,
};

export function ConversationList({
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
        "flex w-full items-center gap-3 px-4 py-3 text-left transition md:py-[10px]",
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
