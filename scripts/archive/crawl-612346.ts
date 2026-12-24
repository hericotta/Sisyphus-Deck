#!/usr/bin/env node
/**
 * Crawl the public ZeroERA fan archive 612346.xyz (read-only) into an inventory.
 *
 *   node scripts/archive/crawl-612346.ts [--story] [--refresh]
 *        [--out data/archive] [--cache data/archive/cache] [--delay 120]
 *
 * What it does:
 * - fetches the home page and the section pages (characters, scenes, spine,
 *   audio, story, live2d, assets, config);
 * - fetches all 22 character pages and collects every /zeroera/… asset URL;
 * - resolves Spine texture pages from each atlas and Live2D file references from
 *   each model3.json;
 * - with --story, fetches all story chapters and parses the script lines.
 *
 * Outputs (generated, git-ignored):
 * - data/archive/inventory.json   URL inventory, families, models, pages, failures
 * - data/archive/story-lines.json (with --story) chapter scripts with provenance
 *
 * Politeness: one request at a time with a delay (default 120 ms), HTML cached
 * under data/archive/cache so re-runs are offline unless --refresh.
 * The archive's assets are copyrighted by their owners (the site credits
 * Yomio); they are imported into the project bucket only with owner permission.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  atlasTexturePages,
  extractAssetUrls,
  extractFilePaths,
  familyOf,
  isFileUrl,
  live2dFileRefs,
  parseStoryLines,
  parseStoryMeta
} from './lib.ts';

const BASE = 'https://612346.xyz';
const USER_AGENT = 'archive-inventory/1.0 (read-only)';
const args = process.argv.slice(2);
const has = (flag: string) => args.includes(flag);
const option = (flag: string, fallback: string) => {
  const index = args.indexOf(flag);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const OUT = path.resolve(option('--out', 'data/archive'));
const CACHE = path.resolve(option('--cache', path.join(OUT, 'cache')));
const DELAY = Number(option('--delay', '120'));
const REFRESH = has('--refresh');
const WITH_STORY = has('--story');
const WITH_SCRIPTS = has('--scripts');

fs.mkdirSync(CACHE, { recursive: true });

const pages: { url: string; kind: string; status: number; bytes: number; cached: boolean }[] = [];
const failures: { url: string; kind: string; error: string }[] = [];
let lastRequest = 0;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function cacheFile(url: string) {
  const parsed = new URL(url);
  let name = parsed.pathname.replace(/^\//, '');
  if (!name || name.endsWith('/')) name += 'index.html';
  else if (!path.extname(name)) name += '.html';
  const file = path.join(CACHE, parsed.hostname, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  return file;
}

async function fetchText(url: string, kind: string) {
  const file = cacheFile(url);
  if (!REFRESH && fs.existsSync(file)) {
    const text = fs.readFileSync(file, 'utf8');
    pages.push({ url, kind, status: 200, bytes: Buffer.byteLength(text), cached: true });
    return text;
  }
  const wait = DELAY - (Date.now() - lastRequest);
  if (wait > 0) await sleep(wait);
  lastRequest = Date.now();
  try {
    const response = await fetch(url, { headers: { 'user-agent': USER_AGENT } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    fs.writeFileSync(file, text);
    pages.push({ url, kind, status: response.status, bytes: Buffer.byteLength(text), cached: false });
    return text;
  } catch (error) {
    failures.push({ url, kind, error: String((error as Error).message || error) });
    return null;
  }
}

async function main() {
  const assets = new Set<string>();
  const storyIndex: { number: number; url: string }[] = [];
  const spineModels = new Map<string, { name: string; files: Set<string> }>();
  const live2dModels: { url: string; files: string[] }[] = [];

  const home = await fetchText(`${BASE}/`, 'home');
  if (home) for (const url of extractAssetUrls(home)) assets.add(url);

  const sections = ['characters', 'scenes', 'spine', 'audio', 'story', 'live2d', 'assets', 'config'];
  const sectionHtml: Record<string, string> = {};
  for (const section of sections) {
    const html = await fetchText(`${BASE}/zeroera/${section}/`, `section:${section}`);
    sectionHtml[section] = html ?? '';
    if (!html) continue;
    for (const url of extractAssetUrls(html)) assets.add(url);
    // The spine and live2d viewers list their files as plain text.
    if (section === 'spine' || section === 'live2d') {
      for (const url of extractFilePaths(html)) assets.add(url);
    }
  }

  // All character pages.
  const slugs = [...new Set([...sectionHtml.characters!.matchAll(/href="\/zeroera\/characters\/([a-z0-9-]+)\/"/g)].map((m) => m[1]))].sort();
  for (const slug of slugs) {
    const html = await fetchText(`${BASE}/zeroera/characters/${slug}/`, 'character');
    if (html) for (const url of extractAssetUrls(html)) assets.add(url);
  }

  // Spine: the page lists atlas/skeleton files; textures live in the atlas.
  const spineFiles = [...assets].filter((url) => url.startsWith('/zeroera/spine/') && /\.(atlas|json|skel)$/.test(url));
  for (const file of spineFiles) {
    const name = file.split('/')[3]!;
    const model = spineModels.get(name) ?? { name, files: new Set() };
    model.files.add(file);
    spineModels.set(name, model);
  }
  for (const [name, model] of spineModels) {
    const atlasUrl = [...model.files].find((file) => file.endsWith('.atlas'));
    if (!atlasUrl) continue;
    const atlas = await fetchText(`${BASE}${atlasUrl}`, 'spine-atlas');
    if (!atlas) continue;
    for (const texture of atlasTexturePages(atlas)) {
      const url = `/zeroera/spine/${name}/${texture}`;
      model.files.add(url);
      assets.add(url);
    }
  }

  // Live2D: each model3.json lists its own files.
  const model3Urls = [...assets].filter((url) => url.endsWith('.model3.json'));
  for (const modelUrl of model3Urls) {
    const text = await fetchText(`${BASE}${modelUrl}`, 'live2d-model');
    if (!text) continue;
    let model;
    try {
      model = JSON.parse(text);
    } catch {
      failures.push({ url: modelUrl, kind: 'live2d-model', error: 'invalid JSON' });
      continue;
    }
    const dir = modelUrl.slice(0, modelUrl.lastIndexOf('/') + 1);
    const files = live2dFileRefs(model).map((ref) => dir + ref);
    live2dModels.push({ url: modelUrl, files });
    for (const file of files) assets.add(file);
  }

  // Story chapter list (and optionally the scripts).
  for (const match of sectionHtml.story!.matchAll(/href="\/zeroera\/story\/(\d+)\/"/g)) {
    storyIndex.push({ number: Number(match[1]), url: `/zeroera/story/${match[1]}/` });
  }
  storyIndex.sort((a, b) => a.number - b.number);

  // Keep only real files: section/character/story links are pages, not assets.
  const fileList = [...assets].filter(isFileUrl).sort();
  const families: Record<string, number> = {};
  for (const url of fileList) {
    const family = familyOf(url);
    families[family] = (families[family] ?? 0) + 1;
  }

  const inventory = {
    schemaVersion: 1,
    source: BASE,
    fetchedAt: new Date().toISOString(),
    userAgent: USER_AGENT,
    attribution: 'ZEROERA FAN ARCHIVE (612346.xyz). Assets remain copyright of their owners (the site credits Yomio).',
    sections,
    storyIndex,
    families,
    files: fileList,
    models: {
      spine: [...spineModels.values()].map((model) => ({ name: model.name, files: [...model.files].sort() })).sort((a, b) => a.name.localeCompare(b.name)),
      live2d: live2dModels.sort((a, b) => a.url.localeCompare(b.url))
    },
    pages,
    failures
  };
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'inventory.json'), `${JSON.stringify(inventory, null, 2)}\n`);

  if (WITH_SCRIPTS) {
    // The archive serves one JSON per game script: /zeroera/story/<AvgConfig.FileName>.json
    const avgConfigFile = path.join(process.cwd(), 'data', 'source', 'game-tables', 'ScarletTide-ZeroEra-GameTables', 'AvgConfig.json');
    const avgNames: string[] = fs.existsSync(avgConfigFile)
      ? JSON.parse(fs.readFileSync(avgConfigFile, 'utf8')).map((row: { FileName?: string }) => row.FileName).filter(Boolean)
      : [];
    const readerNames = [...sectionHtml.story!.matchAll(/data-chapter="([^"]+)"/g)].map((match) => match[1]!.replace(/\.csv$/, ''));
    const names = [...new Set([...avgNames, ...readerNames])].sort();
    const scripts: Record<string, unknown> = {};
    for (const name of names) {
      const text = await fetchText(`${BASE}/zeroera/story/${encodeURIComponent(name)}.json`, 'story-script');
      if (!text) continue;
      try {
        const json = JSON.parse(text);
        scripts[name] = {
          file: json.file ?? null,
          code: json.code ?? null,
          title: json.title ?? null,
          bg: json.bg ?? null,
          bgFile: json.bgFile ?? null,
          bgm: json.bgm ?? null,
          lineCount: (json.lines ?? []).length,
          lines: (json.lines ?? []).map((line: any) => ({
            type: line.type ?? null,
            speaker: line.speaker ?? '',
            text: line.text ?? '',
            // Background from this line on, and the sprites on screen (the speaker is the one not dimmed).
            bg: line.bg || undefined,
            sprites: line.characters?.map(({ name, dim }: { name: string; dim?: boolean }) => ({ name, dim: dim || undefined }))
          }))
        };
      } catch {
        failures.push({ url: `/zeroera/story/${name}.json`, kind: 'story-script', error: 'invalid JSON' });
      }
    }
    const out = {
      schemaVersion: 1,
      source: `${BASE}/zeroera/story/`,
      fetchedAt: new Date().toISOString(),
      attribution: inventory.attribution,
      scriptCount: Object.keys(scripts).length,
      scripts
    };
    fs.writeFileSync(path.join(OUT, 'story-scripts.json'), `${JSON.stringify(out, null, 2)}\n`);
    console.log(`story scripts: ${Object.keys(scripts).length} of ${names.length} names`);
  }

  if (WITH_STORY) {
    const chapters: ({ url: string; lineCount: number; lines: ReturnType<typeof parseStoryLines> } & Partial<ReturnType<typeof parseStoryMeta>>)[] = [];
    let declared = 0;
    let parsed = 0;
    for (const chapter of storyIndex) {
      const html = await fetchText(`${BASE}${chapter.url}`, 'story-chapter');
      if (!html) continue;
      const meta: Partial<ReturnType<typeof parseStoryMeta>> = parseStoryMeta(html);
      const lines = parseStoryLines(html);
      declared += meta.declaredLines ?? 0;
      parsed += lines.length;
      chapters.push({ number: chapter.number, url: chapter.url, ...meta, lineCount: lines.length, lines });
    }
    const story = {
      schemaVersion: 1,
      source: `${BASE}/zeroera/story/`,
      fetchedAt: new Date().toISOString(),
      attribution: inventory.attribution,
      chapterCount: chapters.length,
      declaredLines: declared,
      parsedLines: parsed,
      chapters
    };
    fs.writeFileSync(path.join(OUT, 'story-lines.json'), `${JSON.stringify(story, null, 2)}\n`);
    console.log(`story: ${chapters.length} chapters, ${parsed} lines parsed (pages declared ${declared})`);
  }

  console.log(`pages: ${pages.length} fetched/read, ${failures.length} failures`);
  console.log(`files: ${fileList.length} across ${Object.keys(families).length} families`);
  console.log(Object.entries(families).sort((a, b) => b[1] - a[1]).map(([name, count]) => `  ${name}: ${count}`).join('\n'));
  console.log(`spine models: ${inventory.models.spine.length}, live2d models: ${inventory.models.live2d.length}`);
  console.log(`inventory → ${path.join(OUT, 'inventory.json')}`);
  if (failures.length) {
    console.log('failures:');
    for (const failure of failures.slice(0, 10)) console.log(`  ${failure.url} (${failure.kind}): ${failure.error}`);
    if (failures.length > 10) console.log(`  … and ${failures.length - 10} more`);
  }
}

await main();
