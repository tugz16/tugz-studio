import type { SiteConfig } from "@/types";

const FONTS = { inter: "var(--font-inter)", rajdhani: "var(--font-rajdhani)", "space-grotesk": "var(--font-grotesk)" };

/** Owner settings become CSS variables. Every value is checked by the schema before it reaches this point. */
export function themeCss({ brand: { colors: c }, typography: t }: SiteConfig): string {
  return `:root{--c-deep:${c.deep};--c-bg:${c.background};--c-surface:${c.surface};--c-border:${c.border};--c-accent:${c.accent};--c-text:${c.text};--c-muted:${c.muted};--font-head:${FONTS[t.headlineFont]};--hs:${t.headlineScale};--bs:${t.bodyScale}}`;
}
