import { ArrowRight } from "lucide-react";
import type { CSSProperties } from "react";
import type { SectionId, SiteConfig } from "@/types";
import { HeroMedia } from "./HeroMedia";
import { Headline } from "./ui/Headline";

export function Hero({ data, space, visible }: { data: SiteConfig["hero"]; space: number; visible: SectionId[] }) {
  return (
    <section id="hero" data-section="hero" aria-label="Introduction" style={{ "--space": space } as CSSProperties}
      className="relative isolate flex min-h-[min(100svh,1000px)] flex-col justify-center pt-[calc(84px+var(--space)*2rem)] pb-[calc(var(--space)*5rem)]">
      <div className="hero-bg -z-10" aria-hidden="true">
        {data.backgroundVideo && <video src={data.backgroundVideo} className="absolute inset-0 h-full w-full object-cover opacity-30 motion-reduce:hidden" muted loop autoPlay playsInline tabIndex={-1} />}
        <div className="hero-grid" />
        <div className="hero-light" />
        <div className="hero-shard left-[46%]" /><div className="hero-shard hot left-[51%]" /><div className="hero-shard left-[90%]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-bg" />
      </div>
      <div className="container-site grid items-center gap-x-12 gap-y-14 lg:grid-cols-[1.08fr_1fr]">
        <div>
          <p className="label !tracking-[.16em] max-xs:!gap-2.5 max-xs:!text-[.625rem] max-xs:!tracking-[.1em]" data-hero>{data.label}</p>
          <Headline text={data.headline} accent={data.accent} as="h1" hero className="text-hero mt-7 whitespace-nowrap" />
          <p className="body-text mt-7 max-w-[44ch] !text-[calc(var(--bs)*1.125rem)]" data-hero>{data.description}</p>
          <div className="mt-9 flex flex-wrap gap-4 max-xs:flex-col" data-hero>
            {visible.includes("games") && <a href="#games" className="btn btn-primary">{data.primaryLabel}<ArrowRight size={18} aria-hidden="true" /></a>}
            {visible.includes("contact") && <a href="#contact" className="btn btn-quiet">{data.secondaryLabel}</a>}
          </div>
          {data.platforms.length > 0 && (
            <ul className="mt-10 flex flex-wrap text-[.8125rem] font-semibold tracking-[.14em] text-muted" aria-label="Platforms" data-hero>
              {data.platforms.map((p) => <li key={p} className="border-line not-first:border-l not-first:pl-5 pr-5">{p}</li>)}
            </ul>
          )}
        </div>
        <div data-hero className="min-w-0"><div data-parallax="5"><HeroMedia data={data} /></div></div>
      </div>
      <div className="scroll-cue absolute bottom-7 left-1/2 hidden h-12 w-px overflow-hidden bg-line lg:block" aria-hidden="true" data-hero>
        <span className="block h-full w-full bg-accent" />
      </div>
    </section>
  );
}
