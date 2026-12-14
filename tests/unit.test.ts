import { randomBytes, scryptSync } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as contact } from "@/app/api/contact/route";
import { defaultSite } from "@/data/siteConfig";
import { createSession, sameOrigin, validSession, verifyPassword } from "@/lib/auth";
import { readSite, saveMedia, sniff, writeSite } from "@/lib/contentStore";
import { move, reducer, setIn, startHistory } from "@/lib/editorState";
import { formatInquiry, validateInquiry } from "@/lib/inquiry";
import { allow } from "@/lib/rateLimit";
import { hasEmbeddedMedia, isSafeHref, parseSite } from "@/lib/schema";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const good = { name: "Test Person", email: "person@example.com", projectType: "Mobile game", description: "A racing game for phones." };

describe("site settings", () => {
  it("accepts the built-in content", () => expect(parseSite(defaultSite)).toEqual({ ok: true, data: defaultSite }));
  it("rejects unsafe links, colours and duplicate sections", () => {
    expect(parseSite(setIn(defaultSite, ["footer", "privacyUrl"], "javascript:alert(1)")).ok).toBe(false);
    expect(parseSite(setIn(defaultSite, ["brand", "colors", "accent"], "red;}body{display:none")).ok).toBe(false);
    expect(parseSite(setIn(defaultSite, ["sections", 1, "id"], "hero")).ok).toBe(false);
    expect(parseSite({}).ok).toBe(false);
  });
  it("knows which addresses are safe", () => {
    for (const v of ["", "#games", "/a.mp4", "https://example.com/x"]) expect(isSafeHref(v)).toBe(true);
    for (const v of ["//evil.example", "/\\evil.example", "http://example.com", "data:text/html,x"]) expect(isSafeHref(v)).toBe(false);
  });
  it("spots images that exist only in a draft", () => {
    expect(hasEmbeddedMedia(defaultSite)).toBe(false);
    expect(hasEmbeddedMedia(setIn(defaultSite, ["about", "image"], "data:image/webp;base64,AAAA"))).toBe(true);
  });
});

describe("editor history", () => {
  it("undoes, redoes and groups typing in one field", () => {
    let h = startHistory(defaultSite);
    h = reducer(h, { type: "set", path: ["hero", "label"], value: "A", at: 1000 });
    h = reducer(h, { type: "set", path: ["hero", "label"], value: "AB", at: 1200 });
    h = reducer(h, { type: "set", path: ["hero", "accent"], value: "X", at: 1300 });
    expect(h.past).toHaveLength(2);
    h = reducer(reducer(h, { type: "undo" }), { type: "undo" });
    expect(h.present).toBe(defaultSite);
    h = reducer(h, { type: "redo" });
    expect(h.present.hero.label).toBe("AB");
  });
  it("moves list items and ignores impossible moves", () => {
    expect(move([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(move([1, 2], 0, -1)).toEqual([1, 2]);
  });
});

describe("admin access", () => {
  beforeEach(() => {
    const salt = randomBytes(16);
    vi.stubEnv("ADMIN_PASSWORD_HASH", `${salt.toString("hex")}:${scryptSync("unit-test-only", salt, 64).toString("hex")}`);
    vi.stubEnv("ADMIN_SESSION_SECRET", randomBytes(32).toString("hex"));
  });
  it("checks passwords", () => {
    expect(verifyPassword("unit-test-only")).toBe(true);
    expect(verifyPassword("wrong")).toBe(false);
    expect(verifyPassword("")).toBe(false);
  });
  it("rejects expired and altered sessions", () => {
    const { value } = createSession();
    expect(validSession(value)).toBe(true);
    expect(validSession(value, Date.now() + 9 * 3600_000)).toBe(false);
    expect(validSession(`9${value}`)).toBe(false);
    expect(validSession(undefined)).toBe(false);
  });
  it("blocks other sites", () => {
    const req = (origin?: string) => new Request("http://site.test/x", { headers: { host: "site.test", ...(origin ? { origin } : {}) } });
    expect(sameOrigin(req("http://site.test"))).toBe(true);
    expect(sameOrigin(req("http://evil.test"))).toBe(false);
    expect(sameOrigin(req())).toBe(false);
  });
});

describe("content store", () => {
  it("round-trips, and falls back to built-in content when the file is damaged", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "tugz-"));
    vi.stubEnv("CONTENT_STORE", "file");
    vi.stubEnv("CONTENT_DIR", dir);
    expect(await readSite()).toBe(defaultSite);
    const edited = setIn(defaultSite, ["hero", "label"], "EDITED");
    await writeSite(edited);
    expect((await readSite()).hero.label).toBe("EDITED");
    writeFileSync(path.join(dir, "site.json"), '{"version":1}');
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await readSite()).toBe(defaultSite);
  });
  it("identifies files by content and refuses others", async () => {
    expect(sniff(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))?.ext).toBe("png");
    await expect(saveMedia(new TextEncoder().encode("<svg onload=alert(1)>"))).rejects.toThrow(TypeError);
  });
});

describe("inquiries", () => {
  it("validates", () => {
    expect(validateInquiry(good)).toEqual({});
    expect(Object.keys(validateInquiry({ name: " ", email: "a@b", projectType: "", description: "short" }))).toEqual(["name", "email", "projectType", "description"]);
    expect(formatInquiry(good)).toContain("Email: person@example.com");
  });
  it("limits repeated requests", () => {
    expect([1, 2, 3].map(() => allow("k", 2, 1000, 5))).toEqual([true, true, false]);
    expect(allow("k", 2, 1000, 2000)).toBe(true);
  });

  let ip = 0;
  const send = async (body: object) => {
    const r = await contact(new Request("http://site.test/api/contact", { method: "POST", headers: { "x-real-ip": `10.0.0.${++ip}` }, body: JSON.stringify({ elapsed: 9000, ...body }) }));
    return { status: r.status, body: await r.json() };
  };
  const configure = () => { vi.stubEnv("RESEND_API_KEY", "test"); vi.stubEnv("CONTACT_FROM_EMAIL", "a@example.com"); vi.stubEnv("CONTACT_TO_EMAIL", "b@example.com"); };

  it("never claims success without an email service", async () => expect(await send(good)).toMatchObject({ status: 503, body: { sent: false } }));
  it("reports sent only when the provider accepts", async () => {
    configure();
    const f = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", f);
    expect(await send(good)).toEqual({ status: 200, body: { sent: true } });
    vi.stubGlobal("fetch", async () => new Response("no", { status: 500 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await send(good)).toMatchObject({ status: 502, body: { sent: false } });
    expect(f).toHaveBeenCalledOnce();
  });
  it("refuses spam and invalid input before contacting the provider", async () => {
    configure();
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect((await send({ ...good, website: "x" })).status).toBe(400);
    expect((await send({ ...good, elapsed: 10 })).status).toBe(400);
    expect((await send({ ...good, email: "nope" })).status).toBe(422);
    expect(f).not.toHaveBeenCalled();
  });
});
