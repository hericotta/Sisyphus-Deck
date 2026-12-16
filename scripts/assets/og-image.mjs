// Builds static/og.jpg, the 1200x630 link-preview image (Discord, Facebook, X…).
// Usage: node scripts/assets/og-image.mjs   (needs a globally available Playwright + Chromium, and Python Pillow)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FONT = pathToFileURL(path.join(ROOT, 'node_modules/@fontsource-variable/noto-sans/files/noto-sans-latin-wght-normal.woff2')).href;
const CARDS = pathToFileURL(path.join(ROOT, 'static/cards')).href + '/';

const html = `<!doctype html><html><head><style>
@font-face{font-family:N;src:url('${FONT}') format('woff2');font-weight:100 900}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;font-family:N,sans-serif;background:#0d0f14;color:#f6ece3;position:relative}
.glow{position:absolute;inset:0;background:radial-gradient(700px 500px at 18% 30%,rgba(196,29,59,.28),transparent 70%),radial-gradient(600px 400px at 90% 100%,rgba(232,188,104,.10),transparent 70%)}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(246,236,227,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(246,236,227,.04) 1px,transparent 1px);background-size:48px 48px}
.left{position:absolute;left:80px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;width:640px}
.row{display:flex;align-items:center;gap:28px}
.word{font-size:104px;font-weight:900;font-style:italic;letter-spacing:.04em;line-height:1;text-transform:uppercase}
.bar{display:flex;align-items:center;gap:7px;margin-top:22px}
.bar i{display:block;width:9px;height:40px;background:#f6ece3;transform:skewX(-18deg)}
.bar span{margin-left:4px;background:#f6ece3;color:#0d0f14;transform:skewX(-18deg);padding:4px 20px}
.bar b{display:inline-block;transform:skewX(18deg);font-size:26px;font-weight:700;font-style:italic;letter-spacing:.16em}
.tag{margin-top:40px;font-size:27px;color:#c9bfb6;font-weight:500;line-height:1.45}
.cards{position:absolute;right:-30px;top:50px;width:470px;height:560px}
.cards img{position:absolute;width:255px;height:340px;object-fit:cover;object-position:top;border-radius:14px;border:2px solid rgba(246,236,227,.18);box-shadow:0 20px 50px rgba(0,0,0,.6);background:linear-gradient(170deg,#3a1d27,#161a23 70%)}
.fade{position:absolute;right:0;top:0;bottom:0;width:520px;background:linear-gradient(90deg,#0d0f14 0%,transparent 30%)}
.line{position:absolute;left:0;right:0;bottom:0;height:6px;background:linear-gradient(90deg,#c41d3b,#e2334f 40%,transparent)}
</style></head><body><div class="glow"></div><div class="grid"></div>
<div class="cards">
<img src="${CARDS}Severin.webp" style="left:20px;top:90px;transform:rotate(-8deg)">
<img src="${CARDS}Opray.webp" style="left:210px;top:150px;transform:rotate(6deg)">
<img src="${CARDS}Sacador.webp" style="left:110px;top:20px;transform:rotate(-1deg);z-index:2">
</div>
<div class="left"><div class="row">
<svg viewBox="0 0 32 32" width="150" height="150" style="color:#f6ece3;flex-shrink:0">
<path d="M8.5 28.5C14.5 27.6 20.5 24.6 20.5 19.6C20.5 15.6 14.2 14.6 14.2 10.8C14.2 7.4 18 5 23.5 3.8C19.6 6.6 18.6 8.6 18.6 10.9C18.6 14.6 25 15.7 25 20.2C25 25.6 17.5 28.9 8.5 28.5Z" fill="#c41d3b"/>
<path d="M6 25.2C9.6 24.6 13.4 22.9 13.4 20.1C13.4 18 10.6 17.2 10.6 14.9C10.6 13.1 12 11.8 14 11C12.9 12.3 12.6 13.2 12.6 14.4C12.6 16.6 16 17.6 16 20.3C16 23.6 11.6 25.6 6 25.2Z" fill="#e2334f"/>
<path d="M26.6 3.2l.95 1.95 2.15.3-1.55 1.5.37 2.12-1.92-1-1.92 1 .37-2.12-1.55-1.5 2.15-.3z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M26.6 5.1l.35.7.78.1-.56.55.13.77-.7-.37-.7.37.13-.77-.56-.55.78-.1z" fill="#0d0f14"/>
<circle cx="5" cy="9" r="1" fill="none" stroke="currentColor" stroke-width=".8"/><circle cx="28" cy="25" r=".9" fill="none" stroke="currentColor" stroke-width=".8"/>
</svg>
<div><div class="word">Sisyphus</div><div class="bar"><i></i><i></i><span><b>ZeroERA DATABASE</b></span></div></div>
</div>
<div class="tag">Characters · Tidemarks · Equipment<br>Game modes · Story</div></div>
<div class="line"></div></body></html>
`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));
const htmlFile = path.join(tmp, 'og.html');
const pngFile = path.join(tmp, 'og.png');
fs.writeFileSync(htmlFile, html);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(pathToFileURL(htmlFile).href);
await page.waitForTimeout(500);
await page.screenshot({ path: pngFile });
await browser.close();
const out = path.join(ROOT, 'static', 'og.jpg');
execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=88,optimize=True)', pngFile, out]);
console.log(`wrote ${path.relative(ROOT, out)}`);
