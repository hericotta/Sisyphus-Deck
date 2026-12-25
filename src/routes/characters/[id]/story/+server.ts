import type { RequestHandler } from './$types';
import { error, json } from '@sveltejs/kit';
import { isAvailableLocale } from '#lib/languages';
import { getCharacter } from '#lib/server/data';
import { forLocale } from '#lib/server/locale-projection';
import { personalize } from '#lib/server/player';

/** Story chapter bodies for one character, in the language of the page that asks and with the visitor's name. */
export const GET: RequestHandler = ({ params, locals, url }) => {
  const asked = url.searchParams.get('locale');
  const locale = isAvailableLocale(asked) ? asked : locals.locale;
  const character = getCharacter(params.id);
  if (!character) throw error(404, 'Character not found');
  const chapters = (character.storyChapters ?? [])
    .filter((chapter: any) => chapter.text?.zh || chapter.text?.vi || chapter.text?.en)
    .map((chapter: any) => ({ level: chapter.level, text: chapter.text }));
  const texts = forLocale(chapters, locale);
  return json(locals.player ? personalize(texts, locale, locals.player) : texts, {
    headers: { 'cache-control': 'private, no-cache', vary: 'cookie' }
  });
};
