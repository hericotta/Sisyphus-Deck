/**
 * The language in the address: `?lang=vi` opens a page in Vietnamese for whoever gets the link.
 * The server reads it when a page is opened (hooks.server.ts); the browser keeps it in the
 * address bar (root layout), so the links inside the site do without it.
 */
export const LANG_PARAM = 'lang';

/** The address (path, query, hash; or a whole URL) with the language in it, everything else as it was. */
export function withLang(address: string, locale: string): string {
  const [, path, query = '', hash = ''] = /^([^?#]*)(?:\?([^#]*))?(#.*)?$/s.exec(address) ?? [, address];
  const rest = query.split('&').filter((pair) => pair && pair.split('=')[0] !== LANG_PARAM);
  return `${path}?${[...rest, `${LANG_PARAM}=${encodeURIComponent(locale)}`].join('&')}${hash}`;
}

const COOKIE = 'locale';

/** The language the next requests ask for, as the browser has it stored. */
export function storedLocale(cookies: string): string | undefined {
  const value = cookies.split('; ').find((pair) => pair.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  return value ? decodeURIComponent(value) : undefined;
}

export function storeLocale(locale: string): void {
  const secure = location.protocol === 'https:' ? '; secure' : '';
  document.cookie = `${COOKIE}=${encodeURIComponent(locale)}; path=/; max-age=31536000; samesite=lax${secure}`;
}

/**
 * All tabs share the stored language, and the texts come in that language only. The tab in use takes
 * it back when another one, opened from a link in some other language, has changed it.
 */
export function claimLocale(locale: string): void {
  if (![undefined, locale].includes(storedLocale(document.cookie))) storeLocale(locale);
}

/** Puts the language into the address bar, without a navigation. */
export function showLang(locale: string): void {
  const address = location.pathname + location.search + location.hash;
  const wanted = withLang(address, locale);
  if (wanted !== address) history.replaceState(history.state, '', wanted);
}
