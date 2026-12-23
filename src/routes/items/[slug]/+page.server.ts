import type { PageServerLoad } from './$types';
import { error, redirect } from '@sveltejs/kit';
import { getItem, getMaterialKey, getRedirect } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ params, url }) => {
  const item = getItem(params.slug);
  if (item) return { item, stockKey: getMaterialKey(item.path) };
  const moved = getRedirect(url.pathname);
  if (moved) throw redirect(301, moved);
  throw error(404, 'Item not found');
});
