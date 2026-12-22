import type { PageServerLoad } from './$types';
import { getSearchIndex, search } from '#lib/server/data';
import { paginate } from '#lib/pagination';
import { localizedLoad } from '#lib/server/locale-projection';

const LIMIT = 300;

export const load: PageServerLoad = localizedLoad(({ url }) => {
  const q = (url.searchParams.get('q') ?? '').trim();
  const type = (url.searchParams.get('type') ?? '').trim();
  // Every type in the index stays on offer; with a query each shows how many of its records match.
  const all = q ? search(q) : [];
  const typeCounts = new Map<string, number>(getSearchIndex().map((doc) => [doc.type, 0]));
  for (const doc of all) typeCounts.set(doc.type, typeCounts.get(doc.type)! + 1);
  const results = (type ? all.filter((doc) => doc.type === type) : all).slice(0, LIMIT);
  const page = paginate(results, url.searchParams.get('page'), 30);
  return {
    ...page,
    items: page.items.map(({ type, path, name, snippet, iconSrc }) => ({ type, path, name, snippet, iconSrc })),
    baseUrl: `${url.pathname}${url.search}`,
    filters: { q, type },
    types: [...typeCounts.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => a.value.localeCompare(b.value)),
    truncated: results.length >= LIMIT
  };
}, { names: false }); // the results show the words that were searched for
