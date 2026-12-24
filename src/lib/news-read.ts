/**
 * Which announcements this visitor has dealt with. Two cookies hold their ids: `news-read` those
 * read for good, `news-later` those put off for a day. The server reads them to send only what
 * the pop-up still has to show; there is nothing to keep on the server.
 */
export const READ_COOKIE = 'news-read';
export const LATER_COOKIE = 'news-later';

const DAY = 60 * 60 * 24;
/** The longest a browser keeps a cookie. */
const FOR_GOOD = DAY * 400;
const LIMIT = 50;
/** How many of the newest announcements the pop-up may show: a new visitor does not get the whole list. */
const IN_POPUP = 3;

/** The ids in a cookie, whatever state it is in. */
export function parseNewsIds(text: string | null | undefined): string[] {
  const ids = (text ?? '').split('.').filter((id) => /^[a-z][a-z0-9-]{0,63}$/.test(id));
  return [...new Set(ids)].slice(0, LIMIT);
}

export function withNewsIds(text: string | null | undefined, ids: string[]): string {
  return parseNewsIds([...ids, ...parseNewsIds(text)].join('.')).join('.');
}

/** What the pop-up still has to show of a list, newest first, given the visitor's two cookies. */
export function unreadNews<T extends { id: string }>(entries: T[], ...cookies: (string | undefined)[]): T[] {
  const done = new Set(cookies.flatMap(parseNewsIds));
  return entries.slice(0, IN_POPUP).filter((entry) => !done.has(entry.id));
}

/** Not to be shown again: ever, once read, or until tomorrow. */
export function hideNews(ids: string[], read: boolean): void {
  const name = read ? READ_COOKIE : LATER_COOKIE;
  const old = document.cookie.split('; ').find((pair) => pair.startsWith(`${name}=`))?.slice(name.length + 1);
  const secure = location.protocol === 'https:' ? '; secure' : '';
  document.cookie = `${name}=${withNewsIds(old, ids)}; path=/; max-age=${read ? FOR_GOOD : DAY}; samesite=lax${secure}`;
}
