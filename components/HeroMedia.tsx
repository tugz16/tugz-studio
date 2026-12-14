"use client";
import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SiteConfig } from "@/types";
import { INTRO_DONE, introPlaying, prefersReduced } from "@/lib/gsap";
import { SmartImage } from "./ui/SmartImage";

const HOLD = 7000;

/**
 * The supplied animation ends on the finished logo, so that frame is the poster. The clip plays, rests on the
 * poster, then plays again, which keeps the logo on screen most of the time. It stops while out of view.
 */
export function HeroMedia({ data }: { data: SiteConfig["hero"] }) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);       // the visitor (or autoplay) wants motion
  const [rolling, setRolling] = useState(false); // frames are moving right now
  const inView = useRef(false);
  const timer = useRef(0);

  const start = useCallback(() => {
    const v = video.current;
    clearTimeout(timer.current);
    if (!v || !inView.current || document.hidden) return;
    const src = matchMedia("(max-width: 640px)").matches ? data.videoSmall || data.video : data.video;
    if (v.getAttribute("src") !== src) v.src = src;
    v.play().catch(() => { setRolling(false); setOn(false); });
  }, [data.video, data.videoSmall]);

  useEffect(() => {
    const ready = () => { if (!prefersReduced()) setOn(true); };
    if (introPlaying()) window.addEventListener(INTRO_DONE, ready, { once: true });
    const t = introPlaying() ? 0 : window.setTimeout(ready, 900);
    return () => { clearTimeout(t); window.removeEventListener(INTRO_DONE, ready); };
  }, []);

  useEffect(() => {
    const v = video.current;
    if (!on) { clearTimeout(timer.current); v?.pause(); return; }
    start();
    const io = new IntersectionObserver(([e]) => {
      inView.current = e.isIntersecting;
      if (e.isIntersecting) start();
      else { clearTimeout(timer.current); v?.pause(); }
    }, { threshold: 0.25 });
    if (frame.current) io.observe(frame.current);
    const onVisibility = () => (document.hidden ? v?.pause() : start());
    document.addEventListener("visibilitychange", onVisibility);
    return () => { io.disconnect(); clearTimeout(timer.current); document.removeEventListener("visibilitychange", onVisibility); };
  }, [on, start]);

  return (
    <div ref={frame} className="corners relative shadow-[0_0_90px_-20px_color-mix(in_srgb,var(--c-accent)_38%,transparent)]">
      <div className="border border-muted/35 bg-deep">
        <div className="relative aspect-video overflow-hidden">
          <video
            ref={video} muted playsInline preload="none" aria-label="TUGZ Studio logo animation" className="absolute inset-0 h-full w-full object-cover"
            onPlaying={() => setRolling(true)}
            onEnded={() => { setRolling(false); timer.current = window.setTimeout(start, HOLD); }}
          />
          <SmartImage src={data.poster} alt="TUGZ Studio logo" sizes="(max-width: 1023px) 95vw, 600px" eager className={`object-cover transition-opacity duration-500 ${rolling ? "opacity-0" : "opacity-100"}`} />
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-line pl-4">
          <p className="flex items-center gap-3 text-xs font-semibold tracking-[.16em] text-muted"><span className="status-dot" />{data.panelLabel}</p>
          <button type="button" onClick={() => setOn(!on)} aria-label={on ? "Pause logo animation" : "Play logo animation"} className="grid size-12 place-items-center border-l border-line text-text transition-colors hover:bg-accent hover:text-deep">
            {on ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
  );
}
