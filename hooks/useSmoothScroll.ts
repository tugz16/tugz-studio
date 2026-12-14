"use client";
import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/** Lenis for mouse and trackpad users only. Touch devices keep their native scrolling. */
export function useSmoothScroll(enabled: boolean) {
  // Native smooth scrolling starts after load, so a link straight to a section is not interrupted half way.
  useEffect(() => {
    if (!enabled) return;
    const html = document.documentElement;
    const t = window.setTimeout(() => html.classList.add("smooth"), 1000);
    return () => { clearTimeout(t); html.classList.remove("smooth"); };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let stop = () => {};
    let cancelled = false;
    import("lenis").then(({ default: Lenis }) => {
      if (cancelled) return;
      const lenis = new Lenis({ lerp: 0.12, anchors: true });
      const tick = (t: number) => lenis.raf(t * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      stop = () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    }).catch(() => { /* Native scrolling still works. */ });
    return () => {
      cancelled = true;
      stop();
    };
  }, [enabled]);
}
