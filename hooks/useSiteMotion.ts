"use client";
import type { RefObject } from "react";
import { gsap, INTRO_DONE, introPlaying, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * The global animation system. Components opt in with data attributes:
 *   data-hero          hero entrance, in document order      data-reveal        fade and rise on scroll
 *   data-lines         headline lines slide up from a mask   data-stagger       children enter one after another
 *   data-parallax="n"  drifts by n% of its height            data-tilt          pointer tilt (desktop only)
 *   data-timeline      progress line and milestones
 * Markup is visible by default and GSAP animates *from* a hidden state, so content survives if scripts fail.
 */
export function useSiteMotion(root: RefObject<HTMLElement | null>, layoutKey: string, intensity: number) {
  useGSAP(
    (_, contextSafe) => {
      const el = root.current;
      const html = document.documentElement;
      html.dataset.motion = intensity > 0 ? "on" : "off";
      if (!el || intensity <= 0) return void html.classList.remove("hero-wait");
      const all = <T extends Element = HTMLElement>(s: string, from: Element = el) => gsap.utils.toArray<T>(from.querySelectorAll(s));
      const cleanups: (() => void)[] = [];
      const mm = gsap.matchMedia();

      mm.add(
        { motion: "(prefers-reduced-motion: no-preference)", desktop: "(min-width: 1024px)", fine: "(hover: hover) and (pointer: fine)" },
        (ctx) => {
          const { motion, desktop, fine } = ctx.conditions as Record<string, boolean>;
          if (!motion) return void html.classList.remove("hero-wait");
          const k = intensity;

          // Hero entrance: waits for the intro when it is playing.
          const hero = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
          const heroLines = all("[data-hero-lines] .line");
          if (heroLines.length) hero.from(heroLines, { yPercent: 115, duration: 0.95, stagger: 0.12, ease: "expo.out" }, 0.1);
          hero.from(all("[data-hero]"), { y: 26 * k, opacity: 0, duration: 0.8, stagger: 0.09, clearProps: "transform" }, 0.2);
          const play = () => {
            html.classList.remove("hero-wait");
            hero.play();
          };
          if (introPlaying()) {
            window.addEventListener(INTRO_DONE, play, { once: true });
            cleanups.push(() => window.removeEventListener(INTRO_DONE, play));
          } else play();

          for (const h of all("[data-lines]"))
            gsap.from(all(".line", h), { yPercent: 115, duration: 0.9, stagger: 0.1, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 86%", once: true } });
          for (const r of all("[data-reveal]"))
            gsap.from(r, { y: 32 * k, opacity: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: r, start: "top 88%", once: true } });
          for (const g of all("[data-stagger]"))
            gsap.from(g.children, { y: 44 * k, opacity: 0, duration: 0.8, stagger: 0.1, ease: "power3.out", clearProps: "transform", scrollTrigger: { trigger: g, start: "top 84%", once: true } });

          // Timeline: the line fills with scroll and each milestone lights as it passes.
          for (const t of all("[data-timeline]")) {
            const marks = all("[data-milestone]", t);
            const axis = desktop ? "scaleX" : "scaleY";
            gsap.fromTo(all("[data-timeline-fill]", t), { [axis]: 0 }, {
              [axis]: 1, ease: "none",
              scrollTrigger: {
                trigger: t, start: desktop ? "top 78%" : "top 70%", end: desktop ? "top 28%" : "bottom 60%", scrub: 0.6,
                onUpdate: (s) => marks.forEach((m, i) => m.toggleAttribute("data-off", s.progress < (i + 0.15) / marks.length)),
              },
            });
            marks.forEach((m) => m.toggleAttribute("data-off", true));
            cleanups.push(() => marks.forEach((m) => m.removeAttribute("data-off")));
          }

          // Parallax and tilt are for capable desktops; phones keep the lighter page.
          const strong = (navigator.hardwareConcurrency ?? 8) > 4;
          if (desktop && strong)
            for (const p of all("[data-parallax]")) {
              const d = Number(p.dataset.parallax) * k;
              gsap.fromTo(p, { yPercent: -d }, { yPercent: d, ease: "none", scrollTrigger: { trigger: p.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
            }
          if (fine && strong && contextSafe)
            for (const card of all("[data-tilt]")) {
              const rx = gsap.quickTo(card, "rotationX", { duration: 0.4, ease: "power2.out" });
              const ry = gsap.quickTo(card, "rotationY", { duration: 0.4, ease: "power2.out" });
              const move = (e: PointerEvent) => {
                const b = card.getBoundingClientRect();
                ry(((e.clientX - b.left) / b.width - 0.5) * 7 * k);
                rx((0.5 - (e.clientY - b.top) / b.height) * 7 * k);
              };
              const leave = () => { rx(0); ry(0); };
              gsap.set(card, { transformPerspective: 900 });
              card.addEventListener("pointermove", move);
              card.addEventListener("pointerleave", leave);
              cleanups.push(() => { card.removeEventListener("pointermove", move); card.removeEventListener("pointerleave", leave); });
            }
          return () => cleanups.splice(0).forEach((f) => f());
        },
      );
      document.fonts?.ready.then(() => ScrollTrigger.refresh());
      return () => mm.revert();
    },
    { scope: root, dependencies: [layoutKey, intensity], revertOnUpdate: true },
  );
}
