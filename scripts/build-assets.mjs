// Derives every web asset from the untouched originals in assets-src/. Run: npm run assets
import sharp from "sharp";

const B = "assets-src/branding/";
const G = "assets-src/games/";
const LOGO = `${B}tugz-logo-original.png`;

/**
 * Lifts the official logo off its dark navy backdrop without repainting it. Alpha comes from how far each
 * pixel rises above the backdrop, and colour is un-premultiplied, so over the site's dark navy the result
 * matches the original artwork.
 */
async function cutout(box, out, width) {
  const { data, info } = await sharp(LOGO).extract(box).raw().toBuffer({ resolveWithObject: true });
  const px = Buffer.alloc(info.width * info.height * 4);
  const bg = [5, 17, 33];
  for (let i = 0, j = 0; i < data.length; i += info.channels, j += 4) {
    const d = [0, 1, 2].map((c) => data[i + c] - bg[c]);
    const a = Math.min(1, Math.max(0, (Math.max(...d) - 10) / 60));
    for (let c = 0; c < 3; c++) px[j + c] = a ? Math.max(0, Math.min(255, bg[c] + d[c] / a)) : 0;
    px[j + 3] = Math.round(a * 255);
  }
  await sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } })
    .resize({ width }).webp({ quality: 90, alphaQuality: 95 }).toFile(out);
}

const full = { left: 400, top: 232, width: 740, height: 486 };
await cutout(full, "public/branding/tugz-logo.webp", 740);
await sharp(LOGO).webp({ quality: 88 }).toFile("public/branding/tugz-logo-scene.webp");
await sharp(`${B}tugz-logo-animation-final-frame.png`).resize(1280).webp({ quality: 82 }).toFile("public/videos/tugz-logo-poster.webp");

// Social card and favicons are plain crops of the original artwork.
await sharp(LOGO).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 88 }).toFile("public/images/og.jpg");
const emblem = { left: 630, top: 282, width: 256, height: 256 };
await sharp(LOGO).extract(emblem).resize(256, 256).png().toFile("app/icon.png");
await sharp(LOGO).extract(emblem).resize(180, 180).png().toFile("app/apple-icon.png");

const game = (src, out, extract, w = 1536) => {
  const s = sharp(src);
  if (extract) s.extract(extract);
  return s.resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toFile(`public/games/${out}.webp`);
};
for (const n of ["chase", "cockpit", "drift", "roam", "start"]) await game(`${G}street-${n}.png`, `street-${n}`);
await game(`${G}watch.webp`, "realm-citadel");
await game(`${G}bram.webp`, "realm-warden", { left: 60, top: 0, width: 500, height: 745 }, 500);
await game(`${G}vesper.webp`, "realm-scout", { left: 20, top: 48, width: 470, height: 700 }, 470);
await game(`${G}nyx.webp`, "realm-courier", { left: 130, top: 62, width: 340, height: 506 }, 340);

// Verse Identification concept key art: drawn here, with no scripture text in it.
const line = (x, y, w, o = 0.75) => `<rect x="${x}" y="${y}" width="${w}" height="15" rx="7.5" fill="#E9EDF3" opacity="${o}"/>`;
const blank = (x, y, w) => `<rect x="${x}" y="${y - 17}" width="${w}" height="48" rx="6" fill="#B3192B" fill-opacity=".22" stroke="#E0364A" stroke-width="3"/>`;
const key = (x, t, on) => `<g transform="translate(${x} 752)"><rect width="168" height="74" rx="8" fill="${on ? "#B3192B" : "#1B1E26"}" stroke="${on ? "#F0596B" : "#4A505D"}" stroke-width="2"/><text x="84" y="47" font-family="Helvetica Neue, Arial" font-weight="700" font-size="28" letter-spacing="2" text-anchor="middle" fill="#F3F6FA">${t}</text></g>`;
const pages = Array.from({ length: 9 }, (_, i) => `<path d="M768 ${905 + i * 7} C 620 ${838 + i * 8}, 380 ${842 + i * 8}, 150 ${900 + i * 9} M768 ${905 + i * 7} C 916 ${838 + i * 8}, 1156 ${842 + i * 8}, 1386 ${900 + i * 9}" fill="none" stroke="#D9DEE6" stroke-opacity="${0.55 - i * 0.05}" stroke-width="3"/>`).join("");
const verse = `<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="1024">
<defs>
<radialGradient id="b" cx=".5" cy=".42" r=".8"><stop offset="0" stop-color="#5B0F1B"/><stop offset=".45" stop-color="#270A11"/><stop offset="1" stop-color="#0B0C10"/></radialGradient>
<linearGradient id="c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2A2D36"/><stop offset="1" stop-color="#121419"/></linearGradient>
<linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3F6FA"/><stop offset=".4" stop-color="#6C7482"/><stop offset=".7" stop-color="#D5DBE4"/><stop offset="1" stop-color="#555C69"/></linearGradient>
<linearGradient id="ray" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFD9D4" stop-opacity=".5"/><stop offset="1" stop-color="#FFB4AD" stop-opacity="0"/></linearGradient>
<filter id="s" x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur stdDeviation="34"/></filter>
<filter id="r"><feGaussianBlur stdDeviation="22"/></filter></defs>
<rect width="1536" height="1024" fill="url(#b)"/>
<path d="M768 930 L300 0 H1236 Z" fill="url(#ray)" filter="url(#r)"/>
${pages}
<ellipse cx="768" cy="900" rx="420" ry="46" fill="#FF8A80" opacity=".22" filter="url(#r)"/>
<rect x="352" y="190" width="832" height="690" rx="14" fill="#000" opacity=".6" filter="url(#s)"/>
<rect x="352" y="160" width="832" height="710" rx="14" fill="url(#c)" stroke="url(#m)" stroke-width="5"/>
<rect x="352" y="160" width="12" height="710" rx="6" fill="#B3192B"/>
<text x="428" y="256" font-family="Helvetica Neue, Arial" font-weight="700" font-size="25" letter-spacing="8" fill="#F0596B">IDENTIFY THE VERSE</text>
<text x="420" y="428" font-family="Georgia" font-size="170" fill="#B3192B">&#8220;</text>
${line(540, 340, 250)}${line(810, 340, 280)}
${line(428, 420, 190)}${blank(640, 420, 190)}${line(852, 420, 238)}
${line(428, 500, 330)}${line(778, 500, 312)}
${line(428, 580, 260)}${line(708, 580, 120)}${blank(850, 580, 240)}
${line(428, 660, 410, 0.5)}
${key(428, "BOOK", true)}${key(616, "CHAPTER", false)}${key(804, "VERSE", false)}
</svg>`;
await sharp(Buffer.from(verse)).webp({ quality: 86 }).toFile("public/games/verse-identification.webp");
console.log("Assets built.");
