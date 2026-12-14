import type { PageServerLoad } from './$types';
import { getBuffs } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ url }) => {
  const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
  const all = getBuffs();
  const items = all.filter((item) => {
    if (!q) return true;
    return [item.id, item.dataName, item.name?.zh, item.name?.vi, item.name?.en, item.description?.zh, item.description?.vi, item.description?.en, item.cond?.zh, item.effect?.zh]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  });
  return { items, totalAll: all.length, filters: { q: url.searchParams.get('q') ?? '' } };
});
