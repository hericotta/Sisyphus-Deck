import type { PageServerLoad } from './$types';
import { getSystems } from '#lib/server/data';
import { abyssRoutes, featuredSeason, seasonSummary } from '#lib/server/abyss';
import { localizedLoad } from '#lib/server/locale-projection';

// Hub: one card per route. Seasonal routes only send their latest season's summary.
export const load: PageServerLoad = localizedLoad(() => {
  const routes = abyssRoutes().map((route) => ({
    id: route.id,
    slug: route.slug,
    path: route.path,
    kind: route.kind,
    artSrc: route.artSrc,
    typeLabel: route.typeLabel,
    name: route.name,
    description: route.description,
    detail: route.detail,
    stageCount: route.tower?.stages?.length ?? 0,
    seasonCount: route.seasons.length,
    featured: featuredSeason(route) ? seasonSummary(featuredSeason(route), route) : null
  }));
  const abyss = (getSystems() as any).abyss;
  return { title: abyss?.title ?? null, routes, upgrades: abyss?.upgrades ?? [] };
});
