import type { LayoutServerLoad } from './$types';
import { getMeta } from '#lib/server/data';
import { languageOptions } from '#lib/languages';
import { LATER_COOKIE, READ_COOKIE, unreadNews } from '#lib/news-read';
import { forLocale } from '#lib/server/locale-projection';
import { announcements } from '#lib/server/updates';

export const load: LayoutServerLoad = ({ locals, cookies }) => {
  const player = locals.player && { name: locals.player.name, avatarSrc: locals.player.avatarSrc };
  const news = forLocale(unreadNews(announcements, cookies.get(READ_COOKIE), cookies.get(LATER_COOKIE)), locals.locale);
  return { locale: locals.locale, player, dataUpdatedAt: getMeta().generatedAt, languages: languageOptions, news };
};
