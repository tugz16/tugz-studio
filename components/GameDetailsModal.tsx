"use client";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Game } from "@/types";
import { gsap, prefersReduced } from "@/lib/gsap";
import { SmartImage } from "./ui/SmartImage";

/** Uses the browser's own dialog, which traps focus, closes on Escape and returns focus to the opening button. */
export function GameDetailsModal({ game, onClose }: { game: Game | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!game || !d) return;
    d.showModal();
    d.scrollTop = 0;
    const html = document.documentElement;
    html.style.overflow = "hidden";
    const tl = prefersReduced() ? null : gsap.timeline()
      .fromTo(d, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out", clearProps: "all" })
      .from(d.querySelectorAll("[data-modal-item]"), { y: 20, opacity: 0, duration: 0.5, stagger: 0.06, ease: "power3.out", clearProps: "all" }, 0.15);
    return () => {
      tl?.revert();
      html.style.overflow = "";
      if (d.open) d.close();
    };
  }, [game]);

  return (
    <dialog ref={ref} aria-labelledby="game-title" onClose={onClose} data-lenis-prevent onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
      className="game-dialog m-auto max-h-[calc(100dvh-2rem)] w-[min(960px,calc(100%-2rem))] overflow-y-auto overscroll-contain border border-line bg-surface text-text">
      {game && (
        <div>
          <div className="sticky top-0 z-10 flex h-0 justify-end">
            <button type="button" onClick={() => ref.current?.close()} aria-label="Close details" className="m-3 grid size-12 shrink-0 place-items-center border border-line bg-deep transition-colors hover:bg-accent hover:text-deep"><X size={20} aria-hidden="true" /></button>
          </div>
          <div className="relative aspect-video max-h-[46vh] w-full overflow-hidden">
            <SmartImage src={game.image} alt={game.imageAlt} sizes="960px" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-surface to-transparent" />
          </div>
          <div className="relative -mt-12 space-y-8 p-6 sm:p-10">
            <header data-modal-item>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">{game.status && <span className="tag tag-accent bg-surface">{game.status}</span>}<span className="text-sm text-muted">{game.category}</span></div>
              <h2 id="game-title" className="headline mt-4 text-[clamp(1.9rem,5vw,3.25rem)]">{game.title}</h2>
              {game.note && <p className="mt-2 text-sm text-muted">{game.note}</p>}
              <p className="body-text mt-5 max-w-[62ch]">{game.description}</p>
            </header>
            <div className="grid gap-8 md:grid-cols-2" data-modal-item>
              {game.features.length > 0 && (
                <div><h3 className="font-bold">Concept features</h3>
                  <ul className="mt-4 space-y-3 text-muted">{game.features.map((f) => <li key={f} className="flex gap-3"><span className="mt-[.6em] h-[2px] w-3 shrink-0 bg-accent" />{f}</li>)}</ul></div>
              )}
              <div className="space-y-7">
                {game.direction && <div><h3 className="font-bold">Visual direction</h3><p className="mt-4 leading-relaxed text-muted">{game.direction}</p></div>}
                <div><h3 className="font-bold">Planned platforms</h3><ul className="mt-4 flex flex-wrap gap-2">{game.platforms.map((p) => <li key={p} className="tag">{p}</li>)}</ul></div>
              </div>
            </div>
            {game.gallery.length > 0 && (
              <ul className="grid gap-3 sm:grid-cols-3" aria-label="Concept art" data-modal-item>
                {game.gallery.map((g) => <li key={g.src} className="relative aspect-[4/3] overflow-hidden border border-line"><SmartImage src={g.src} alt={g.alt} sizes="(max-width: 639px) 90vw, 300px" className="object-cover object-top" /></li>)}
              </ul>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
