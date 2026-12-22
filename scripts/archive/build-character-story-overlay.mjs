#!/usr/bin/env node
/**
 * Build the character story overlay from the 612346.xyz archive.
 *
 *   node scripts/archive/build-character-story-overlay.mjs [--check]
 *
 * Only heroes with no official HobbyLevel archive chapter are included: their
 * archive chapters exist on the fan site but not in the game tables. Its first
 * tab repeats the second chapter, or all of them at once, so it is left out: the
 * chapters of the tables start at 2 as well. The text is kept as Chinese source
 * (no translation is invented); provenance is recorded in the overlay file.
 *
 * Inputs:
 * - data/archive/cache/612346.xyz/zeroera/characters/<slug>/index.html
 *   (crawl-612346.mjs)
 * - data/source/game-tables/ScarletTide-ZeroEra-GameTables/{Hero,HobbyLevel}.json
 * Output (committed): data/archive-overlay/character-story.json
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CACHE = path.join(ROOT, 'data', 'archive', 'cache', '612346.xyz', 'zeroera', 'characters');
const TABLES = path.join(ROOT, 'data', 'source', 'game-tables', 'ScarletTide-ZeroEra-GameTables');
const OUT = path.join(ROOT, 'data', 'archive-overlay', 'character-story.json');
const CHECK = process.argv.includes('--check');

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const heroes = readJson(path.join(TABLES, 'Hero.json'));
const hobbyLevels = readJson(path.join(TABLES, 'HobbyLevel.json'));
// A HobbyLevel row only yields a chapter when its Archive key exists in the
// TextMap - the same condition scripts/build-data.mjs applies.
const textmap = readJson(path.join(ROOT, 'data', 'source', 'StringCn_zh-Hans.textmap.json'));
const withOfficialChapters = new Set(hobbyLevels.filter((row) => row.Archive && textmap[row.Archive]).map((row) => row.HeroID));

const decode = (text) => text
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'")
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/\\n/g, '\n')
  .trim();

const chapters = {};
const seen = new Set();
for (const slug of fs.readdirSync(CACHE).sort()) {
  const file = path.join(CACHE, slug, 'index.html');
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');
  const idMatch = html.match(/<dt[^>]*>ID<\/dt><dd[^>]*>(\d+)<\/dd>/);
  if (!idMatch) continue;
  const heroId = Number(idMatch[1]);
  if (!heroes.some((hero) => Number(hero.ID) === heroId)) continue;
  if (withOfficialChapters.has(heroId)) continue;
  if (seen.has(heroId)) continue;
  seen.add(heroId);
  const titles = [...html.matchAll(/<button class="archive-tab[^"]*"[^>]*>[\s\S]*?档案([一二三四五六])<\/button>/g)].map((match) => `档案${match[1]}`);
  const panels = [...html.matchAll(/<article class="dossier archive-panel"[^>]*data-archive-panel="(\d+)"[^>]*>([\s\S]*?)<\/article>/g)];
  const [first, ...rest] = panels.map((panel, index) => {
    const text = panel[2].match(/<pre lang="zh-CN"[^>]*>([\s\S]*?)<\/pre>/);
    return {
      level: index + 1,
      title: titles[index] ?? `档案${index + 1}`,
      text: text ? decode(text[1]) : ''
    };
  }).filter((chapter) => chapter.text);
  chapters[heroId] = first && rest.some((chapter) => first.text.includes(chapter.text)) ? rest : [first, ...rest].filter(Boolean);
}

const overlay = {
  schemaVersion: 1,
  source: 'https://612346.xyz/zeroera/characters/',
  note: 'Archive chapters for heroes whose HobbyLevel rows are missing from the official tables. Chinese source only - no translation is invented. The first tab of the archive repeats the other chapters and is left out.',
  fetchedAt: new Date().toISOString().slice(0, 10),
  heroCount: Object.keys(chapters).length,
  chapterCount: Object.values(chapters).reduce((sum, list) => sum + list.length, 0),
  chapters
};

const serialized = `${JSON.stringify(overlay, null, 2)}\n`;
if (CHECK) {
  const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  const expected = JSON.parse(serialized);
  const actual = current ? JSON.parse(current) : null;
  // fetchedAt changes daily; compare everything else.
  if (actual) delete actual.fetchedAt;
  delete expected.fetchedAt;
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    console.error(`DRIFT ${path.relative(ROOT, OUT)}: re-run node scripts/archive/build-character-story-overlay.mjs`);
    process.exit(1);
  }
  console.log('Character story overlay up to date.');
} else {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, serialized);
  console.log(`Wrote ${path.relative(ROOT, OUT)}: ${overlay.chapterCount} chapters for ${overlay.heroCount} heroes (${Object.keys(chapters).join(', ')}).`);
}
