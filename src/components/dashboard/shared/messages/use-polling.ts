"use client";

import { useEffect, useRef } from "react";

/**
 * Rulează `fn` la fiecare `intervalMs`, DOAR cât tab-ul e vizibil.
 * La revenirea în tab rulează imediat, ca utilizatorul să nu aștepte un ciclu.
 * Cu timp real activ, rămâne doar o plasă de siguranță cu interval lung.
 */
export function usePolling(fn: () => void | Promise<void>, intervalMs: number, enabled = true) {
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  }, [fn]);

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setInterval> | null = null;

    const start = () => {
      if (timer) return;
      timer = setInterval(() => void fnRef.current(), intervalMs);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void fnRef.current();
        start();
      } else {
        stop();
      }
    };

    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [intervalMs, enabled]);
}

/** Eveniment global: „s-au citit mesaje" → badge-ul din meniu se reîmprospătează. */
export const MESSAGES_READ_EVENT = "investlink:messages-read";

export function announceMessagesRead() {
  window.dispatchEvent(new Event(MESSAGES_READ_EVENT));
}
