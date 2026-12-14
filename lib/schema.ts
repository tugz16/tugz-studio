import { z } from "zod";

/** Single source of truth for everything the owner can edit. Used by the server and the editor only. */
const text = (max: number) => z.string().max(max);
const id = z.string().regex(/^[a-z0-9-]{1,60}$/i);
const hex = z.string().regex(/^#[0-9a-f]{6}$/i, "Use a 6-digit hex colour such as #FF830E");

/** Rejects javascript:, protocol-relative and other unsafe addresses. */
export const isSafeHref = (v: string) =>
  v === "" || /^#[\w-]+$/.test(v) || /^\/(?!\/|\\)/.test(v) || /^https:\/\/[^\s]+$/i.test(v);
const href = z.string().max(2000).refine(isSafeHref, "Use https://…, a /path, or #section");
/** Media may also be an embedded image while a draft is being edited offline. */
const media = z.string().max(1_500_000).refine(
  (v) => isSafeHref(v) || /^data:image\/(webp|png|jpeg);base64,[a-z0-9+/=]+$/i.test(v),
  "Use an uploaded file, a /path, or an https:// address",
);
const email = z.union([z.literal(""), z.email().max(200)]);

export const SECTION_IDS = ["hero", "marquee", "games", "expertise", "about", "journey", "contact"] as const;
export const ICONS = ["gamepad", "layout", "box", "rocket", "search", "pen", "code", "flag", "sparkles", "smartphone"] as const;

export const gameSchema = z.object({
  id,
  title: text(80),
  category: text(80),
  platforms: z.array(text(30)).max(8),
  status: text(24),
  note: text(160),
  description: text(600),
  features: z.array(text(120)).max(12),
  direction: text(600),
  image: media,
  imageAlt: text(240),
  gallery: z.array(z.object({ src: media, alt: text(240) })).max(8),
});

export const siteSchema = z.object({
  version: z.literal(1),
  brand: z.object({
    name: text(60),
    tagline: text(80),
    secondaryTagline: text(80),
    logo: media,
    colors: z.object({ deep: hex, background: hex, surface: hex, border: hex, accent: hex, text: hex, muted: hex }),
  }),
  seo: z.object({ title: text(90), description: text(220) }),
  typography: z.object({
    headlineFont: z.enum(["inter", "rajdhani", "space-grotesk"]),
    headlineScale: z.number().min(0.7).max(1.25),
    bodyScale: z.number().min(0.9).max(1.25),
  }),
  motion: z.object({ intensity: z.number().min(0).max(1.5), intro: z.boolean(), smoothScroll: z.boolean() }),
  nav: z.object({
    links: z.array(z.object({ id, label: text(24), target: z.enum(SECTION_IDS) })).max(6),
    ctaLabel: text(30),
  }),
  sections: z
    .array(z.object({ id: z.enum(SECTION_IDS), visible: z.boolean(), spacing: z.number().min(0.4).max(1.6) }))
    .length(SECTION_IDS.length)
    .refine((s) => new Set(s.map((x) => x.id)).size === SECTION_IDS.length, "Each section must appear exactly once"),
  hero: z.object({
    label: text(80), headline: text(80), accent: text(40), description: text(320),
    primaryLabel: text(40), secondaryLabel: text(40), platforms: z.array(text(20)).max(6),
    video: media, videoSmall: media, poster: media, panelLabel: text(40), backgroundVideo: media,
  }),
  marquee: z.object({ items: z.array(text(60)).min(1).max(12), seconds: z.number().min(12).max(120) }),
  games: z.object({
    label: text(60), headline: text(80), accent: text(40), description: text(320), featuredId: z.string().max(60),
    exploreLabel: text(40), items: z.array(gameSchema).max(12),
  }),
  expertise: z.object({
    label: text(60), headline: text(80), accent: text(40),
    items: z.array(z.object({ id, step: text(24), title: text(60), description: text(320), icon: z.enum(ICONS) })).max(8),
  }),
  about: z.object({
    label: text(60), headline: text(80), accent: text(40), description: text(600), ctaLabel: text(40), image: media, imageAlt: text(240), caption: text(60),
  }),
  journey: z.object({
    label: text(60), headline: text(80), accent: text(40),
    items: z.array(z.object({ id, title: text(40), description: text(320), icon: z.enum(ICONS) })).max(6),
  }),
  contact: z.object({
    label: text(60), headline: text(80), accent: text(40), description: text(320),
    projectTypes: z.array(text(40)).min(1).max(10), submitLabel: text(40), email, phone: text(40),
  }),
  footer: z.object({
    copyright: text(120), privacyUrl: href,
    social: z.array(z.object({ id, platform: text(30), url: href })).max(8),
  }),
});

export type SiteConfig = z.infer<typeof siteSchema>;
export type Game = z.infer<typeof gameSchema>;
export type SectionId = (typeof SECTION_IDS)[number];
export type IconName = (typeof ICONS)[number];

export function parseSite(input: unknown): { ok: true; data: SiteConfig } | { ok: false; error: string } {
  const r = siteSchema.safeParse(input);
  if (r.success) return { ok: true, data: r.data };
  const issue = r.error.issues[0];
  return { ok: false, error: `${issue.path.join(" › ") || "Settings"}: ${issue.message}` };
}

/** Embedded draft images must be uploaded before they can go live. */
export const hasEmbeddedMedia = (c: SiteConfig) => JSON.stringify(c).includes('"data:image/');
