"use client";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { EffectCreative } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperApi } from "swiper";
import "swiper/css";
import "swiper/css/effect-creative";
import type { Game, SiteConfig } from "@/types";
import { gsap, prefersReduced } from "@/lib/gsap";
import { GameDetailsModal } from "./GameDetailsModal";
import { Section, SectionIntro } from "./ui/Section";
import { SmartImage } from "./ui/SmartImage";

export function GameShowcase({ data, space }: { data: SiteConfig["games"]; space: number }) {
  const api = useRef<SwiperApi | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [openGame, setOpenGame] = useState<Game | null>(null);
  // The featured game opens the carousel.
  const games = useMemo(
    () => [...data.items].sort((a, b) => Number(b.id === data.featuredId) - Number(a.id === data.featuredId)),
    [data.items, data.featuredId],
  );
  const at = Math.min(active, games.length - 1);

  useEffect(() => { api.current?.slideTo(0); }, [data.featuredId]);

  const onChange = (s: SwiperApi) => {
    setActive(s.activeIndex);
    if (prefersReduced() || document.documentElement.dataset.motion === "off") return;
    const slide = s.slides[s.activeIndex];
    if (slide) gsap.fromTo(slide.querySelectorAll("[data-slide-text] > *"), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.07, delay: 0.15, ease: "power3.out", overwrite: true, clearProps: "transform,opacity" });
  };
  const onKey = (e: React.KeyboardEvent) => {
    const go = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: games.length - 1 }[e.key];
    if (go === undefined) return;
    e.preventDefault();
    api.current?.slideTo(Math.max(0, Math.min(games.length - 1, go)));
  };

  return (
    <Section id="games" space={space} className="bg-deep" labelledBy="Games">
      <SectionIntro label={data.label} headline={data.headline} accent={data.accent} description={data.description} />
      {games.length > 0 && (
        // Arrow keys work from any control inside the carousel.
        <div ref={root} role="group" aria-roledescription="carousel" aria-label="Game concepts" onKeyDown={onKey} data-reveal>
          <Swiper
            modules={[EffectCreative]} effect="creative" speed={800} grabCursor touchReleaseOnEdges
            creativeEffect={{ prev: { translate: ["-18%", 0, -1], opacity: 0 }, next: { translate: ["100%", 0, 0] } }}
            onSwiper={(s) => { api.current = s; }} onSlideChange={onChange}
            className="border border-line bg-surface"
          >
            {games.map((g, i) => (
              <SwiperSlide key={g.id} className="!h-auto bg-surface">
                <article className="grid h-full lg:grid-cols-[1.55fr_1fr]" inert={i !== at}>
                  <div className="game-art relative aspect-[4/3] overflow-hidden sm:aspect-video lg:aspect-auto lg:min-h-[540px]">
                    <SmartImage src={g.image} alt={g.imageAlt} sizes="(max-width: 1023px) 95vw, 760px" className="object-cover" />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface/70 via-transparent to-transparent lg:bg-gradient-to-l lg:from-surface lg:via-transparent" />
                  </div>
                  <div className="flex flex-col items-start justify-center gap-5 p-6 pb-9 sm:p-9 lg:pl-5" data-slide-text>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      {g.status && <span className="tag tag-accent">{g.status}</span>}
                      <span className="text-sm text-muted">{g.category}</span>
                    </div>
                    <div>
                      <h3 className="headline text-[calc(var(--hs)*clamp(1.8rem,3.1vw,2.6rem))] !leading-[1.03]">{g.title}</h3>
                      {g.note && <p className="mt-3 text-sm text-muted">{g.note}</p>}
                    </div>
                    <p className="body-text">{g.description}</p>
                    <ul className="flex flex-wrap gap-2" aria-label="Platforms">{g.platforms.map((p) => <li key={p} className="tag">{p}</li>)}</ul>
                    <button type="button" className="btn mt-2" aria-haspopup="dialog" onClick={() => setOpenGame(g)}>
                      <span>{data.exploreLabel}<span className="sr-only"> {g.title}</span></span><Plus size={17} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              </SwiperSlide>
            ))}
          </Swiper>
          {games.length > 1 && (
            <div className="mt-5 flex items-stretch gap-4">
              <div className="flex min-w-0 flex-1 gap-3 sm:gap-4" role="group" aria-label="Choose a game">
                {games.map((g, i) => (
                  <button key={g.id} type="button" onClick={() => api.current?.slideTo(i)} aria-label={`Show ${g.title}`} aria-current={i === at}
                    className={`group relative h-14 min-w-0 flex-1 overflow-hidden border text-left transition-colors sm:h-20 md:max-w-64 ${i === at ? "border-accent" : "border-line hover:border-muted"}`}>
                    <SmartImage src={g.image} alt="" sizes="256px" className={`object-cover transition-opacity duration-300 ${i === at ? "opacity-60" : "opacity-25 group-hover:opacity-45"}`} />
                    <span className="absolute inset-x-3 bottom-2 hidden truncate text-xs font-bold tracking-wide [text-shadow:0_1px_6px_#000] sm:block">{g.title}</span>
                    <span className={`absolute inset-x-0 bottom-0 h-[3px] origin-left bg-accent transition-transform duration-500 ${i === at ? "scale-x-100" : "scale-x-0"}`} />
                  </button>
                ))}
              </div>
              <div className="flex shrink-0">
                <button type="button" aria-label="Previous game" disabled={at === 0} onClick={() => api.current?.slidePrev()} className="grid w-12 place-items-center border border-line transition-colors enabled:hover:bg-accent enabled:hover:text-deep disabled:text-line sm:w-16"><ArrowLeft size={20} aria-hidden="true" /></button>
                <button type="button" aria-label="Next game" disabled={at === games.length - 1} onClick={() => api.current?.slideNext()} className="-ml-px grid w-12 place-items-center border border-line transition-colors enabled:hover:bg-accent enabled:hover:text-deep disabled:text-line sm:w-16"><ArrowRight size={20} aria-hidden="true" /></button>
              </div>
            </div>
          )}
          <p className="sr-only" aria-live="polite">{`${at + 1} of ${games.length}: ${games[at]?.title}`}</p>
        </div>
      )}
      <GameDetailsModal game={openGame} onClose={() => setOpenGame(null)} />
    </Section>
  );
}
