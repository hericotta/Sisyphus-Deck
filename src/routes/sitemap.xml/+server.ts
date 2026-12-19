import fs from 'node:fs';
import path from 'node:path';
import type { RequestHandler } from './$types';

// Read-only sitemap built from the generated read model. Every entry is a real
// detail page; nothing is invented. The domain is the one and only production
// domain (owner decision 2026-12-19: ignore every other domain).

const ORIGIN = 'https://sisyphus-ze.vercel.app';

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve('data/normalized');
const readJson = <T>(name: string): T => JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8')) as T;

const TOP_LEVEL = [
  '/',
  '/characters',
  '/tidemarks',
  '/equipment',
  '/skills',
  '/items',
  '/source-items',
  '/enemies',
  '/buffs',
  '/drops',
  '/recipes',
  '/stages',
  '/story',
  '/audio',
  '/gallery',
  '/search',
  '/guide',
  '/achievements',
  '/tasks',
  '/planner',
  '/compare'
];

const DETAIL_FILES = [
  'characters.json',
  'tidemarks.json',
  'equipment.json',
  'skills.json',
  'items.json',
  'source-items.json',
  'enemies.json',
  'buffs.json',
  'drops.json',
  'recipes.json',
  'stages.json',
  'story.json'
];

function collectPaths(): string[] {
  const paths = new Set<string>(TOP_LEVEL);
  for (const file of DETAIL_FILES) {
    try {
      const rows = readJson<any>(file);
      for (const row of Array.isArray(rows) ? rows : rows.entries ?? []) {
        if (row?.path && typeof row.path === 'string' && row.path.startsWith('/')) paths.add(row.path);
      }
    } catch {
      // A missing generated file means the data was not built; skip it.
    }
  }
  return [...paths].sort();
}

export const GET: RequestHandler = () => {
  const origin = ORIGIN;
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = collectPaths()
    .map(
      (entryPath) =>
        `  <url>\n    <loc>${origin}${entryPath}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`
    )
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=3600'
    }
  });
};
