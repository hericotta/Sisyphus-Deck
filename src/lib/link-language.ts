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

/** Puts the language into the address bar, without a navigation. */
export function showLang(locale: string): void {
  const address = location.pathname + location.search + location.hash;
  const wanted = withLang(address, locale);
  if (wanted !== address) history.replaceState(history.state, '', wanted);
}
