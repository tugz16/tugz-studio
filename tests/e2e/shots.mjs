// Full-page screenshots. Usage: node tests/e2e/shots.mjs <outDir> [baseUrl] [width ...]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const [out = "screenshots", base = "http://localhost:3100", ...w] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
for (const width of w.length ? w.map(Number) : [1440, 375]) {
  const height = { 320: 640, 375: 812, 430: 932, 768: 1024, 1024: 768, 1440: 900, 1920: 1080, 3840: 2160 }[width] ?? 900;
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: width < 1024, isMobile: width < 768, deviceScaleFactor: width < 768 ? 2 : 1 });
  await ctx.addInitScript(() => sessionStorage.setItem("tugz-intro-seen", "1"));
  const page = await ctx.newPage();
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(width, m.type(), m.text().slice(0, 300)));
  page.on("pageerror", (e) => console.log(width, "pageerror", e.message));
  await page.goto(base, { waitUntil: "load" });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}/hero-${width}.png` });
  // Walk down the page so scroll reveals and lazy images settle before the full capture.
  const total = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < total; y += height * 0.5) { await page.mouse.wheel(0, height * 0.5).catch(() => page.evaluate((v) => scrollTo(0, v), y)); await page.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y); await page.waitForTimeout(220); }
  await page.waitForTimeout(1200);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (over > 0) console.log(width, "OVERFLOW", over);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/full-${width}.png`, fullPage: true });
  console.log(width, "ok", total);
  await ctx.close();
}
await browser.close();
