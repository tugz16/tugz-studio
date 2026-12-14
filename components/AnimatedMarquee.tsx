import type { CSSProperties } from "react";
import type { SiteConfig } from "@/types";

/** Pure CSS so it runs off the main thread. Two identical halves make the -50% loop seamless. */
export function AnimatedMarquee({ data, space }: { data: SiteConfig["marquee"]; space: number }) {
  const repeat = Math.max(3, Math.ceil(12 / data.items.length));
  const half = Array.from({ length: repeat }, () => data.items).flat();
  return (
    <section id="marquee" data-section="marquee" aria-label="Capabilities" style={{ "--marquee": `${data.seconds * (repeat / 3)}s`, paddingBlock: `${space * 1.6}rem` } as CSSProperties} className="relative border-y border-line bg-deep">
      <ul className="sr-only">{data.items.map((t) => <li key={t}>{t}</li>)}</ul>
      {/* Focusable so keyboard users can pause the movement, as mouse users do by hovering. */}
      <div className="marquee overflow-hidden" tabIndex={0} role="group" aria-label="Moving list of capabilities. Focus or hover to pause.">
        <div className="marquee-track" aria-hidden="true">
          {[0, 1].map((h) => (
            <div key={h} className="flex shrink-0">
              {half.map((t, i) => (
                <span key={i} className="flex items-center text-lg font-bold tracking-[.06em] whitespace-nowrap text-muted uppercase md:text-2xl">
                  {t}<span className="px-6 text-base text-accent md:px-9">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
