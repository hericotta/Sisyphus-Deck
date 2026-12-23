import type { PageServerLoad } from './$types';
import { getStory, getStoryTexts } from '#lib/server/data';
import { getStoryContents, postCard } from '#lib/server/story';
import { paginate } from '#lib/pagination';
import { matchesQuery, searchText } from '#lib/search-text';
import { display } from '#lib/format';
import type { Locale } from '#lib/i18n';
import { localizedLoad } from '#lib/server/locale-projection';

const PREVIEW_LENGTH = 180;

/** Two lines of text for a list row: the summary, else the opening lines. */
function preview(entry: any, locale: Locale): string {
  const title = display(entry.titleValue, locale).text;
  const body = display(entry.textValue, locale).text;
  let text = body && body !== title ? body : '';
  for (const line of text ? [] : entry.lines) {
    text += `${text ? ' / ' : ''}${display(line.textValue, locale).text ?? ''}`;
    if (text.length > PREVIEW_LENGTH) break;
  }
  text = text.replace(/\s+/g, ' ').trim();
  return text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH).trimEnd()}…` : text;
}

function haystack(entry: any): string {
  return searchText([
    entry.id,
    entry.kind,
    entry.title,
    entry.titleValue?.vi,
    entry.titleValue?.en,
    entry.text,
    entry.textValue?.vi,
    entry.textValue?.en,
    ...entry.lines.flatMap((line: any) => [line.label, line.text, line.textValue?.vi, line.textValue?.en]),
    ...(entry.post?.comments ?? []).flatMap((comment: any) => [comment.text?.zh, comment.text?.vi, comment.text?.en]),
    ...entry.heroes.flatMap((hero: any) => [hero.id, hero.name?.zh, hero.name?.vi, hero.name?.en])
  ]);
}

export const load: PageServerLoad = localizedLoad(({ url, locals }) => {
  const q = (url.searchParams.get('q') ?? '').trim();
  const kind = url.searchParams.get('kind') ?? '';
  const sort = url.searchParams.get('sort') ?? 'id';
  const all = getStory();
  const kindCounts = new Map<string, number>();
  for (const entry of all) kindCounts.set(entry.kind, (kindCounts.get(entry.kind) ?? 0) + 1);
  const shared = {
    filters: { q, kind, sort },
    kinds: [...kindCounts].map(([value, count]) => ({ value, count })).sort((a, b) => a.value.localeCompare(b.value))
  };

  // Without a search or a group: the table of contents.
  if (!q && !kind && !url.searchParams.has('page')) return { ...shared, contents: getStoryContents(), list: null };

  let filtered = getStoryTexts().filter((entry) => {
    if (kind && entry.kind !== kind) return false;
    if (q && !matchesQuery(haystack(entry), q)) return false;
    return true;
  });

  filtered = filtered.slice().sort((a, b) => {
    if (sort === 'title') return String(a.titleValue?.[locals.locale] ?? a.titleValue?.en ?? a.titleValue?.zh ?? a.title ?? '').localeCompare(String(b.titleValue?.[locals.locale] ?? b.titleValue?.en ?? b.titleValue?.zh ?? b.title ?? ''), locals.locale);
    if (sort === 'kind') return a.kind.localeCompare(b.kind) || a.id - b.id;
    return a.id - b.id;
  });

  const page = paginate(filtered, url.searchParams.get('page'), 40);
  return {
    ...shared,
    contents: null,
    list: {
      ...page,
      items: page.items.map((entry) => ({
        path: entry.path,
        kind: entry.kind,
        title: entry.titleValue,
        preview: preview(entry, locals.locale),
        heroes: entry.heroes,
        post: entry.post ? postCard(entry) : null
      })),
      baseUrl: `${url.pathname}${url.search}`
    }
  };
});
