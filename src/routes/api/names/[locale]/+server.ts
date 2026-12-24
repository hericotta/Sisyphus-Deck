import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { R2_PUBLIC_BASE, r2Src } from '#lib/assets';
import { display } from '#lib/format';
import { isAvailableLocale } from '#lib/languages';
import { getSearchIndex } from '#lib/server/data';
import type { NameRow } from '#lib/suggest';

const LONGEST_NAME = 80;
const rows = new Map<string, NameRow[]>();

function namesIn(locale: string): NameRow[] {
  const known = rows.get(locale);
  if (known) return known;
  const list: NameRow[] = [];
  for (const doc of getSearchIndex()) {
    const name = display(doc.name, locale).text;
    // A phone post has no name; a chat is called by its first line, which can be a whole paragraph.
    if (!name || name.length > LONGEST_NAME) continue;
    const others = [...new Set<string>([doc.name.zh, doc.name.en, doc.name.vi, doc.name.ja, doc.name.ru].filter((other) => other && other !== name))];
    list.push([doc.type, doc.path, name, others, r2Src(doc.iconSrc)?.slice(R2_PUBLIC_BASE.length + 1) ?? 0]);
  }
  rows.set(locale, list);
  return list;
}

/** Every record's name, for the suggestions of the search box (#lib/suggest). The same for all visitors. */
export const GET: RequestHandler = ({ params }) => {
  if (!isAvailableLocale(params.locale)) return new Response('Unsupported locale', { status: 400 });
  return json(namesIn(params.locale), { headers: { 'cache-control': 'public, max-age=3600, s-maxage=86400' } });
};
