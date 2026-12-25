// Builds static/og/<language>.jpg, the 1200x630 link-preview images (Discord, Facebook, X…).
// They are put together from the running site: its style sheet, its texts and its own drawings
// (mark, contour lines, ticket), so they look like the pages they stand for. Build them again when
// one of those changes.
// Usage: npm run build && npm run preview, then
//   node scripts/assets/og-image.ts [http://127.0.0.1:4173]
// (needs a globally available Playwright + Chromium; the figures come from R2)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE = process.argv[2] ?? 'http://127.0.0.1:4173';
const OUT = path.join(ROOT, 'static', 'og');

/** The figures, back to front: character id, height, distance from the right and the top edge. */
const FIGURES = [
  { id: 5001, height: 960, right: 122, top: 14 },
  { id: 4002, height: 800, right: 296, top: 150 },
  { id: 5011, height: 880, right: -34, top: 142 }
];

type Asset = { id: number; assets: { staticSrc: string } };
const characters: Asset[] = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'normalized', 'characters.json'), 'utf8'));
const figures = FIGURES.map(({ id, ...place }) => ({ ...place, src: characters.find((row) => row.id === id)!.assets.staticSrc }));

const locales = fs
  .readdirSync(path.join(ROOT, 'src', 'lib', 'messages'))
  .map((file) => path.basename(file, '.ts'))
  .sort();

const css = `
  html, body { width: 1200px; height: 630px; margin: 0; overflow: hidden; scrollbar-gutter: auto; }
  .og { position: relative; isolation: isolate; width: 1200px; height: 630px; overflow: hidden; background: #f2f2f2; container-type: inline-size; }
  .og > .chart-grid { position: absolute; inset: 0; z-index: -3; }
  .og .contour-lines { inset: 0 0 0 auto; width: 900px; height: 630px; z-index: -2; stroke: rgb(49 49 51 / 0.2); mask-image: linear-gradient(90deg, transparent, #000 40%); }
  .og .ghost-word { --ghost-size: 190px; top: 452px; left: 48px; z-index: -2; }
  .og-figure { position: absolute; max-width: none; filter: drop-shadow(0 18px 22px rgb(27 27 29 / 0.28)); }
  .og-ticket { position: absolute; z-index: -1; right: 92px; top: 36px; rotate: 4deg; filter: drop-shadow(0 18px 26px rgb(196 29 59 / 0.38)); }
  .og-ticket .ticket { --perf-r: 8px; --perf-gap: 27px; --notch: 20px; --notch-y: 74%; width: 430px; height: 640px; }
  .og-text { position: absolute; left: 56px; top: 0; bottom: 70px; width: 540px; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; }
  .og-logo { display: flex; align-items: center; gap: 16px; color: #1b1b1d; }
  .og-logo svg { width: 108px; height: 108px; }
  .og-word { font-family: var(--font-display); font-size: 70px; line-height: 1; font-weight: 800; font-style: italic; letter-spacing: 0.05em; text-transform: uppercase; }
  .og-bar { display: flex; gap: 6px; margin-top: 12px; }
  .og-bar i { width: 8px; background: #1b1b1d; transform: skewX(-18deg); }
  .og-bar span { margin-left: 3px; padding: 5px 18px; background: #1b1b1d; color: #fff; transform: skewX(-18deg); }
  .og-bar b { display: block; transform: skewX(18deg); font-size: 24px; line-height: 1.25; font-weight: 700; font-style: italic; letter-spacing: 0.08em; white-space: nowrap; }
  .og-tags { display: flex; flex-wrap: wrap; gap: 0 12px; margin-top: 40px; }
  .og-tags i { flex-basis: 100%; height: 12px; }
  .og-tags span { padding: 7px 18px 8px; font-size: 27px; line-height: 1.3; font-weight: 700; color: #fff; background: linear-gradient(100deg, #c41d3b 35%, #cf3d2a 100%); border-radius: 4px; }
  .og-foot { position: absolute; inset: auto 0 0; height: 12px; background: #c41d3b; }
`;

const browser = await chromium.launch();
// The page is rebuilt from outside, which its security policy rightly forbids to scripts.
const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, colorScheme: 'light', reducedMotion: 'reduce', bypassCSP: true });
fs.mkdirSync(OUT, { recursive: true });

for (const locale of locales) {
  const messages: Record<string, string> = (await import(`../../src/lib/messages/${locale}.ts`)).default;
  const page = await context.newPage();
  await page.goto(`${SITE}/announcements?lang=${locale}`);
  await page.waitForSelector('html[data-ready]');
  await page.addStyleTag({ content: css });
  await page.evaluate(
    async ({ figures, title, subtitle, tags }: { figures: { src: string; height: number; right: number; top: number }[]; title: string; subtitle: string; tags: string[] }) => {
      const mark = document.querySelector('#app-sidebar a[href="/"] svg')!.outerHTML;
      const contour = document.querySelector('#contour-shape')!;
      const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
      document.body.innerHTML = `
        <div class="og">
          <div class="chart-grid"></div>
          <svg class="contour-lines" viewBox="0 0 640 320" preserveAspectRatio="xMaxYMax slice">${contour.outerHTML}</svg>
          <span class="ghost-word" style="--len: 7" data-word="ZEROERA"></span>
          <div class="og-ticket"><div class="ticket ticket-red"></div></div>
          ${figures.map((figure) => `<img class="og-figure" src="${figure.src}" style="height:${figure.height}px;right:${figure.right}px;top:${figure.top}px">`).join('')}
          <div class="og-text">
            <div class="og-logo">${mark}<div><div class="og-word">${escape(title)}</div><div class="og-bar"><i></i><i></i><span><b>${escape(subtitle)}</b></span></div></div></div>
            <div class="og-tags">${tags.map((tag, index) => `${index === 2 ? '<i></i>' : ''}<span>${escape(tag)}</span>`).join('')}</div>
          </div>
          <div class="og-foot"></div>
        </div>`;
      await Promise.all([...document.images].map((image) => image.decode()));
      await document.fonts.ready;
    },
    {
      figures,
      title: messages['site.title'],
      subtitle: messages['site.subtitle'],
      tags: ['characters.title', 'tidemarks.title', 'equipment.title', 'story.title'].map((key) => messages[key])
    }
  );
  const file = path.join(OUT, `${locale}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 90 });
  await page.close();
  console.log(`wrote ${path.relative(ROOT, file)}, ${Math.round(fs.statSync(file).size / 1024)} KB`);
}
await browser.close();
