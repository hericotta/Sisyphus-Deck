import type { PageServerLoad } from './$types';
import { getStage, getSystems } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

/**
 * A resource dungeon and its chapter share one name, and each has five to seven
 * levels: such a row shows the recommended level instead of the name twice.
 */
function nameLevels(totals: any) {
  if (!totals) return null;
  const categories = totals.categories.map((category: any) => ({
    ...category,
    items: category.items.map((item: any) => {
      if (!item.sub || item.sub.zh !== item.name?.zh) return item;
      const stage = getStage(String(item.path ?? '').replace('/stages/', ''));
      return { ...item, sub: null, level: stage?.commentLevel ?? null };
    })
  }));
  return { ...totals, categories };
}

export const load: PageServerLoad = localizedLoad(() => ({ totals: nameLevels(getSystems().resourceTotals) }));
