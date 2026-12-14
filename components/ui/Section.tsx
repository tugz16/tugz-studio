import type { CSSProperties, ReactNode } from "react";
import type { SectionId } from "@/types";
import { Headline } from "./Headline";

export function Section({ id, space, className = "", labelledBy, children }: { id: SectionId; space: number; className?: string; labelledBy?: string; children: ReactNode }) {
  return (
    <section id={id} data-section={id} aria-label={labelledBy} className={`section ${className}`} style={{ "--space": space } as CSSProperties}>
      <div className="container-site">{children}</div>
    </section>
  );
}

export function SectionIntro({ label, headline, accent, description }: { label: string; headline: string; accent: string; description?: string }) {
  return (
    <div className="mb-10 grid items-end gap-x-16 gap-y-6 md:mb-16 lg:grid-cols-[1.5fr_1fr]">
      <div>
        <p className="label" data-reveal>{label}</p>
        <Headline text={headline} accent={accent} className="mt-5 text-section" />
      </div>
      {description && <p className="body-text max-w-[46ch] lg:justify-self-end lg:pb-2" data-reveal>{description}</p>}
    </div>
  );
}
