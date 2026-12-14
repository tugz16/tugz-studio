"use client";
import { useEffect, useRef, useState } from "react";
import { INTRO_KEY } from "@/lib/introScript";
import { gsap, INTRO_DONE, introPlaying } from "@/lib/gsap";
import { Logo } from "./ui/Logo";

/** Plays the supplied logo animation once per session. It can always be skipped and never waits on a slow video. */
export function CinematicIntro({ video, videoSmall, logo }: { video: string; videoSmall: string; logo: string }) {
  const root = useRef<HTMLDivElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const leave = useRef<() => void>(() => {});
  const [still, setStill] = useState(false);

  useEffect(() => {
    const el = root.current, v = clip.current;
    if (!el || !v || !introPlaying()) return;
    const html = document.documentElement, site = document.getElementById("site");
    const timers: number[] = [];
    let left = false, gone = false;
    try { sessionStorage.setItem(INTRO_KEY, "1"); } catch { /* Private mode: the intro may play again. */ }
    html.style.overflow = "hidden";
    site?.setAttribute("inert", "");
    skip.current?.focus({ preventScroll: true });

    const release = () => {
      html.style.overflow = "";
      site?.removeAttribute("inert");
    };
    const exit = () => {
      if (left) return;
      left = true;
      release();
      window.dispatchEvent(new Event(INTRO_DONE));
      gsap.timeline({ onComplete: () => { v.pause(); html.removeAttribute("data-intro"); } })
        .to(el.querySelector(".intro-flare"), { opacity: 0.55, scale: 1.5, duration: 0.3, ease: "power2.out" })
        .to(el, { autoAlpha: 0, duration: 0.65, ease: "power2.inOut" }, 0.12);
    };
    leave.current = exit;

    const fallback = () => {
      if (left || gone || v.currentTime > 0) return;
      setStill(true);
      timers.push(window.setTimeout(exit, 1400));
    };
    const onPlaying = () => {
      gsap.to(v, { opacity: 1, duration: 0.5, ease: "power2.out" });
      gsap.fromTo(el.querySelector(".intro-flare"), { opacity: 0, xPercent: -30 }, { opacity: 0.3, xPercent: 20, duration: 4.5, ease: "power1.inOut" });
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") exit(); };
    const onIntent = () => exit();
    v.addEventListener("playing", onPlaying, { once: true });
    v.addEventListener("ended", exit);
    v.addEventListener("error", fallback);
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onIntent, { passive: true });
    v.src = matchMedia("(max-width: 640px)").matches ? videoSmall || video : video;
    v.play().catch(fallback);
    timers.push(window.setTimeout(fallback, 2500), window.setTimeout(exit, 8500));
    return () => {
      gone = true;
      timers.forEach(clearTimeout);
      v.removeEventListener("playing", onPlaying);
      v.removeEventListener("ended", exit);
      v.removeEventListener("error", fallback);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onIntent);
      release();
    };
  }, [video, videoSmall]);

  return (
    <div ref={root} className="intro fixed inset-0 z-[80] place-items-center overflow-hidden bg-deep" role="dialog" aria-modal="true" aria-label="Studio introduction">
      <video
        ref={clip} muted playsInline preload="none" aria-hidden="true" tabIndex={-1}
        className={`h-full w-full object-cover opacity-0 portrait:h-auto portrait:max-w-none portrait:w-[125%] portrait:[mask-image:linear-gradient(transparent,#000_16%,#000_84%,transparent)] ${still ? "hidden" : ""}`}
      />
      {still && <Logo src={logo} name="TUGZ Studio" height={220} eager />}
      <div className="intro-flare pointer-events-none absolute inset-0 opacity-0" style={{ background: "radial-gradient(50% 60% at 50% 50%, color-mix(in srgb, var(--c-accent) 35%, transparent), transparent)" }} />
      <button ref={skip} type="button" onClick={() => leave.current()} className="btn btn-quiet absolute right-5 bottom-6 bg-deep/70 md:right-10 md:bottom-10">Skip Intro</button>
    </div>
  );
}
