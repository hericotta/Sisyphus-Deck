import type { LayoutServerLoad } from './$types';
import { getMeta } from '#lib/server/data';
import { languageOptions } from '#lib/languages';
import { newestUnseen, SEEN_COOKIE } from '#lib/news-read';
import { forLocale } from '#lib/server/locale-projection';
import { announcements } from '#lib/server/updates';

export const load: LayoutServerLoad = ({ locals, cookies, url }) => {
  // Reading the address makes this run again with every page. The texts of a page come in one
  // language, so the language of the site has to come from the same request.
  void url.pathname;
  const player = locals.player && { name: locals.player.name, avatarSrc: locals.player.avatarSrc };
  const news = forLocale(newestUnseen(announcements, cookies.get(SEEN_COOKIE)), locals.locale);
  return { locale: locals.locale, player, dataUpdatedAt: getMeta().generatedAt, languages: languageOptions, news };
};
