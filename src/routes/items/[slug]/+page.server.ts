import type { PageServerLoad } from './$types';
import { error, redirect } from '@sveltejs/kit';
import { getItem, getItems, getMaterialKey, getRedirect } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';
import { placeOf } from '#lib/server/neighbours';

export const load: PageServerLoad = localizedLoad(({ params, url }) => {
  const item = getItem(params.slug);
  if (item) return { item, stockKey: getMaterialKey(item.path), place: placeOf(getItems().filter((other) => other.inGame === item.inGame), item.id) };
  const moved = getRedirect(url.pathname);
  if (moved) throw redirect(301, moved);
  throw error(404, 'Item not found');
});
