import type { RequestHandler } from './$types';
import { domainPageLinks, domains } from '#lib/domain';
import { abyssRoutes } from '#lib/server/abyss';
import {
  getCharacters,
  getDrops,
  getEnemies,
  getEquipment,
  getItems,
  getRecipes,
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
    // Names the game does not use yet say too little for a search result.
    getItems().filter((item) => item.inGame),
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
  // No <lastmod>: the build date would claim that every page changed with every build.
  const urls = collectPaths()
    .map((path) => `  <url><loc>${ORIGIN}${path}</loc></url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=3600'
    }
  });
};
