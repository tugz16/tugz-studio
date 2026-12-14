"use client";
import type { ReactNode } from "react";
import type { Path } from "@/lib/editorState";
import { ICONS } from "@/lib/schema";
import type { Game, IconName, SectionId, SiteConfig } from "@/types";
import { Choice, Color, Group, List, Media, Range, StringList, Text, Toggle } from "./fields";

export const SECTION_NAMES: Record<SectionId, string> = { hero: "Hero", marquee: "Capabilities marquee", games: "Game Lab", expertise: "Expertise", about: "Inside the studio", journey: "Development journey", contact: "Contact" };
export const SITE_PANELS = { brand: "Brand and colors", type: "Typography", motion: "Animation", nav: "Navigation", footer: "Footer and social", seo: "Search and sharing" } as const;
export type PanelId = SectionId | keyof typeof SITE_PANELS;

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}`;
const icons = ICONS.map((i) => ({ value: i, label: i[0].toUpperCase() + i.slice(1) }));
const ACCENT = "Must match part of the headline exactly. It shows in the accent color.";

export function Panel({ id, site, set, canUpload }: { id: PanelId; site: SiteConfig; set: (path: Path, value: unknown) => void; canUpload: boolean }) {
  const at = site.sections.findIndex((s) => s.id === id);
  const section = site.sections[at];
  /** A text field bound to one setting. */
  const t = (label: string, path: Path, o: { area?: boolean; hint?: string; max?: number } = {}) => (
    <Text key={path.join(".")} label={label} {...o} value={String(path.reduce<unknown>((v, k) => (v as Record<string | number, unknown>)[k], site))} onChange={(v) => set(path, v)} />
  );
  const heading = (s: "games" | "expertise" | "about" | "journey" | "contact", desc = true) => (
    <Group title="Text">
      {t("Section label", [s, "label"], { max: 60 })}
      {t("Headline", [s, "headline"], { area: true, max: 80, hint: "Press Enter to start a new line." })}
      {t("Highlighted words", [s, "accent"], { max: 40, hint: ACCENT })}
      {desc && t("Description", [s, "description"], { area: true, max: s === "about" ? 600 : 320 })}
    </Group>
  );

  const body: Record<PanelId, () => ReactNode> = {
    hero: () => (
      <>
        <Group title="Text">
          {t("Small label", ["hero", "label"], { max: 80 })}
          {t("Headline", ["hero", "headline"], { area: true, max: 80, hint: "Press Enter to start a new line." })}
          {t("Highlighted words", ["hero", "accent"], { max: 40, hint: ACCENT })}
          {t("Description", ["hero", "description"], { area: true, max: 320 })}
          {t("Main button", ["hero", "primaryLabel"], { max: 40 })}
          {t("Second button", ["hero", "secondaryLabel"], { max: 40 })}
        </Group>
        <Group title="Platforms"><StringList noun="platform" max={6} items={site.hero.platforms} onChange={(v) => set(["hero", "platforms"], v)} /></Group>
        <Group title="Logo video panel">
          {t("Panel label", ["hero", "panelLabel"], { max: 40 })}
          <Media kind="video" label="Video" canUpload={canUpload} value={site.hero.video} onChange={(v) => set(["hero", "video"], v)} />
          <Media kind="video" label="Smaller video for phones" optional canUpload={canUpload} value={site.hero.videoSmall} onChange={(v) => set(["hero", "videoSmall"], v)} />
          <Media label="Still image" canUpload={canUpload} value={site.hero.poster} onChange={(v) => set(["hero", "poster"], v)} />
        </Group>
        <Group title="Background video"><Media kind="video" label="Video behind the hero (optional)" optional canUpload={canUpload} value={site.hero.backgroundVideo} onChange={(v) => set(["hero", "backgroundVideo"], v)} /></Group>
      </>
    ),
    marquee: () => (
      <Group title="Moving text">
        <StringList noun="phrase" max={12} min={1} items={site.marquee.items} onChange={(v) => set(["marquee", "items"], v)} />
        <Range label="Time per loop" min={12} max={120} step={2} value={site.marquee.seconds} show={(v) => `${v} s`} onChange={(v) => set(["marquee", "seconds"], v)} />
      </Group>
    ),
    games: () => (
      <>
        {heading("games")}
        <Group title="Games">
          <Choice label="Featured game (shown first)" value={site.games.featuredId} options={site.games.items.map((g) => ({ value: g.id, label: g.title }))} onChange={(v) => set(["games", "featuredId"], v)} />
          <List<Game>
            noun="game" max={12} items={site.games.items} label={(g) => g.title} onChange={(v) => set(["games", "items"], v)}
            create={() => ({ id: uid("game"), title: "NEW GAME", category: "Category", platforms: ["Android"], status: "CONCEPT", note: "", description: "Describe the game.", features: [], direction: "", image: "/branding/tugz-logo-scene.webp", imageAlt: "", gallery: [] })}
            render={(g, up) => {
              const f = (label: string, k: "title" | "category" | "status" | "note" | "description" | "direction" | "imageAlt", o: { area?: boolean; hint?: string; max: number }) => <Text label={label} {...o} value={g[k]} onChange={(v) => up({ ...g, [k]: v })} />;
              return (
                <>
                  {f("Title", "title", { max: 80 })}
                  {f("Category", "category", { max: 80 })}
                  {f("Status badge", "status", { max: 24, hint: "Keep CONCEPT until the game is released." })}
                  {f("Note under the title", "note", { max: 160 })}
                  {f("Description", "description", { area: true, max: 600 })}
                  <Media label="Artwork" canUpload={canUpload} value={g.image} onChange={(v) => up({ ...g, image: v })} />
                  {f("Artwork description", "imageAlt", { max: 240, hint: "Read aloud by screen readers." })}
                  <p className="text-[.8125rem] text-muted">Platforms</p>
                  <StringList noun="platform" max={8} items={g.platforms} onChange={(v) => up({ ...g, platforms: v })} />
                  <p className="text-[.8125rem] text-muted">Concept features</p>
                  <List noun="feature" max={12} items={g.features} label={(x) => x} create={() => "New feature"} onChange={(v) => up({ ...g, features: v })} render={(x, s) => <Text label="Text" max={120} value={x} onChange={s} />} />
                  {f("Visual direction", "direction", { area: true, max: 600 })}
                  <p className="text-[.8125rem] text-muted">Gallery</p>
                  <List noun="picture" max={8} items={g.gallery} label={(x, i) => x.alt || `Picture ${i + 1}`} create={() => ({ src: "/branding/tugz-logo-scene.webp", alt: "" })} onChange={(v) => up({ ...g, gallery: v })}
                    render={(x, s) => (<><Media label="Image" canUpload={canUpload} value={x.src} onChange={(v) => s({ ...x, src: v })} /><Text label="Description" max={240} value={x.alt} onChange={(v) => s({ ...x, alt: v })} /></>)} />
                </>
              );
            }}
          />
          {t("Details button", ["games", "exploreLabel"], { max: 40 })}
        </Group>
      </>
    ),
    expertise: () => (
      <>
        {heading("expertise", false)}
        <Group title="Service cards">
          <List noun="card" max={8} items={site.expertise.items} label={(s) => s.title} onChange={(v) => set(["expertise", "items"], v)}
            create={() => ({ id: uid("card"), step: `0${site.expertise.items.length + 1} / NEW`, title: "NEW SERVICE", description: "Describe the service.", icon: "sparkles" as IconName })}
            render={(s, up) => (<>
              <Text label="Small label" max={24} value={s.step} onChange={(v) => up({ ...s, step: v })} />
              <Text label="Title" max={60} value={s.title} onChange={(v) => up({ ...s, title: v })} />
              <Text label="Description" area max={320} value={s.description} onChange={(v) => up({ ...s, description: v })} />
              <Choice label="Icon" value={s.icon} options={icons} onChange={(v) => up({ ...s, icon: v as IconName })} />
            </>)} />
        </Group>
      </>
    ),
    about: () => (
      <>
        {heading("about")}
        <Group title="Image and button">
          {t("Button", ["about", "ctaLabel"], { max: 40 })}
          <Media label="Image" canUpload={canUpload} value={site.about.image} onChange={(v) => set(["about", "image"], v)} />
          {t("Image description", ["about", "imageAlt"], { max: 240 })}
          {t("Image caption", ["about", "caption"], { max: 60 })}
        </Group>
      </>
    ),
    journey: () => (
      <>
        {heading("journey", false)}
        <Group title="Stages">
          <List noun="stage" max={6} items={site.journey.items} label={(s) => s.title} onChange={(v) => set(["journey", "items"], v)}
            create={() => ({ id: uid("stage"), title: "NEW STAGE", description: "Describe the stage.", icon: "flag" as IconName })}
            render={(s, up) => (<>
              <Text label="Title" max={40} value={s.title} onChange={(v) => up({ ...s, title: v })} />
              <Text label="Description" area max={320} value={s.description} onChange={(v) => up({ ...s, description: v })} />
              <Choice label="Icon" value={s.icon} options={icons} onChange={(v) => up({ ...s, icon: v as IconName })} />
            </>)} />
        </Group>
      </>
    ),
    contact: () => (
      <>
        {heading("contact")}
        <Group title="Contact details">
          {t("Email", ["contact", "email"], { max: 200, hint: "Leave empty to hide it from the site." })}
          {t("Phone", ["contact", "phone"], { max: 40 })}
        </Group>
        <Group title="Form">
          {t("Button", ["contact", "submitLabel"], { max: 40 })}
          <StringList noun="project type" max={10} min={1} items={site.contact.projectTypes} onChange={(v) => set(["contact", "projectTypes"], v)} />
        </Group>
      </>
    ),
    brand: () => (
      <>
        <Group title="Company">
          {t("Name", ["brand", "name"], { max: 60 })}
          {t("Tagline", ["brand", "tagline"], { max: 80 })}
          {t("Second tagline", ["brand", "secondaryTagline"], { max: 80 })}
          <Media label="Logo" canUpload={canUpload} value={site.brand.logo} onChange={(v) => set(["brand", "logo"], v)} />
        </Group>
        <Group title="Colors">
          {([["accent", "Accent"], ["background", "Background"], ["deep", "Deep background"], ["surface", "Panels"], ["border", "Borders"], ["text", "Text"], ["muted", "Quiet text"]] as const).map(([k, l]) => <Color key={k} label={l} value={site.brand.colors[k]} onChange={(v) => set(["brand", "colors", k], v)} />)}
        </Group>
      </>
    ),
    type: () => (
      <Group title="Text sizes">
        <Choice label="Headline font" value={site.typography.headlineFont} options={[{ value: "inter", label: "Inter" }, { value: "rajdhani", label: "Rajdhani" }, { value: "space-grotesk", label: "Space Grotesk" }]} onChange={(v) => set(["typography", "headlineFont"], v)} />
        <Range label="Headline size" min={0.7} max={1.25} step={0.01} value={site.typography.headlineScale} onChange={(v) => set(["typography", "headlineScale"], v)} />
        <Range label="Body text size" min={0.9} max={1.25} step={0.01} value={site.typography.bodyScale} onChange={(v) => set(["typography", "bodyScale"], v)} />
      </Group>
    ),
    motion: () => (
      <Group title="Movement">
        <Range label="Animation intensity" min={0} max={1.5} step={0.05} value={site.motion.intensity} show={(v) => (v ? `${Math.round(v * 100)}%` : "Off")} onChange={(v) => set(["motion", "intensity"], v)} />
        <Toggle label="Cinematic intro" value={site.motion.intro} onChange={(v) => set(["motion", "intro"], v)} />
        <Toggle label="Smooth scrolling on desktop" value={site.motion.smoothScroll} onChange={(v) => set(["motion", "smoothScroll"], v)} />
        <p className="text-xs leading-relaxed text-muted">The intro and smooth scrolling run on the live site, not in this preview. Visitors who ask their device for less motion always get a still page.</p>
      </Group>
    ),
    nav: () => (
      <Group title="Menu">
        <List noun="link" max={6} items={site.nav.links} label={(l) => l.label} onChange={(v) => set(["nav", "links"], v)} create={() => ({ id: uid("link"), label: "New link", target: "journey" as SectionId })}
          render={(l, up) => (<>
            <Text label="Label" max={24} value={l.label} onChange={(v) => up({ ...l, label: v })} />
            <Choice label="Goes to" value={l.target} options={Object.entries(SECTION_NAMES).map(([value, label]) => ({ value, label }))} onChange={(v) => up({ ...l, target: v as SectionId })} />
          </>)} />
        {t("Highlighted button", ["nav", "ctaLabel"], { max: 30 })}
      </Group>
    ),
    footer: () => (
      <>
        <Group title="Footer">
          {t("Copyright", ["footer", "copyright"], { max: 120 })}
          {t("Privacy policy address", ["footer", "privacyUrl"], { hint: "Hidden until you add an address." })}
        </Group>
        <Group title="Social links">
          <List noun="social link" max={8} items={site.footer.social} label={(s) => s.platform} onChange={(v) => set(["footer", "social"], v)} create={() => ({ id: uid("social"), platform: "Facebook", url: "" })}
            render={(s, up) => (<>
              <Text label="Name" max={30} value={s.platform} onChange={(v) => up({ ...s, platform: v })} />
              <Text label="Address" hint="Starts with https://. Hidden while empty." value={s.url} onChange={(v) => up({ ...s, url: v.trim() })} />
            </>)} />
        </Group>
      </>
    ),
    seo: () => (
      <Group title="Search results">
        {t("Page title", ["seo", "title"], { area: true, max: 90 })}
        {t("Description", ["seo", "description"], { area: true, max: 220 })}
      </Group>
    ),
  };

  return (
    <>
      {section && (
        <Group title="Layout">
          <Toggle label="Show this section" value={section.visible} onChange={(v) => set(["sections", at, "visible"], v)} />
          <Range label="Spacing" min={0.4} max={1.6} step={0.05} value={section.spacing} onChange={(v) => set(["sections", at, "spacing"], v)} />
        </Group>
      )}
      {body[id]()}
    </>
  );
}
