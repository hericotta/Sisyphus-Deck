import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { abyssRoute, seasonSummary } from '#lib/server/abyss';
import { localizedLoad } from '#lib/server/locale-projection';

// A permanent route ships its tower; a seasonal route ships season summaries only.
export const load: PageServerLoad = localizedLoad(({ params }) => {
  const route = abyssRoute(params.route);
  if (!route) throw error(404, 'Abyss route not found');
  return {
    route: {
      id: route.id,
      slug: route.slug,
      path: route.path,
      kind: route.kind,
      typeLabel: route.typeLabel,
      name: route.name,
      description: route.description,
      detail: route.detail,
      rules: route.rules,
      courses: route.courses,
      supplies: route.supplies,
      tower: route.tower,
      seasons: route.seasons.map((season: any) => seasonSummary(season, route))
    }
  };
});
