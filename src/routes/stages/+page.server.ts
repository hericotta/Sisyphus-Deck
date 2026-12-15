import type { PageServerLoad } from './$types';
import { getStages } from '#lib/server/data';
import { paginate } from '#lib/pagination';
import { localizedLoad } from '#lib/server/locale-projection';

function haystack(stage: any): string {
  return [
    stage.id,
    stage.stageIndex,
    stage.comment,
    stage.chapter?.id,
    stage.chapter?.label,
    stage.name?.zh,
    stage.name?.vi,
    stage.name?.en,
    stage.description?.zh,
    stage.description?.vi,
    stage.description?.en
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export const load: PageServerLoad = localizedLoad(({ url, locals }) => {
  const q = (url.searchParams.get('q') ?? '').trim();
  const chapter = url.searchParams.get('chapter') ?? '';
  const sort = url.searchParams.get('sort') ?? 'id';
  const all = getStages();

  const chapters = [...new Map(
    all
      .filter((stage) => stage.chapter?.id !== undefined && stage.chapter?.id !== null)
      .map((stage) => [String(stage.chapter.id), { id: stage.chapter.id, name: stage.chapter.name ?? null }])
  ).values()].sort((a, b) => Number(a.id) - Number(b.id));

  let filtered = all.filter((stage) => {
    if (q && !haystack(stage).includes(q.toLowerCase())) return false;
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
    if (sort === 'drops') return (b.drops?.length ?? 0) - (a.drops?.length ?? 0) || a.id - b.id;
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
      stageIndexLabel: stage.stageIndexLabel,
      commentLabel: stage.commentLabel,
      comment: stage.comment,
      chapter: stage.chapter,
      stageType: stage.stageType,
      stageHard: stage.stageHard,
      commentLevel: stage.commentLevel,
      monsters: stage.monsters?.length ?? 0,
      drops: stage.drops?.length ?? 0,
      counts: stage.counts
    })),
    baseUrl: `${url.pathname}${url.search}`,
    filters: { q, chapter, sort },
    facets: { chapters },
    totalAll: all.length
  };
});
