import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { abyssRoute, seasonName, seasonSummary } from '#lib/server/abyss';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const route = abyssRoute(params.route);
  if (!route || route.kind !== 'seasonal') throw error(404, 'Abyss route not found');
  const index = route.seasons.findIndex((season: any) => String(season.id) === params.season);
  if (index === -1) throw error(404, 'Season not found');
  // Seasons are newest first: the next (newer) season sits before this one.
  const newer = route.seasons[index - 1];
  const older = route.seasons[index + 1];
  return {
    route: { slug: route.slug, path: route.path, name: route.name },
    season: { ...route.seasons[index], name: seasonName(route.seasons[index], route) },
    newer: newer ? seasonSummary(newer, route) : null,
    older: older ? seasonSummary(older, route) : null
  };
});
