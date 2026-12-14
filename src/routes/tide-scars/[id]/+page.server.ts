import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getTidemark } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const card = getTidemark(params.id);
  if (!card) throw error(404, 'Tidemark not found');
  return { card };
});
