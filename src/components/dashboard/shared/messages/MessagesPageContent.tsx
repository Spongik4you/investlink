"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, MessageSquare } from "lucide-react";

import type { ConversationListItem } from "@/lib/messaging/types";
import { ConversationList } from "./ConversationList";
import { refreshRealtimeAuth, useRealtimeReconnect, useRealtimeStatus, useUserChannel } from "./realtime-client";
import { Thread } from "./Thread";
import { cn } from "./ui";
import { usePolling } from "./use-polling";

const ROLE_EMPTY_HINT: Record<string, string> = {
  startup: "Conversations appear when an expert joins your team or an investor's interest is accepted.",
  expert: "Conversations appear when a startup collaboration starts.",
  investor: "Conversations appear when a startup accepts your interest, or you accept theirs.",
};

/** Lista rămâne în memorie între vizite: pagina apare instant, apoi se reîmprospătează. */
let listCache: ConversationListItem[] | null = null;

export function MessagesPageContent({ role }: { role: "startup" | "expert" | "investor" }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("c");

  const [conversations, setConversations] = useState<ConversationListItem[] | null>(listCache);
  const [listError, setListError] = useState<string | null>(null);
  const live = useRealtimeStatus() === "live";

  const loadList = useCallback(async () => {
    try {
      const res = await fetch("/api/conversations");
      if (!res.ok) throw new Error();
      const data = await res.json();
      listCache = data.conversations;
      setConversations(data.conversations);
      setListError(null);
    } catch {
      if (!listCache) setListError("Could not load conversations.");
    }
  }, []);

  // Mai multe evenimente la rând (mesaj + citire) → o singură reîncărcare.
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleList = useCallback(() => {
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => void loadList(), 250);
  }, [loadList]);

  useEffect(() => {
    void loadList();
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [loadList]);

  useUserChannel((m) => {
    if (m.name !== "inbox") return;
    const data = (m.data ?? {}) as { membership?: boolean };
    // Canal nou sau ieșire dintr-un canal: token nou, cu drepturile actualizate.
    if (data.membership) void refreshRealtimeAuth();
    scheduleList();
  });
  usePolling(loadList, live ? 5 * 60_000 : 30_000);
  useRealtimeReconnect(scheduleList);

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

  // Pe telefon mesageria merge până jos, iar lista se derulează pe sub bara de taburi (anulează padding-ul din <main>).
  return (
    <div className="-mx-4 -mb-[calc(var(--tabbar-h)+16px)] flex h-[calc(100dvh-var(--header-h))] min-h-[320px] overflow-hidden rounded-t-[24px] bg-surface md:m-0 md:h-[calc(100dvh-var(--header-h)-32px)] md:min-h-[480px] md:rounded-card md:border md:border-line md:shadow-card">
      {/* Lista */}
      <aside
        className={cn(
          "w-full shrink-0 flex-col border-r border-line-soft md:flex md:w-[300px]",
          selectedId ? "hidden" : "flex",
        )}
      >
        <div className="border-b border-line-soft px-4 py-[14px] text-[14px] font-bold text-ink">Conversations</div>
        <div className="flex-1 overflow-y-auto pb-[var(--tabbar-h)] md:pb-0">
          {conversations === null && !listError ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-ink-4" />
            </div>
          ) : listError ? (
            <div className="px-4 py-8 text-center text-[12.5px] text-danger">{listError}</div>
          ) : conversations!.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <MessageSquare className="mx-auto h-8 w-8 text-line-strong" />
              <p className="mt-3 text-[13px] font-semibold text-ink-2">No conversations yet</p>
              <p className="mt-1 text-[12px] leading-relaxed text-ink-4">{ROLE_EMPTY_HINT[role]}</p>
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
            onActivity={scheduleList}
            onOpenConversation={select}
          />
        ) : (
          <div className="flex flex-1 items-center justify-center text-[13px] text-ink-4">Select a conversation</div>
        )}
      </section>
    </div>
  );
}
