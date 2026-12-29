import type { PageServerLoad } from './$types';
import { getSearchDocs, search } from '#lib/server/data';
import { paginate } from '#lib/pagination';
import { localizedLoad } from '#lib/server/locale-projection';
import { bestLine, cutAround, writtenAs } from '#lib/search-text';
import type { Locale } from '#lib/i18n';

const LIMIT = 300;
const EXCERPT_LENGTH = 220;

/** The passage the words were found in; the opening of the text if that was the name or another language. */
function excerpt(doc: any, q: string, locale: Locale) {
  const lines = String(doc.text[locale] ?? '').split('\n');
  const line = lines[bestLine(lines, q)];
  if (!line || line === doc.name[locale]) return doc.snippet;
  return { ...doc.snippet, [locale]: cutAround(line, q, EXCERPT_LENGTH) };
}

/** What to mark in a result: the words as typed and, for Japanese typed in hiragana, as the text writes them. */
const wanted = (doc: any, q: string, locale: Locale) => (locale === 'ja' ? [q, ...writtenAs(doc.text.ja ?? '', q)].join(' ') : q);

export const load: PageServerLoad = localizedLoad(({ url, locals }) => {
  const q = (url.searchParams.get('q') ?? '').trim();
  const type = (url.searchParams.get('type') ?? '').trim();
  // With a query, the types that have a match and how many; without one, every type in the index.
  const all = q ? search(q) : [];
  const typeCounts = new Map<string, number>(getSearchDocs().map((doc) => [doc.type, 0]));
  for (const doc of all) typeCounts.set(doc.type, typeCounts.get(doc.type)! + 1);
  const results = (type ? all.filter((doc) => doc.type === type) : all).slice(0, LIMIT);
  const page = paginate(results, url.searchParams.get('page'), 30);
  return {
    ...page,
    items: page.items.map((doc) => {
      const marks = wanted(doc, q, locals.locale);
      return { type: doc.type, path: doc.path, name: doc.name, snippet: excerpt(doc, marks, locals.locale), icon: doc.icon, iconSrc: doc.iconSrc, marks };
    }),
    baseUrl: `${url.pathname}${url.search}`,
    filters: { q, type },
    types: [...typeCounts.entries()]
      .filter(([value, count]) => !q || count || value === type)
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => a.value.localeCompare(b.value)),
    matches: all.length,
    truncated: results.length >= LIMIT
  };
}, { names: false }); // the results show the words that were searched for
