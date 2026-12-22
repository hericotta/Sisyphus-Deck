import type { PageServerLoad } from './$types';
import { getRecipes } from '#lib/server/data';
import { paginate } from '#lib/pagination';
import { matchesQuery, searchText } from '#lib/search-text';
import { localizedLoad } from '#lib/server/locale-projection';

const GROUPS = ['cooking', 'crafting', 'synthesis', 'dismantle'];

function haystack(recipe: any): string {
  const names = [recipe.name, ...recipe.costs.map((cost: any) => cost.name), ...recipe.rewards.map((reward: any) => reward.name)];
  return searchText([recipe.id, ...names.flatMap((name) => [name?.zh, name?.vi, name?.en])]);
}

export const load: PageServerLoad = localizedLoad(({ url, locals }) => {
  const q = (url.searchParams.get('q') ?? '').trim();
  const tab = url.searchParams.get('tab') ?? '';
  const group = GROUPS.includes(tab) ? tab : tab === 'compose' ? 'synthesis' : GROUPS[0];
  const sort = url.searchParams.get('sort') ?? 'id';
  const rare = url.searchParams.get('rare') ?? '';
  const all = getRecipes();
  const inGroup = all.filter((recipe) => recipe.group.key === group);
  const nameOf = (recipe: any) => String(recipe.name?.[locals.locale] ?? recipe.name?.zh ?? '');

  const filtered = inGroup
    .filter((recipe) => !(q && !matchesQuery(haystack(recipe), q)) && !(rare && String(recipe.rareLevel) !== rare))
    .sort((a, b) => {
      if (sort === 'name') return nameOf(a).localeCompare(nameOf(b), locals.locale);
      if (sort === 'rare') return (b.rareLevel ?? 0) - (a.rareLevel ?? 0) || a.id - b.id;
      return a.id - b.id;
    });

  const page = paginate(filtered, url.searchParams.get('page'), 30);
  return {
    ...page,
    items: page.items.map(({ path, name, iconSrc, rareLevel, unlock, costs, rewards }) => ({
      path,
      name,
      iconSrc,
      rareLevel,
      unlock,
      costs: costs.map(({ name, num }: any) => ({ name, num })),
      rewards: rewards.map(({ name, num }: any) => ({ name, num }))
    })),
    baseUrl: `${url.pathname}${url.search}`,
    filters: { q, sort, group, rare },
    groups: GROUPS.map((key) => {
      const rows = all.filter((recipe) => recipe.group.key === key);
      return { key, name: rows[0]?.group.name ?? null, count: rows.length };
    }),
    facets: { rareLevels: [...new Set(inGroup.map((recipe) => recipe.rareLevel).filter(Boolean))].sort((a, b) => b - a) }
  };
});
