import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getRecipe, getRecipes } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';
import { byId, placeOf } from '#lib/server/neighbours';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const recipe = getRecipe(params.slug);
  if (!recipe) throw error(404, 'Recipe not found');
  return { recipe, place: placeOf(getRecipes().filter((other) => other.group.key === recipe.group.key), recipe.id, byId) };
});
