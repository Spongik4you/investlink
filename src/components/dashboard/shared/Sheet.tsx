"use client";

import { useId, useLayoutEffect, useRef, useState, type DragEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import { X } from "lucide-react";

/** Peste atâția pixeli trași în jos (sau la un gest rapid), foaia se închide. */
const DISMISS_DISTANCE = 110;
const DISMISS_SPEED = 0.6; // px/ms

/**
 * Tragere în jos pentru închidere, ca în iOS (doar pe telefon).
 * Întoarce handler-ele pentru zona de care se trage (mâner + titlu).
 */
export function useDragToDismiss(panelRef: RefObject<HTMLElement | null>, onDismiss: () => void, enabled = true) {
  const drag = useRef<{ startY: number; lastY: number; lastT: number; speed: number; moving: boolean } | null>(null);

  function settle() {
    const panel = panelRef.current;
    if (!panel) return;
    panel.style.transition = "";
    panel.style.translate = "";
  }

  return {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (!enabled || !e.isPrimary || e.button !== 0) return;
      if (!window.matchMedia("(max-width: 639px)").matches) return;
      const target = e.target as Element;
      if (target.closest("button, input, textarea, select")) return;
      // Ținem gestul pe elementul apăsat, ca o apăsare simplă pe link să rămână click.
      target.setPointerCapture(e.pointerId);
      drag.current = { startY: e.clientY, lastY: e.clientY, lastT: e.timeStamp, speed: 0, moving: false };
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const d = drag.current;
      const panel = panelRef.current;
      if (!d || !panel) return;
      if (!d.moving) {
        // Sub 6px e încă o apăsare (poate pe un link); abia apoi preluăm gestul.
        if (Math.abs(e.clientY - d.startY) < 6) return;
        d.moving = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      const dt = e.timeStamp - d.lastT;
      if (dt > 0) d.speed = (e.clientY - d.lastY) / dt;
      d.lastY = e.clientY;
      d.lastT = e.timeStamp;
      const dy = e.clientY - d.startY;
      panel.style.transition = "none";
      // În sus opune rezistență, în jos urmează degetul.
      panel.style.translate = `0 ${dy > 0 ? dy : dy / 8}px`;
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      const d = drag.current;
      drag.current = null;
      if (!d?.moving) return;
      const dy = e.clientY - d.startY;
      // Degetul s-a oprit înainte de ridicare: nu mai e un gest rapid.
      const speed = e.timeStamp - d.lastT > 80 ? 0 : d.speed;
      if (dy > DISMISS_DISTANCE || (dy > 24 && speed > DISMISS_SPEED)) onDismiss();
      else settle();
    },
    // Cu mouse-ul, un link tras ar porni drag-and-drop-ul browserului.
    onDragStart(e: DragEvent<HTMLElement>) {
      e.preventDefault();
    },
    onPointerCancel() {
      drag.current = null;
      settle();
    },
  };
}

/**
 * Fereastra comună a dashboard-ului: foaie de sticlă pe telefon, fereastră centrată
 * pe laptop. Folosește <dialog>, deci focusul rămâne înăuntru și revine la butonul
 * care a deschis-o. Se închide cu X, Escape, apăsare pe fundal sau tragere în jos,
 * iar animația de ieșire rulează și când părintele pune `open` pe false.
 */
export function Sheet({
  open,
  onClose,
  onExited,
  busy = false,
  protectInput = false,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** După animația de ieșire. */
  onExited?: () => void;
  /** Cât timp se trimite ceva, foaia nu se poate închide din greșeală. */
  busy?: boolean;
  /** Dacă s-a scris ceva, apăsarea pe fundal și tragerea nu mai închid (formulare care pierd datele). */
  protectInput?: boolean;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const typed = useRef(false);
  const pressedBackdrop = useRef(false);
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  useLayoutEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    if (panelRef.current) panelRef.current.style.translate = "";
    typed.current = false;
  }, [open]);

  function casualClose() {
    const panel = panelRef.current;
    if (busy || (protectInput && typed.current)) {
      if (panel) {
        panel.style.transition = "";
        panel.style.translate = "";
      }
      return;
    }
    onClose();
  }

  const drag = useDragToDismiss(panelRef, casualClose);

  if (!mounted) return null;
  const state = open ? "open" : "closing";

  return (
    <dialog
      ref={dialogRef}
      data-state={state}
      aria-labelledby={titleId}
      onCancel={(e) => {
        // Escape (sau gestul „înapoi” pe Android): închidem noi, cu animație.
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClose={() => {
        if (open) onClose();
      }}
      onPointerDown={(e) => {
        pressedBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (pressedBackdrop.current && e.target === e.currentTarget) casualClose();
      }}
      className="sheet-scrim fixed inset-0 m-0 flex h-dvh max-h-none w-full max-w-none items-end justify-center overflow-hidden bg-black/25 p-2 text-left text-ink backdrop:bg-transparent data-[state=closing]:pointer-events-none sm:items-center sm:p-4"
    >
      <div
        ref={panelRef}
        data-state={state}
        onInput={() => {
          typed.current = true;
        }}
        onAnimationEnd={(e) => {
          if (open || e.target !== e.currentTarget) return;
          dialogRef.current?.close();
          setMounted(false);
          onExited?.();
        }}
        className="glass sheet-panel max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-[30px] px-5 pb-[calc(20px+env(safe-area-inset-bottom))] sm:rounded-[26px] sm:p-6"
      >
        <div {...drag} className="touch-none pb-4 pt-2 sm:touch-auto sm:pt-0">
          <div aria-hidden className="mx-auto mb-3 h-[5px] w-9 rounded-full bg-ink/20 sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 id={titleId} className="text-[16px] font-bold text-ink">
                {title}
              </h3>
              {description && <p className="text-[12.5px] text-ink-4">{description}</p>}
            </div>
            <button type="button" onClick={onClose} disabled={busy} className="icon-btn h-9 w-9" aria-label="Close">
              <X className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>
        {children}
      </div>
    </dialog>
  );
}
