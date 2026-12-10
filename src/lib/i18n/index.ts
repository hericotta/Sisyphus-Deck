import { vi } from './vi';
import { en } from './en';
import { zh } from './zh';
import type { Locale, TranslationKey } from './vi';

export type { Locale, TranslationKey };
export { MESSAGE_LOCALES } from './vi';

export const messages: Record<string, Partial<typeof vi>> = { vi, en, zh };

const MISSING_KEY_FALLBACK: Record<string, string> = {
  vi: 'Chưa xác minh',
  en: 'Unverified',
  zh: '未验证'
};

export function t(locale: Locale, key: TranslationKey): string {
  // Never expose the internal key itself: a missing translation degrades to a
  // localized generic fallback instead of leaking `section.key` text to users.
  return (
    messages[locale]?.[key] ??
    messages.en?.[key] ??
    messages.vi[key] ??
    MISSING_KEY_FALLBACK[locale] ??
    '—'
  );
}

export function tf(
  locale: Locale,
  key: keyof typeof vi,
  values: Record<string, string | number>
): string {
  let message = t(locale, key);
  for (const [name, value] of Object.entries(values)) {
    message = message.replaceAll(`{${name}}`, String(value));
  }
  return message;
}

/**
 * Syntactic locale guard. Whether a locale is actually enabled is decided by
 * isAvailableLocale() from src/lib/languages.ts using the Crowdin registry.
 */
export function isLocale(value: string | null | undefined): value is Locale {
  return typeof value === 'string' && /^[A-Za-z]{2,3}(?:[-_][A-Za-z0-9]{2,8})*$/.test(value);
}
