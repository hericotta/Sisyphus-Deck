import type { LayoutServerLoad } from './$types';
import { getMeta } from '#lib/server/data';
import { languageOptions } from '#lib/languages';

export const load: LayoutServerLoad = ({ locals }) => {
  const player = locals.player && { name: locals.player.name, avatarSrc: locals.player.avatarSrc };
  return { locale: locals.locale, player, dataUpdatedAt: getMeta().generatedAt, languages: languageOptions };
};
