import type { RequestHandler } from './$types';
import { error, json } from '@sveltejs/kit';
import { getCharacter } from '#lib/server/data';
import { forLocale } from '#lib/server/locale-projection';
import { personalize } from '#lib/server/player';

/** Story chapter bodies for one character, in the visitor's language and with their name. */
export const GET: RequestHandler = ({ params, locals }) => {
  const character = getCharacter(params.id);
  if (!character) throw error(404, 'Character not found');
  const chapters = (character.storyChapters ?? [])
    .filter((chapter: any) => chapter.text?.zh || chapter.text?.vi || chapter.text?.en)
    .map((chapter: any) => ({ level: chapter.level, text: chapter.text }));
  const texts = forLocale(chapters, locals.locale);
  return json(locals.player ? personalize(texts, locals.locale, locals.player) : texts, {
    headers: { 'cache-control': 'private, no-cache', vary: 'cookie' }
  });
};
