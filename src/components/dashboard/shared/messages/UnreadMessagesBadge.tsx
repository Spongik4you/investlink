"use client";

import { useCallback, useEffect, useState } from "react";

import { useRealtimeReconnect, useRealtimeStatus, useUserChannel } from "./realtime-client";
import { MESSAGES_READ_EVENT, usePolling } from "./use-polling";

/** Numărul de mesaje necitite, lângă „Messages" în meniul lateral. */
export function UnreadMessagesBadge() {
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/conversations/unread-count");
      if (!res.ok) return;
      const data = await res.json();
      setTotal(typeof data.total === "number" ? data.total : 0);
    } catch {
      // Badge-ul nu trebuie să rupă meniul.
    }
  }, []);

  useEffect(() => {
    // Încărcare inițială (fetch extern, nu stare derivată).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    window.addEventListener(MESSAGES_READ_EVENT, load);
    return () => window.removeEventListener(MESSAGES_READ_EVENT, load);
  }, [load]);

  // Timp real: se actualizează la fiecare eveniment „inbox"; polling-ul rămâne plasă de siguranță.
  const live = useRealtimeStatus() === "live";
  useUserChannel((m) => {
    if (m.name === "inbox") void load();
  });
  useRealtimeReconnect(() => void load());
  usePolling(load, live ? 5 * 60_000 : 30_000);

  if (total <= 0) return null;
  return (
    <span className="ml-auto flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#2563EB] px-[5px] text-[10.5px] font-bold leading-none text-white">
      {total > 99 ? "99+" : total}
    </span>
  );
}
