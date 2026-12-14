import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getItem } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const item = getItem(params.slug);
  if (!item) throw error(404, 'Item not found');
  return { item };
});
