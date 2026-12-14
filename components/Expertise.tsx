import type { SiteConfig } from "@/types";
import { Icon } from "./ui/Icon";
import { Section, SectionIntro } from "./ui/Section";

export function Expertise({ data, space }: { data: SiteConfig["expertise"]; space: number }) {
  return (
    <Section id="expertise" space={space} labelledBy="Expertise">
      <SectionIntro label={data.label} headline={data.headline} accent={data.accent} />
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" data-stagger>
        {data.items.map((s) => (
          <li key={s.id} className="service-wrap">
            <article className="service-card flex h-full flex-col p-7" data-tilt>
              <div className="flex items-center justify-between text-accent">
                <span className="icon"><Icon name={s.icon} size={34} /></span>
                <span className="text-xs font-semibold tracking-[.14em] text-muted">{s.step}</span>
              </div>
              <h3 className="mt-14 text-xl font-extrabold tracking-tight lg:mt-24">{s.title}</h3>
              <p className="mt-3 leading-relaxed text-muted">{s.description}</p>
            </article>
          </li>
        ))}
      </ul>
    </Section>
  );
}
