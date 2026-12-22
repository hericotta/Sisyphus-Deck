import type { RequestHandler } from './$types';
import { domainPageLinks, domains } from '#lib/domain';
import { abyssRoutes } from '#lib/server/abyss';
import {
  getCharacters,
  getDrops,
  getEnemies,
  getEquipment,
  getItems,
  getMeta,
  getRecipes,
  getSourceItems,
  getStages,
  getStory,
  getTidemarks,
  getUpcoming
} from '#lib/server/data';

// Read-only sitemap: every page of the navigation and every detail page of the
// generated read model; nothing is invented. The domain is the one and only
// production domain (owner decision 2026-12-19: ignore every other domain).

const ORIGIN = 'https://sisyphus-ze.vercel.app';

function collectPaths(): string[] {
  const upcoming = getUpcoming();
  const pages = domains.flatMap((domain) => [domain.href, ...domainPageLinks(domain).map((link) => link.href)]);
  const details = [
    getCharacters(),
    upcoming.characters,
    getTidemarks(),
    upcoming.tidemarks,
    getEquipment(),
    getItems(),
    getSourceItems(),
    getEnemies(),
    getStages(),
    getDrops(),
    getRecipes(),
    getStory(),
    ...abyssRoutes().map((route) => route.seasons)
  ].flatMap((rows) => rows.map((row: { path?: string | null }) => row.path));
  return [...new Set([...pages, ...details])].filter((path): path is string => Boolean(path?.startsWith('/'))).sort();
}

export const GET: RequestHandler = () => {
  // The data only changes with a new build.
  const lastmod = String(getMeta().generatedAt).slice(0, 10);
  const urls = collectPaths()
    .map((path) => `  <url>\n    <loc>${ORIGIN}${path}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=3600'
    }
  });
};
