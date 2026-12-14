// End-to-end checks against the production build, using installed Chrome. Run `npm run build` first.
// Uses a throwaway password and content folder, so it never touches real settings.
import { chromium, devices } from "playwright-core";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes, scryptSync } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const tmp = mkdtempSync(path.join(tmpdir(), "tugz-e2e-"));
// Publishing writes regenerated pages to this cache, so clear it before and after to keep the build as it was.
const clearCache = () => rmSync(".next/server/route-cache", { recursive: true, force: true });
clearCache();
const password = randomBytes(12).toString("hex");
const salt = randomBytes(16);
const serve = (port, env) => new Promise((ok, no) => {
  const p = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", String(port)], { env: { ...process.env, ...env } });
  p.stdout.on("data", (d) => /Ready/.test(d) && ok(p));
  p.stderr.on("data", (d) => process.stderr.write(d));
  p.on("exit", (c) => no(new Error(`server exited ${c}`)));
});
const blankEnv = { ADMIN_PASSWORD_HASH: "", ADMIN_SESSION_SECRET: "", CONTENT_STORE: "", RESEND_API_KEY: "" };
const servers = await Promise.all([
  serve(3198, blankEnv),
  serve(3199, { ...blankEnv, ADMIN_PASSWORD_HASH: `${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`, ADMIN_SESSION_SECRET: randomBytes(32).toString("hex"), CONTENT_STORE: "file", CONTENT_DIR: tmp }),
]);
const PLAIN = "http://localhost:3198", BASE = "http://localhost:3199";
const browser = await chromium.launch({ channel: "chrome" });
const problems = [];
let passed = 0, failed = 0;
const only = process.argv[2];

async function test(name, fn, { seen = true, ...opts } = {}) {
  if (only && !name.includes(only)) return;
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"], ...opts });
  if (seen) await ctx.addInitScript(() => sessionStorage.setItem("tugz-intro-seen", "1"));
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => problems.push(`${name}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/status of (4\d\d|5\d\d)|net::ERR_FAILED/.test(m.text()) && problems.push(`${name}: ${m.text()}`));
  try { await fn(page, ctx); passed++; console.log("  ok  ", name); }
  catch (e) { failed++; console.log("  FAIL", name, "\n      ", e.message.split("\n").slice(0, 6).join("\n       ")); }
  await ctx.close();
}
const wait = (p, ms) => p.waitForTimeout(ms);
const top = (p, id) => p.evaluate((i) => Math.round(document.getElementById(i).getBoundingClientRect().top), id);
const until = async (fn, ms = 6000) => { const end = Date.now() + ms; for (;;) { if (await fn()) return; if (Date.now() > end) throw new Error(`Timed out: ${fn}`); await new Promise((r) => setTimeout(r, 80)); } };

// ---- Intro
await test("intro plays the video, then reveals the page, once per session", async (p) => {
  await p.goto(PLAIN);
  await until(() => p.evaluate(() => document.querySelector(".intro video").currentTime > 0.5));
  assert.equal(await p.evaluate(() => document.activeElement.textContent), "Skip Intro");
  await p.waitForFunction(() => !document.documentElement.dataset.intro, null, { timeout: 12000 });
  await until(() => p.evaluate(() => getComputedStyle(document.querySelector("#hero .btn").parentElement).opacity === "1"));
  assert.equal(await p.locator("#site").getAttribute("inert"), null);
  await p.reload();
  assert.equal(await p.evaluate(() => document.documentElement.dataset.intro), undefined);
}, { seen: false });
for (const how of ["button", "Escape"]) await test(`intro can be skipped with ${how}`, async (p) => {
  await p.goto(PLAIN);
  await until(() => p.evaluate(() => document.activeElement.textContent === "Skip Intro"));
  if (how === "button") await p.getByRole("button", { name: "Skip Intro" }).click(); else await p.keyboard.press("Escape");
  await p.waitForFunction(() => !document.documentElement.dataset.intro, null, { timeout: 2000 });
}, { seen: false });
await test("intro falls back to the still logo if video fails", async (p) => {
  await p.route("**/*.mp4", (r) => r.abort());
  await p.goto(PLAIN);
  await p.locator(".intro img").waitFor();
  await p.waitForFunction(() => !document.documentElement.dataset.intro, null, { timeout: 5000 });
}, { seen: false });
await test("reduced motion: no intro, no marquee movement, everything visible", async (p) => {
  await p.goto(PLAIN);
  await wait(p, 600);
  const r = await p.evaluate(() => ({ intro: document.documentElement.dataset.intro, m: getComputedStyle(document.querySelector(".marquee-track")).animationName, vid: document.querySelector("#hero video").paused, hidden: [...document.querySelectorAll("main h1, main h2, main h3, main p, main li, main .line")].filter((e) => getComputedStyle(e).opacity === "0" || /matrix/.test(getComputedStyle(e).transform)).length }));
  assert.deepEqual(r, { intro: undefined, m: "none", vid: true, hidden: 0 });
}, { seen: false, reducedMotion: "reduce" });
await test("content is readable without JavaScript", async (p) => {
  await p.goto(PLAIN);
  assert.ok(await p.getByRole("heading", { level: 1 }).isVisible());
  assert.ok(await p.getByRole("heading", { name: "PINOY STREET LEGENDS" }).isVisible());
  assert.ok(await p.locator(".intro").isHidden());
}, { seen: false, javaScriptEnabled: false });

// ---- Page
await test("navigation links scroll to their sections and mark the active one", async (p) => {
  await p.goto(PLAIN);
  await wait(p, 900);
  for (const [label, id] of [["Games", "games"], ["Expertise", "expertise"], ["Studio", "about"], ["Start a Project", "contact"]]) {
    const link = p.getByRole("navigation", { name: "Main" }).getByRole("link", { name: label });
    await link.click();
    await until(async () => Math.abs(await top(p, id)) < 4);
    await until(async () => (await link.getAttribute("aria-current")) === "location");
  }
  await p.getByRole("link", { name: "Back to Top" }).click();
  await until(() => p.evaluate(() => scrollY < 4));
  await p.getByRole("link", { name: "Explore our games" }).click();
  await until(async () => Math.abs(await top(p, "games")) < 4);
});
await test("scroll reveals finish with all content visible", async (p) => {
  await p.goto(PLAIN);
  const h = await p.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= h; y += 400) { await p.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y); await wait(p, 90); }
  await wait(p, 1500);
  const hidden = await p.evaluate(() => [...document.querySelectorAll("[data-reveal],[data-stagger]>*,[data-hero]")].filter((e) => getComputedStyle(e).opacity !== "1").length);
  assert.equal(hidden, 0);
  assert.ok(await p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector("[data-timeline-fill]")).transform).a > 0.98), "timeline line is full");
});
await test("hero video pauses and plays; marquee pauses on hover and focus", async (p) => {
  await p.goto(PLAIN);
  await until(() => p.evaluate(() => document.querySelector("#hero video").currentTime > 0.2));
  await p.getByRole("button", { name: "Pause logo animation" }).click();
  assert.ok(await p.evaluate(() => document.querySelector("#hero video").paused));
  await p.getByRole("button", { name: "Play logo animation" }).click();
  await until(() => p.evaluate(() => !document.querySelector("#hero video").paused));
  const state = () => p.evaluate(() => getComputedStyle(document.querySelector(".marquee-track")).animationPlayState);
  assert.equal(await state(), "running");
  await p.locator(".marquee").focus();
  assert.equal(await state(), "paused");
});
const current = (p) => p.locator("#games [aria-live]").textContent();
await test("carousel: buttons, thumbnails, arrow keys", async (p) => {
  await p.goto(PLAIN + "/#games");
  await wait(p, 900);
  await p.getByRole("button", { name: "Next game" }).click();
  await until(async () => (await current(p)).includes("2 of 3: REALM"));
  await wait(p, 900);
  assert.ok(await p.getByText("Proposed working title").isVisible());
  await p.getByRole("button", { name: "Show VERSE IDENTIFICATION" }).click();
  await until(async () => (await current(p)).startsWith("3"));
  assert.ok(await p.getByRole("button", { name: "Next game" }).isDisabled());
  await p.keyboard.press("ArrowLeft");
  await until(async () => (await current(p)).startsWith("2"));
  await p.getByRole("button", { name: "Previous game" }).click();
  await until(async () => (await current(p)).startsWith("1"));
});
await test("game details: opens, closes by Escape and button, returns focus", async (p) => {
  await p.goto(PLAIN + "/#games");
  await wait(p, 900);
  const open = p.getByRole("button", { name: /Explore concept PINOY/i });
  const dlg = p.getByRole("dialog", { name: "PINOY STREET LEGENDS" });
  await open.click();
  assert.ok(await dlg.getByText("Vehicle upgrades").isVisible());
  for (let i = 0; i < 4; i++) await p.keyboard.press("Tab");
  assert.ok(await p.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest("dialog")), "focus stays inside");
  await p.keyboard.press("Escape");
  await dlg.waitFor({ state: "hidden" });
  assert.match(await p.evaluate(() => document.activeElement.textContent), /EXPLORE CONCEPT/i);
  await open.click();
  await p.getByRole("button", { name: "Close details" }).click();
  await dlg.waitFor({ state: "hidden" });
  await until(() => p.evaluate(() => document.documentElement.style.overflow === ""), 1000);
});
await test("inquiry: validation, draft, copy, download, and no false 'sent'", async (p) => {
  await p.goto(PLAIN + "/#contact");
  await wait(p, 900);
  const submit = p.getByRole("button", { name: "Prepare project inquiry" });
  await submit.click();
  assert.equal(await p.locator("#contact [aria-invalid=true]").count(), 4);
  assert.equal(await p.evaluate(() => document.activeElement.name), "name");
  await p.getByLabel("Full name").fill("Test Person");
  await p.getByLabel("Email address").fill("not-an-email");
  await p.getByLabel("Project type").selectOption("PC game");
  await p.getByLabel("Project description").fill("A short test idea for a puzzle game.");
  await submit.click();
  assert.ok(await p.getByText("Enter a valid email address").isVisible());
  await p.getByLabel("Email address").fill("test@example.com");
  await submit.click();
  assert.ok(await p.getByText("It stays on this device until you share it.").isVisible());
  await p.getByRole("button", { name: "Copy draft" }).click();
  await p.getByText("Inquiry copied.").waitFor();
  assert.match(await p.evaluate(() => navigator.clipboard.readText()), /Project type: PC game/);
  const [file] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Download" }).click()]);
  assert.match(readFileSync(await file.path(), "utf8"), /puzzle game/);
  assert.equal(await p.getByRole("button", { name: "Send inquiry" }).count(), 0);
  assert.equal((await p.request.post(PLAIN + "/api/contact", { data: {} })).status(), 503);
});
await test("keyboard: skip link, then header in order, with a visible focus ring", async (p) => {
  await p.goto(PLAIN);
  await wait(p, 1200);
  const order = [];
  for (let i = 0; i < 6; i++) { await p.keyboard.press("Tab"); order.push(await p.evaluate(() => (document.activeElement.getAttribute("aria-label") ?? document.activeElement.textContent).trim())); }
  assert.deepEqual(order, ["Skip to content", "TUGZ Studio, back to start", "Games", "Expertise", "Studio", "Start a Project"]);
  assert.equal(await p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), "solid");
});
await test("mobile menu opens, closes after a choice, and by Escape", async (p) => {
  await p.goto(PLAIN);
  await wait(p, 1200);
  await p.getByRole("button", { name: "Open menu" }).tap();
  const menu = p.getByRole("navigation", { name: "Mobile" });
  await wait(p, 900);
  await menu.getByRole("link", { name: "Expertise" }).tap();
  await until(async () => Math.abs((await top(p, "expertise")) - 24) < 4);
  assert.ok(await menu.isHidden());
  await p.getByRole("button", { name: "Open menu" }).tap();
  await p.keyboard.press("Escape");
  assert.equal(await p.getByRole("button", { name: "Open menu" }).getAttribute("aria-expanded"), "false");
}, { ...devices["iPhone 13"], defaultBrowserType: undefined });
await test("carousel responds to a swipe", async (p, ctx) => {
  await p.goto(PLAIN);
  await p.locator("#games .swiper").scrollIntoViewIfNeeded();
  await wait(p, 1500);
  const b = await p.locator("#games .swiper").boundingBox();
  const cdp = await ctx.newCDPSession(p);
  const y = Math.max(120, b.y + 80), at = (x) => [{ x, y }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(320) });
  for (let x = 300; x >= 60; x -= 20) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(x) }); await wait(p, 16); }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await until(async () => (await current(p)).startsWith("2"));
}, { ...devices["iPhone 13"], defaultBrowserType: undefined });
for (const width of [3840, 1920, 1440, 1024, 768, 430, 375, 320]) await test(`layout fits at ${width}px`, async (p) => {
  await p.goto(PLAIN);
  await wait(p, 1300);
  const r = await p.evaluate(() => {
    const vis = (e) => { const s = getComputedStyle(e); return s.visibility !== "hidden" && s.display !== "none"; };
    const out = [...document.querySelectorAll("main h1 .line, main h2 .line, main p, main button, main a, main input, main select")].filter((e) => vis(e) && !e.closest(".marquee, .sr-only, .swiper-slide:not(.swiper-slide-active), [aria-hidden=true]") && !e.classList.contains("sr-only")).filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1 || e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow === "hidden"); }).map((e) => e.textContent.slice(0, 40));
    const clipped = [...document.querySelectorAll(".line-mask")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
    const small = [...document.querySelectorAll("main button, main a.btn, main input, main select")].filter((e) => vis(e) && e.offsetParent && !e.closest("[aria-hidden=true]") && e.getBoundingClientRect().height < 44).map((e) => e.textContent);
    return { over: document.documentElement.scrollWidth - innerWidth, out, clipped, small };
  });
  assert.deepEqual(r, { over: 0, out: [], clipped: [], small: [] });
}, { viewport: { width, height: width < 800 ? 812 : 900 } });
await test("SEO: metadata, robots, sitemap, social image, structured data, headers", async (p) => {
  const res = await p.goto(PLAIN);
  assert.equal(await p.title(), "TUGZ Studio | Game Development & Interactive Experiences");
  assert.match(await p.locator("meta[name=description]").getAttribute("content"), /^TUGZ Studio creates immersive games/);
  const og = await p.locator("meta[property='og:image']").getAttribute("content");
  assert.equal((await p.request.get(PLAIN + new URL(og).pathname)).status(), 200);
  assert.equal(JSON.parse(await p.locator("script[type='application/ld+json']").textContent()).name, "TUGZ Studio");
  assert.match(await (await p.request.get(PLAIN + "/robots.txt")).text(), /Disallow: \/admin/);
  assert.match(await (await p.request.get(PLAIN + "/sitemap.xml")).text(), /<loc>/);
  assert.equal(await p.locator("h1").count(), 1);
  assert.match(res.headers()["content-security-policy"], /frame-ancestors 'self'/);
});

await test("no automated accessibility violations (page, dialog, form errors)", async (p) => {
  await p.goto(PLAIN);
  await p.evaluate(readFileSync("node_modules/axe-core/axe.min.js", "utf8"));
  const scan = async (where) => {
    const v = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] })).violations.map((x) => `${x.id}: ${x.nodes.map((n) => n.target).slice(0, 4).join(" | ")}`));
    assert.deepEqual(v, [], where);
  };
  await wait(p, 600);
  await scan("page");
  await p.getByRole("button", { name: "Prepare project inquiry" }).click();
  await scan("form errors");
  await p.getByRole("button", { name: /Explore concept PINOY/i }).click();
  await wait(p, 300);
  await scan("dialog");
}, { reducedMotion: "reduce" });

// ---- Admin and editor
await test("admin stays locked until it is configured", async (p) => {
  await p.goto(PLAIN + "/admin");
  assert.ok(await p.getByText("Admin is not set up").isVisible());
  assert.equal((await p.goto(PLAIN + "/admin/preview")).status(), 404);
  assert.equal(await p.locator(".site-editor-button").count(), 0);
});
await test("admin APIs refuse visitors and other sites", async (p) => {
  const h = { origin: BASE };
  assert.equal((await p.request.post(BASE + "/api/admin/publish", { headers: h, data: {} })).status(), 401);
  assert.equal((await p.request.post(BASE + "/api/admin/upload", { headers: h, data: "x" })).status(), 401);
  assert.equal((await p.request.post(BASE + "/api/admin/login", { headers: { origin: "https://evil.example" }, data: { password } })).status(), 403);
  assert.equal((await p.request.get(BASE + "/api/media/..%2Fsite.json")).status(), 404);
  assert.equal((await p.goto(BASE + "/admin/preview")).status(), 404);
});
await test("editor: sign in, edit, preview, history, drafts, files, publish", async (p, ctx) => {
  await p.goto(BASE + "/admin");
  await p.getByLabel("Admin password").fill("wrong-password");
  await p.getByRole("button", { name: "Sign in" }).click();
  await p.getByText("That password is not correct.").waitFor();
  await p.getByLabel("Admin password").fill(password);
  await p.getByRole("button", { name: "Sign in" }).click();
  const view = p.frameLocator("iframe");
  const h1 = view.locator("h1");
  const status = p.getByTestId("status");
  await h1.waitFor();
  const settings = p.getByRole("region", { name: "Settings" });

  await p.evaluate(readFileSync("node_modules/axe-core/axe.min.js", "utf8"));
  assert.deepEqual(await p.evaluate(async () => (await window.axe.run({ exclude: ["iframe"] }, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa"] })).violations.map((x) => `${x.id}: ${x.nodes.map((n) => n.target).slice(0, 4).join(" | ")}`)), [], "editor accessibility");

  // Live editing and history
  await settings.getByLabel("Headline").fill("PLAY THE\nNEXT LEVEL.");
  await until(async () => (await h1.textContent()).includes("PLAY THE"));
  assert.equal(await status.textContent(), "Unsaved changes");
  await p.getByRole("button", { name: "Undo" }).click();
  await until(async () => (await h1.textContent()).includes("BUILD THE"));
  await p.getByRole("button", { name: "Redo" }).click();
  await until(async () => (await h1.textContent()).includes("PLAY THE"));

  // Drag and drop, the keyboard alternative, and visibility
  const order = () => view.locator("[data-section]").evaluateAll((e) => e.map((x) => x.dataset.section));
  await p.locator("[data-section-row=journey]").dragTo(p.locator("[data-section-row=games]"));
  await until(async () => (await order()).indexOf("journey") === 2);
  await p.getByRole("button", { name: "Move Development journey down" }).click();
  await until(async () => (await order()).indexOf("journey") === 3);
  await p.getByRole("button", { name: "Show Expertise" }).click();
  await until(async () => !(await order()).includes("expertise"));
  assert.equal(await view.getByRole("navigation", { name: "Main" }).getByText("Expertise").count(), 0);

  // Colour, sizes, spacing, motion
  await p.getByRole("button", { name: "Brand and colors" }).click();
  await p.getByLabel("Accent code").fill("#22AAFF");
  await until(async () => (await h1.locator(".text-accent").evaluate((e) => getComputedStyle(e).color)) === "rgb(34, 170, 255)");
  await p.getByRole("button", { name: "Typography" }).click();
  const size = await h1.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  await p.getByLabel("Headline size").fill("0.8");
  await until(async () => (await h1.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))) < size);

  // Games: add, edit, feature, remove
  await p.getByRole("button", { name: "Game Lab", exact: true }).click();
  await settings.getByRole("button", { name: "Add game" }).click();
  await until(async () => (await view.locator("#games article").count()) === 4);
  await settings.getByLabel("Featured game").selectOption({ label: "VERSE IDENTIFICATION" });
  await until(async () => (await view.locator("#games article h3").first().textContent()) === "VERSE IDENTIFICATION");
  await settings.getByRole("button", { name: "Remove game 4" }).click();
  await until(async () => (await view.locator("#games article").count()) === 3);

  // Uploads
  await p.getByRole("button", { name: "Inside the studio", exact: true }).click();
  await settings.locator("input[type=file]").setInputFiles("public/games/street-drift.webp");
  await until(async () => /^\/api\/media\/.+\.webp$/.test(await settings.getByLabel("Image", { exact: true }).inputValue()));
  const media = await settings.getByLabel("Image", { exact: true }).inputValue();
  const part = await p.request.get(BASE + media, { headers: { range: "bytes=0-3" } });
  assert.deepEqual([part.status(), (await part.body()).toString()], [206, "RIFF"]);
  const bad = path.join(tmp, "bad.png"); writeFileSync(bad, "<script>");
  await settings.locator("input[type=file]").setInputFiles(bad);
  await settings.getByText("Use a PNG, JPG, WebP").waitFor();

  // Preview sizes
  for (const [name, w] of [["Tablet", 768], ["Mobile", 375], ["Desktop", 1440]]) {
    await p.getByRole("button", { name: `${name} preview` }).click();
    await until(async () => (await h1.evaluate(() => innerWidth)) === w);
  }

  // Draft survives a reload and stays private
  await p.getByRole("button", { name: "Save draft" }).click();
  await until(async () => (await status.textContent()) === "Draft saved, not published");
  await p.reload();
  await until(async () => (await h1.textContent()).includes("PLAY THE"));
  const visitor = await ctx.newPage();
  await visitor.goto(BASE);
  assert.match(await visitor.locator("h1").textContent(), /BUILD THE/);

  // Export, reset, import
  const [file] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Export settings" }).click()]);
  const exported = path.join(tmp, "export.json"); await file.saveAs(exported);
  await p.getByRole("button", { name: "Reset defaults" }).click();
  await p.getByRole("button", { name: "Reset", exact: true }).click();
  await until(async () => (await h1.textContent()).includes("BUILD THE"));
  const broken = path.join(tmp, "broken.json"); writeFileSync(broken, '{"version":1}');
  await p.getByTestId("import").setInputFiles(broken);
  await p.getByText("Nothing was imported.").waitFor();
  await p.getByTestId("import").setInputFiles(exported);
  await until(async () => (await h1.textContent()).includes("PLAY THE"));

  // Publish reaches a separate visitor
  await p.getByRole("button", { name: "Publish", exact: true }).click();
  await p.getByRole("dialog").getByRole("button", { name: "Publish", exact: true }).click();
  await p.getByText("Published. Every visitor now sees this version.").waitFor();
  await visitor.reload();
  assert.match(await visitor.locator("h1").textContent(), /PLAY THE/);
  assert.equal(await visitor.locator("#expertise").count(), 0);

  await p.getByRole("button", { name: "Sign out" }).click();
  await p.getByLabel("Admin password").waitFor();
});

await browser.close();
await Promise.all(servers.map((s) => { s.removeAllListeners("exit"); const gone = new Promise((r) => s.once("exit", r)); s.kill(); return gone; }));
clearCache();
rmSync(tmp, { recursive: true });
if (problems.length) console.log("\nBrowser errors:\n" + [...new Set(problems)].join("\n"));
console.log(`\n${passed} passed, ${failed} failed, ${new Set(problems).size} browser errors`);
process.exit(failed || problems.length ? 1 : 0);
