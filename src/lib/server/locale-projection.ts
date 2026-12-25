/**
 * Page payloads only need the visitor's language. A localized value
 * `{ key, zh, vi, en, ja, ru, translations }` is reduced to `{ key, zh, translations: { [locale]: text } }`,
 * keeping zh as the fallback `display()` already uses. So a text shown in any other
 * language than the one it was asked for in turns Chinese: whatever the browser fetches
 * or keeps has to be asked for again when the language changes, which happens in place.
 *
 * Fields that only describe the source stay on the server: the raw table row,
 * where it came from, and the designers' comments (internal notes that name
 * people and documents). No page shows them.
 *
 * Results are memoized per source object and locale, so the shared cached
 * data is projected once, not on every request.
 */
import type { ServerLoadEvent } from '@sveltejs/kit';
import { personalize } from './player';

const LOCALIZED_FIELDS = new Set(['key', 'zh', 'vi', 'en', 'ja', 'ru', 'translations', 'viSource', 'enSource', 'translationSources']);
const SERVER_ONLY_FIELDS = new Set(['raw', 'provenance', 'comment', 'Comment']);
const memo = new Map<string, WeakMap<object, unknown>>();

function isLocalized(value: Record<string, unknown>): boolean {
  return 'zh' in value && ('translations' in value || ('vi' in value && 'en' in value));
}

export function forLocale<T>(value: T, locale: string): T {
  if (!value || typeof value !== 'object') return value;
  let cache = memo.get(locale);
  if (!cache) memo.set(locale, (cache = new WeakMap()));
  const hit = cache.get(value as object);
  if (hit !== undefined) return hit as T;

  let out: unknown;
  if (Array.isArray(value)) {
    out = value.map((item) => forLocale(item, locale));
  } else {
    const record = value as Record<string, unknown>;
    if (isLocalized(record)) {
      const translations = record.translations as Record<string, string> | undefined;
      const fromMap = translations?.[locale];
      const direct = record[locale];
      const text = typeof fromMap === 'string' && fromMap.trim() ? fromMap : typeof direct === 'string' && direct.trim() ? direct : null;
      const slim: Record<string, unknown> = {};
      if ('key' in record) slim.key = record.key;
      slim.zh = record.zh ?? null;
      if (text) slim.translations = { [locale]: text };
      else if (!record.zh) {
        // No zh to fall back on: keep the other languages display() would try next.
        slim.vi = record.vi ?? null;
        slim.en = record.en ?? null;
      }
      for (const [key, child] of Object.entries(record)) {
        if (!LOCALIZED_FIELDS.has(key) && !SERVER_ONLY_FIELDS.has(key)) slim[key] = forLocale(child, locale);
      }
      out = slim;
    } else {
      const copy: Record<string, unknown> = {};
      for (const [key, child] of Object.entries(record)) {
        if (!SERVER_ONLY_FIELDS.has(key)) copy[key] = forLocale(child, locale);
      }
      out = copy;
    }
  }
  cache.set(value as object, out);
  return out as T;
}

/**
 * Wrap a server load so its result is projected to the request's locale, with the visitor's own
 * name where the texts name the player (`names: false` keeps the game's word).
 */
export function localizedLoad<E extends ServerLoadEvent<any, any, any>, R>(fn: (event: E) => R | Promise<R>, { names = true } = {}) {
  return async (event: E): Promise<R> => {
    const { locale = 'en', player } = event.locals as Partial<App.Locals>;
    const result = forLocale(await fn(event), locale);
    return names && player ? personalize(result, locale, player) : result;
  };
}
