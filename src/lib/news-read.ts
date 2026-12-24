/**
 * The newest announcement opens in a window once per browser. The cookie `news-seen` holds the ids
 * of those already shown, so the server sends one only while it is new to this visitor; there is
 * nothing to keep on the server.
 */
export const SEEN_COOKIE = 'news-seen';

/** The longest a browser keeps a cookie: 400 days. */
const MAX_AGE = 60 * 60 * 24 * 400;
/** Older ids are of no use: only the newest announcement is ever shown. */
const LIMIT = 10;

/** The ids in the cookie, whatever state it is in. */
export function parseSeen(text: string | null | undefined): string[] {
  const ids = (text ?? '').split('.').filter((id) => /^[a-z][a-z0-9-]{0,63}$/.test(id));
  return [...new Set(ids)].slice(0, LIMIT);
}

export function withSeen(text: string | null | undefined, id: string): string {
  return parseSeen([id, ...parseSeen(text)].join('.')).join('.');
}

/** The first of a list that starts with the newest, unless this visitor has seen it. */
export function newestUnseen<T extends { id: string }>(entries: T[], cookie: string | undefined): T | null {
  const newest = entries[0];
  return newest && !parseSeen(cookie).includes(newest.id) ? newest : null;
}

export function markSeen(id: string): void {
  const old = document.cookie.split('; ').find((pair) => pair.startsWith(`${SEEN_COOKIE}=`))?.slice(SEEN_COOKIE.length + 1);
  const secure = location.protocol === 'https:' ? '; secure' : '';
  document.cookie = `${SEEN_COOKIE}=${withSeen(old, id)}; path=/; max-age=${MAX_AGE}; samesite=lax${secure}`;
}
