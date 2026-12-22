import fs from 'node:fs';
import path from 'node:path';
import type { RequestHandler } from './$types';
import { domainPageLinks, domains } from '#lib/domain';

// Read-only sitemap built from the generated read model. Every entry is a real
// detail page; nothing is invented. The domain is the one and only production
// domain (owner decision 2026-12-19: ignore every other domain).

const ORIGIN = 'https://sisyphus-ze.vercel.app';

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve('data/normalized');
const readJson = <T>(name: string): T => JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8')) as T;

const DETAIL_FILES = [
  'characters.json',
  'tidemarks.json',
  'equipment.json',
  'items.json',
  'enemies.json',
  'drops.json',
  'recipes.json',
  'stages.json',
  'story.json'
];

function collectPaths(): string[] {
  // Every page of the navigation, then every record with a page of its own.
  const paths = new Set<string>(domains.flatMap((domain) => [domain.href, ...domainPageLinks(domain).map((link) => link.href)]));
  for (const file of DETAIL_FILES) {
    for (const row of readJson<any[]>(file)) {
      // Names the game does not use yet say too little for a search result.
      if (row.inGame === false) continue;
      paths.add(row.path);
    }
  }
  return [...paths].sort();
}

export const GET: RequestHandler = () => {
  const urls = collectPaths().map((entryPath) => `  <url><loc>${ORIGIN}${entryPath}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=3600'
    }
  });
};
