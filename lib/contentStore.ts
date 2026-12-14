import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { defaultSite } from "@/data/siteConfig";
import { parseSite, type SiteConfig } from "./schema";

/**
 * Where published content lives.
 * - supabase: for Vercel, Netlify and other serverless hosts
 * - file: for a single server with a persistent disk, or local use
 * - none: publishing is switched off and the site shows its built-in content
 */
export type StoreKind = "supabase" | "file" | "none";

export function storeKind(): StoreKind {
  const wanted = process.env.CONTENT_STORE;
  if (wanted === "file") return "file";
  if (wanted === "supabase" && process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return "supabase";
  return "none";
}

const dir = () => path.resolve(/* turbopackIgnore: true */ process.env.CONTENT_DIR || ".data");
const supa = (p: string, init: RequestInit = {}) =>
  fetch(`${process.env.SUPABASE_URL}${p}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    headers: {
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY!,
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
      ...init.headers,
    },
  });

/** Always resolves: bad or unreachable content falls back to the built-in site rather than breaking the page. */
export async function readSite(): Promise<SiteConfig> {
  try {
    let raw: unknown;
    const kind = storeKind();
    if (kind === "file") raw = JSON.parse(await readFile(path.join(dir(), "site.json"), "utf8"));
    if (kind === "supabase") {
      const r = await supa("/rest/v1/site_content?id=eq.live&select=data");
      if (!r.ok) throw new Error(`Supabase responded ${r.status}`);
      raw = ((await r.json()) as { data: unknown }[])[0]?.data;
    }
    if (!raw) return defaultSite;
    const parsed = parseSite(raw);
    if (parsed.ok) return parsed.data;
    console.error("[content] Published content is invalid, using built-in content:", parsed.error);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") console.error("[content] Could not read published content:", e);
  }
  return defaultSite;
}

export async function writeSite(data: SiteConfig): Promise<void> {
  const kind = storeKind();
  if (kind === "file") {
    await mkdir(dir(), { recursive: true });
    const tmp = path.join(dir(), `site.${randomUUID()}.tmp`);
    await writeFile(tmp, JSON.stringify(data, null, 2));
    await rename(tmp, path.join(dir(), "site.json"));
    return;
  }
  if (kind === "supabase") {
    const r = await supa("/rest/v1/site_content", {
      method: "POST",
      headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ id: "live", data, updated_at: new Date().toISOString() }),
    });
    if (!r.ok) throw new Error(`Supabase responded ${r.status}`);
    return;
  }
  throw new Error("No content store is configured");
}

/** File types are decided by their first bytes, never by the name or type the browser sent. */
export function sniff(b: Uint8Array): { ext: string; type: string } | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return { ext: "png", type: "image/png" };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", type: "image/webp" };
  if (ascii(4, 8) === "ftyp") return ascii(8, 12) === "avif" ? { ext: "avif", type: "image/avif" } : { ext: "mp4", type: "video/mp4" };
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { ext: "webm", type: "video/webm" };
  return null;
}

export const MEDIA_NAME = /^[0-9a-f-]{36}\.(png|jpg|webp|avif|mp4|webm)$/;
export const MEDIA_TYPES: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", webp: "image/webp", avif: "image/avif", mp4: "video/mp4", webm: "video/webm",
};

export async function saveMedia(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const kind = sniff(bytes);
  if (!kind) throw new TypeError("Use a PNG, JPG, WebP, AVIF, MP4 or WebM file.");
  const name = `${randomUUID()}.${kind.ext}`;
  if (storeKind() === "file") {
    await mkdir(path.join(dir(), "media"), { recursive: true });
    await writeFile(path.join(dir(), "media", name), bytes);
    return `/api/media/${name}`;
  }
  if (storeKind() === "supabase") {
    const r = await supa(`/storage/v1/object/site-media/${name}`, {
      method: "POST", headers: { "Content-Type": kind.type, "Cache-Control": "max-age=31536000" }, body: bytes,
    });
    if (!r.ok) throw new Error(`Supabase storage responded ${r.status}`);
    return `${process.env.SUPABASE_URL}/storage/v1/object/public/site-media/${name}`;
  }
  throw new Error("No content store is configured");
}

export const mediaPath = (name: string) => path.join(dir(), "media", name);
