"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Fundalul care alunecă sub opțiunea activă (taburi, bara de jos, grilă/listă).
 *
 * Se pune primul copil într-un container `relative group/seg`; opțiunea activă are
 * `data-on="true"`. Până la prima măsurare (sau fără JS), opțiunea activă își arată
 * propriul fundal; apoi containerul primește data-pill="on" și îl preia pastila.
 */
export function SlidingPill({ active, className }: { active: string; className: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const pill = ref.current;
    const box = pill?.parentElement;
    if (!pill || !box) return;
    const target = box.querySelector<HTMLElement>('[data-on="true"]');
    if (!target) {
      delete box.dataset.pill;
      return;
    }

    const place = (animate: boolean) => {
      if (!animate) pill.style.transition = "none";
      pill.style.translate = `${target.offsetLeft}px ${target.offsetTop}px`;
      pill.style.width = `${target.offsetWidth}px`;
      pill.style.height = `${target.offsetHeight}px`;
      if (!animate) {
        void pill.offsetWidth; // aplică poziția înainte de a reporni tranziția
        pill.style.transition = "";
      }
    };

    place(box.dataset.pill === "on");
    box.dataset.pill = "on";

    // Prima notificare vine imediat după observe(); ar tăia animația.
    let first = true;
    const ro = new ResizeObserver(() => {
      if (first) first = false;
      else place(false);
    });
    ro.observe(box);
    ro.observe(target);
    return () => ro.disconnect();
  }, [active]);

  return (
    <span
      ref={ref}
      aria-hidden
      className={`pointer-events-none absolute left-0 top-0 rounded-full opacity-0 transition-[translate,width] duration-[420ms] ease-ios group-data-[pill=on]/seg:opacity-100 ${className}`}
    />
  );
}
