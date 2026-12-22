import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { getItems } from '#lib/server/data';
import { matchesQuery, searchText } from '#lib/search-text';
import { localizedLoad } from '#lib/server/locale-projection';

const haystack = (item: any) =>
  searchText([item.id, item.name.zh, item.name.vi, item.name.en, item.description?.zh, item.description?.vi, item.description?.en]);

export const load: PageServerLoad = localizedLoad(({ url, locals }) => {
  // The second item list of older versions; its entries are part of the one list now.
  if (url.searchParams.get('tab') === 'source') throw redirect(301, '/items');

  const tab = url.searchParams.get('tab') === 'names' ? 'names' : 'game';
  const q = (url.searchParams.get('q') ?? '').trim();
  const category = url.searchParams.get('category') ?? '';
  const sort = url.searchParams.get('sort') ?? '';

  // items.json is in the order of its groups already.
  const all = getItems().filter((item) => item.inGame === (tab === 'game'));
  const facets = [...Map.groupBy(all, (item) => item.category as string)].map(([id, items]) => ({ id, count: items.length }));

  const found = all.filter((item) => (!category || item.category === category) && (!q || matchesQuery(haystack(item), q)));
  if (sort === 'name') found.sort((a, b) => String(a.name[locals.locale]).localeCompare(String(b.name[locals.locale]), locals.locale));
  if (sort === 'rare') found.sort((a, b) => (b.rareLevel ?? 0) - (a.rareLevel ?? 0));

  const byCategory = Map.groupBy(found, (item) => item.category as string);
  return {
    tab,
    filters: { q, category, sort },
    facets,
    groups: facets
      .filter(({ id }) => byCategory.has(id))
      .map(({ id }) => ({
        id,
        items: byCategory.get(id)!.map(({ path, name, description, iconSrc, rareLevel, exp, affinity }) => ({
          path,
          name,
          iconSrc,
          rareLevel,
          exp,
          affinity,
          // Names without a picture or a rarity show their text instead.
          description: tab === 'names' ? description : null
        }))
      })),
    counts: { game: getItems().filter((item) => item.inGame).length, names: getItems().filter((item) => !item.inGame).length }
  };
});
