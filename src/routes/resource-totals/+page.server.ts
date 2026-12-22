import type { PageServerLoad } from './$types';
import { getStage, getSystems } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

/**
 * Names for the rows the totals leave unclear. A resource dungeon and its chapter
 * share one name, and each has five to seven levels: such a row shows the
 * recommended level instead of the name twice. Achievements without a title in the
 * text map take the title of the achievements page.
 */
function nameRows({ resourceTotals: totals, achievements }: any) {
  if (!totals) return null;
  const titles = new Map((achievements ?? []).flatMap((type: any) => type.entries).map((entry: any) => [`ta-${entry.id}`, entry.title]));
  const categories = totals.categories.map((category: any) => ({
    ...category,
    items: category.items.map((item: any) => {
      if (!item.name && titles.has(item.id)) return { ...item, name: titles.get(item.id) };
      if (!item.sub || item.sub.zh !== item.name?.zh) return item;
      const stage = getStage(String(item.path ?? '').replace('/stages/', ''));
      return { ...item, sub: null, level: stage?.commentLevel ?? null };
    })
  }));
  return { ...totals, categories };
}

export const load: PageServerLoad = localizedLoad(() => ({ totals: nameRows(getSystems()) }));
