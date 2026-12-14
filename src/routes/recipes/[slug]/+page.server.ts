import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getRecipe } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const recipe = getRecipe(params.slug);
  if (!recipe) throw error(404, 'Recipe not found');
  return { recipe };
});
