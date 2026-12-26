// Generates favicon / app icons / Open Graph image from the official brand SVGs.
// Requires Playwright (dev only):  node scripts/make-icons.mjs
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const pub = resolve(process.cwd(), "public");
const svg = (f) => readFileSync(`${pub}/brand/${f}`, "utf8");
const dataUri = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString("base64")}`;

const navyMono = dataUri(svg("gc-sym-01-navy.svg"));
const silverMono = dataUri(svg("gc-sym-02-silver.svg"));
const reversedLockup = dataUri(svg("gc-02-reversed-horizontal.svg"));

const browser = await chromium.launch();
const page = await browser.newPage();

async function shot(html, w, h, out) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<html><body style="margin:0;width:${w}px;height:${h}px;overflow:hidden">${html}</body></html>`);
  await page.waitForTimeout(50);
  const buf = await page.screenshot({ omitBackground: true, type: "png" });
  if (out) writeFileSync(`${pub}/${out}`, buf);
  return buf;
}

// App icons: navy tile with silver monogram (brand guide favicon option)
const tile = (s, pad, radius) =>
  `<div style="width:${s}px;height:${s}px;background:#0C1E2C;border-radius:${radius}px;display:grid;place-items:center"><img src="${silverMono}" style="width:${s - pad * 2}px;height:${s - pad * 2}px;object-fit:contain"></div>`;
await shot(tile(180, 22, 0), 180, 180, "apple-touch-icon.png");
await shot(tile(192, 24, 0), 192, 192, "icon-192.png");
await shot(tile(512, 64, 0), 512, 512, "icon-512.png");

// favicon.ico with 16/32/48 PNG entries
const sizes = [16, 32, 48];
const pngs = [];
for (const s of sizes) pngs.push(await shot(tile(s, Math.max(1, Math.round(s * 0.08)), Math.round(s * 0.18)), s, s));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const e = 6 + i * 16;
  header.writeUInt8(s, e); header.writeUInt8(s, e + 1); header.writeUInt8(0, e + 2); header.writeUInt8(0, e + 3);
  header.writeUInt16LE(1, e + 4); header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(pngs[i].length, e + 8); header.writeUInt32LE(offset, e + 12);
  offset += pngs[i].length;
});
writeFileSync(`${pub}/favicon.ico`, Buffer.concat([header, ...pngs]));

// SVG favicon = navy monogram (brand guide)
copyFileSync(`${pub}/brand/gc-sym-01-navy.svg`, `${pub}/icon.svg`);

// Open Graph share image 1200x630
await shot(
  `<div style="width:1200px;height:630px;background:#0C1E2C;position:relative;font-family:Georgia,serif;overflow:hidden">
     <div style="position:absolute;right:-160px;top:-160px;width:620px;height:620px;border-radius:50%;border:1px solid rgba(169,173,176,.24)"></div>
     <div style="position:absolute;left:0;top:0;bottom:0;width:10px;background:#A9ADB0"></div>
     <img src="${reversedLockup}" style="position:absolute;left:96px;top:120px;height:150px">
     <div style="position:absolute;left:100px;top:340px;color:#fff;font-size:52px;font-weight:700;letter-spacing:-0.5px;line-height:1.2">Refurbished laptops in Pune</div>
     <div style="position:absolute;left:100px;top:420px;color:#CBD0D4;font:500 28px Arial,sans-serif">Browse stock · Enquire on WhatsApp</div>
     <div style="position:absolute;left:100px;bottom:64px;color:#A9ADB0;font:500 22px Arial,sans-serif;letter-spacing:.5px">Backed by Laxmi Computer Services, Chandrapur</div>
   </div>`,
  1200, 630, "og-image.png",
);

await browser.close();
console.log("icons generated");
