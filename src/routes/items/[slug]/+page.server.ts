import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getItem } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const full = getItem(params.slug);
  if (!full) throw error(404, 'Item not found');
  const { raw, provenance, ...item } = full as any;
  return { item };
});
