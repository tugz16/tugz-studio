import { ArrowRight } from "lucide-react";
import type { SiteConfig } from "@/types";
import { Headline } from "./ui/Headline";
import { Section } from "./ui/Section";
import { SmartImage } from "./ui/SmartImage";

export function AboutStudio({ data, space, showCta }: { data: SiteConfig["about"]; space: number; showCta: boolean }) {
  return (
    <Section id="about" space={space} className="bg-deep" labelledBy="Inside the studio">
      <div className="grid items-center gap-x-16 gap-y-14 lg:grid-cols-[1.12fr_1fr]">
        <figure className="corners relative" data-reveal>
          <div className="relative aspect-[3/2] overflow-hidden border border-line bg-bg lg:aspect-[5/4]">
            <div className="absolute inset-x-0 -inset-y-[7%]"><div className="absolute inset-0" data-parallax="5"><SmartImage src={data.image} alt={data.imageAlt} sizes="(max-width: 1023px) 95vw, 900px" className="object-cover" /></div></div>
          </div>
          {data.caption && <figcaption className="absolute bottom-0 left-0 bg-accent px-5 py-3 text-xs font-bold tracking-[.16em] text-deep">{data.caption}</figcaption>}
        </figure>
        <div>
          <p className="label" data-reveal>{data.label}</p>
          <Headline text={data.headline} accent={data.accent} className="text-section mt-6" />
          <p className="body-text mt-8 max-w-[46ch]" data-reveal>{data.description}</p>
          {showCta && <div className="mt-9" data-reveal><a href="#contact" className="btn">{data.ctaLabel}<ArrowRight size={18} aria-hidden="true" /></a></div>}
        </div>
      </div>
    </Section>
  );
}
