import type { ReactNode } from "react";
import { themeCss } from "@/lib/theme";
import type { SectionId, SiteConfig } from "@/types";
import { AboutStudio } from "./AboutStudio";
import { AnimatedMarquee } from "./AnimatedMarquee";
import { CinematicIntro } from "./CinematicIntro";
import { ContactForm } from "./ContactForm";
import { DevelopmentTimeline } from "./DevelopmentTimeline";
import { Expertise } from "./Expertise";
import { Footer } from "./Footer";
import { GameShowcase } from "./GameShowcase";
import { Hero } from "./Hero";
import { MotionRoot } from "./MotionRoot";
import { Navbar } from "./Navbar";

/** Renders the whole site from its settings: on the server for visitors, and live inside the editor's preview. */
export function SiteRenderer({ site, canSend, preview = false }: { site: SiteConfig; canSend: boolean; preview?: boolean }) {
  const shown = site.sections.filter((s) => s.visible);
  const visible = shown.map((s) => s.id);
  const render: Record<SectionId, (space: number) => ReactNode> = {
    hero: (space) => <Hero key="hero" data={site.hero} space={space} visible={visible} />,
    marquee: (space) => <AnimatedMarquee key="marquee" data={site.marquee} space={space} />,
    games: (space) => <GameShowcase key="games" data={site.games} space={space} />,
    expertise: (space) => <Expertise key="expertise" data={site.expertise} space={space} />,
    about: (space) => <AboutStudio key="about" data={site.about} space={space} showCta={visible.includes("contact")} />,
    journey: (space) => <DevelopmentTimeline key="journey" data={site.journey} space={space} />,
    contact: (space) => <ContactForm key="contact" data={site.contact} studio={site.brand.name} space={space} canSend={canSend} />,
  };
  // Scroll effects are rebuilt only when something that moves them changes.
  const layoutKey = JSON.stringify([site.sections, site.typography, site.motion, site.games.items.length, site.expertise.items.length, site.journey.items.length]);
  return (
    <>
      <style>{themeCss(site)}</style>
      {!preview && site.motion.intro && <CinematicIntro video={site.hero.video} videoSmall={site.hero.videoSmall} logo={site.brand.logo} />}
      <MotionRoot layoutKey={layoutKey} intensity={site.motion.intensity} smooth={site.motion.smoothScroll && !preview}>
        <a href="#main" className="skip-link">Skip to content</a>
        <Navbar brand={site.brand} nav={site.nav} visible={visible} />
        <main id="main" tabIndex={-1}>{shown.map((s) => render[s.id](s.spacing))}</main>
        <Footer site={site} visible={visible} />
      </MotionRoot>
    </>
  );
}
