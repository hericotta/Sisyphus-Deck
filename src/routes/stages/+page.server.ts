import type { PageServerLoad } from './$types';
import { getStages } from '#lib/server/data';
import { paginate } from '#lib/pagination';
import { matchesQuery, searchText } from '#lib/search-text';
import { localizedLoad } from '#lib/server/locale-projection';

function haystack(stage: any): string {
  return searchText([
    stage.id,
    stage.stageIndex,
    stage.chapter?.name?.zh,
    stage.chapter?.name?.vi,
    stage.chapter?.name?.en,
    stage.name?.zh,
    stage.name?.vi,
    stage.name?.en,
    stage.description?.zh,
    stage.description?.vi,
    stage.description?.en,
    ...(stage.monsters ?? []).flatMap((monster: any) => [monster.name?.zh, monster.name?.vi, monster.name?.en])
  ]);
}

export const load: PageServerLoad = localizedLoad(({ url, locals }) => {
  const q = (url.searchParams.get('q') ?? '').trim();
  const chapter = url.searchParams.get('chapter') ?? '';
  const sort = url.searchParams.get('sort') ?? 'id';
  const all = getStages();

  const chapters = [...new Map(
    all
      .filter((stage) => stage.chapter?.id !== undefined && stage.chapter?.id !== null)
      .map((stage) => [String(stage.chapter.id), { id: stage.chapter.id, name: stage.chapter.number ?? stage.chapter.name ?? null }])
  ).values()].sort((a, b) => Number(a.id) - Number(b.id));

  let filtered = all.filter((stage) => {
    if (q && !matchesQuery(haystack(stage), q)) return false;
    if (chapter && String(stage.chapter?.id) !== chapter) return false;
    return true;
  });

  filtered = filtered.slice().sort((a, b) => {
    if (sort === 'name') {
      return String(a.name?.[locals.locale] ?? a.name?.en ?? a.name?.zh ?? '').localeCompare(
        String(b.name?.[locals.locale] ?? b.name?.en ?? b.name?.zh ?? ''),
        locals.locale
      );
    }
    if (sort === 'index') return String(a.stageIndex ?? '').localeCompare(String(b.stageIndex ?? ''), undefined, { numeric: true });
    if (sort === 'monsters') return (b.monsters?.length ?? 0) - (a.monsters?.length ?? 0) || a.id - b.id;
    return a.id - b.id;
  });

  const page = paginate(filtered, url.searchParams.get('page'), 24);
  return {
    ...page,
    items: page.items.map((stage) => ({
      id: stage.id,
      path: stage.path,
      name: stage.name,
      description: stage.description,
      stageIndex: stage.stageIndex,
      chapter: stage.chapter?.number ?? stage.chapter?.name ?? null,
      commentLevel: stage.commentLevel,
      heads: (stage.monsters ?? []).filter((monster: any) => monster.iconSrc).slice(0, 6).map((monster: any) => monster.iconSrc)
    })),
    // Title, summary and scene of the chosen chapter for the page header.
    chapter: chapter ? (all.find((stage) => String(stage.chapter?.id) === chapter)?.chapter ?? null) : null,
    // Every stage of the list, also those of the other pages.
    ids: filtered.map((stage) => stage.id),
    baseUrl: `${url.pathname}${url.search}`,
    filters: { q, chapter, sort },
    facets: { chapters },
    totalAll: all.length
  };
});
