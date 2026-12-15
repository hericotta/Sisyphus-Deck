import type { PageServerLoad } from './$types';
import { getDrops } from '#lib/server/data';
import { paginate } from '#lib/pagination';
import { searchText } from '#lib/search-text';
import { localizedLoad } from '#lib/server/locale-projection';

function haystack(drop: any): string {
  return searchText([
    drop.id,
    drop.comment,
    drop.label?.vi,
    drop.label?.en,
    drop.provenance?.sourceTable,
    ...drop.pools.flatMap((pool: any) => [pool.id, pool.comment, pool.label?.vi, pool.label?.en, pool.dropRate]),
    ...drop.stages.flatMap((stage: any) => [stage.id, stage.stageIndex, stage.name?.zh, stage.name?.vi, stage.name?.en])
  ]);
}

export const load: PageServerLoad = localizedLoad(({ url }) => {
  const q = (url.searchParams.get('q') ?? '').trim();
  const sort = url.searchParams.get('sort') ?? 'id';
  const state = url.searchParams.get('state') ?? '';
  const all = getDrops();

  let filtered = all.filter((drop) => {
    if (q && !haystack(drop).includes(q.toLowerCase())) return false;
    if (state === 'found' && !drop.pools.some((pool: any) => pool.found)) return false;
    if (state === 'missing' && !drop.pools.some((pool: any) => !pool.found)) return false;
    if (state === 'stages' && !drop.stages.length) return false;
    if (state === 'no-pools' && drop.pools.length) return false;
    return true;
  });

  filtered = filtered.slice().sort((a, b) => {
    if (sort === 'pools') return b.counts.pools - a.counts.pools || a.id - b.id;
    if (sort === 'rewards') return b.counts.rewards - a.counts.rewards || a.id - b.id;
    if (sort === 'stages') return b.counts.stages - a.counts.stages || a.id - b.id;
    return a.id - b.id;
  });

  const page = paginate(filtered, url.searchParams.get('page'), 30);
  return {
    ...page,
    baseUrl: `${url.pathname}${url.search}`,
    filters: { q, sort, state },
    totalAll: all.length,
    totalPools: all.reduce((sum, drop) => sum + drop.counts.pools, 0),
    totalRewards: all.reduce((sum, drop) => sum + drop.counts.rewards, 0)
  };
});
