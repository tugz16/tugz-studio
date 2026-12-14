import type { SiteConfig } from "@/types";
import { Icon } from "./ui/Icon";
import { Section, SectionIntro } from "./ui/Section";

export function DevelopmentTimeline({ data, space }: { data: SiteConfig["journey"]; space: number }) {
  return (
    <Section id="journey" space={space} labelledBy="The development journey">
      <SectionIntro label={data.label} headline={data.headline} accent={data.accent} />
      <div className="relative" data-timeline>
        <div className="absolute top-0 bottom-0 left-7 w-px bg-line lg:top-7 lg:right-0 lg:bottom-auto lg:left-0 lg:h-px lg:w-auto" aria-hidden="true">
          <div className="absolute inset-y-0 -left-px w-[3px] origin-top bg-accent lg:inset-x-0 lg:inset-y-auto lg:-top-px lg:left-0 lg:h-[3px] lg:w-full lg:origin-left" data-timeline-fill />
        </div>
        <ol className="grid gap-12 lg:auto-cols-fr lg:grid-flow-col lg:gap-8" data-stagger>
          {data.items.map((s, i) => (
            <li key={s.id} data-milestone className="group flex gap-6 lg:block">
              <span className="milestone-dot shrink-0"><Icon name={s.icon} size={22} /></span>
              <div className="pt-1 lg:pt-9">
                <p className="text-sm font-semibold text-muted">Stage {String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-2 text-2xl font-extrabold tracking-tight">{s.title}</h3>
                <p className="mt-3 max-w-[40ch] leading-relaxed text-muted">{s.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
