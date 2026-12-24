import type vi from './messages/vi';

export type Locale = string;

/**
 * UI message catalogues exist for vi, en, ja, ru and zh (src/lib/messages/*.ts), one module
 * per language so the browser downloads only the visitor's catalogue. Locale codes
 * themselves are validated against the languages of #lib/languages on the server.
 *
 * The server registers every catalogue up front (src/lib/server/messages.ts, loaded
 * by hooks.server.ts); the browser loads its single catalogue in +layout.ts before
 * the first render. Switching language reloads the page, so one is enough.
 */
export type Messages = typeof vi;
export type TranslationKey = keyof Messages;

const catalogues: Record<string, Messages> = {};

const loaders: Record<string, () => Promise<{ default: Messages }>> = {
  vi: () => import('./messages/vi'),
  en: () => import('./messages/en'),
  ja: () => import('./messages/ja'),
  ru: () => import('./messages/ru'),
  zh: () => import('./messages/zh')
};

export function registerMessages(locale: Locale, catalogue: Messages): void {
  catalogues[locale] = catalogue;
}

/** Load the catalogue for `locale` (English when the language has none). */
export async function loadMessages(locale: Locale): Promise<void> {
  const code = locale in loaders ? locale : 'en';
  if (!catalogues[code]) catalogues[code] = (await loaders[code]()).default;
}

/** Whether `key` is a known UI message key (for keys built at runtime). */
export function isTranslationKey(key: string): key is TranslationKey {
  return Object.values(catalogues).some((catalogue) => key in catalogue);
}

const MISSING_KEY_FALLBACK: Record<string, string> = {
  vi: 'Chưa xác minh',
  en: 'Unverified',
  ja: '未確認',
  ru: 'Не проверено',
  zh: '未验证'
};

export function t(locale: Locale, key: TranslationKey): string {
  // Never expose the internal key itself: a missing translation degrades to a
  // localized generic fallback instead of leaking `section.key` text to users.
  return (
    catalogues[locale]?.[key] ??
    catalogues.en?.[key] ??
    catalogues.vi?.[key] ??
    MISSING_KEY_FALLBACK[locale] ??
    '—'
  );
}

/** Which of three forms a Russian noun has after a number: 1 день, 2 дня, 5 дней; 1,5 дня. */
function countForm(value: string | number): 0 | 1 | 2 {
  const written = String(value);
  if (/\d[.,]\d/.test(written)) return 1;
  const count = Number(written.replace(/\D/g, '')) % 100;
  if (count % 10 === 1 && count !== 11) return 0;
  return count % 10 >= 2 && count % 10 <= 4 && (count < 12 || count > 14) ? 1 : 2;
}

/** The message with its values filled in; `{n|день|дня|дней}` is the form of the word that fits `n`. */
export function tf(
  locale: Locale,
  key: TranslationKey,
  values: Record<string, string | number>
): string {
  let message = t(locale, key).replace(/\{(\w+)\|([^{}]*)\}/g, (whole, name, forms) => (name in values ? forms.split('|')[countForm(values[name])] : whole));
  for (const [name, value] of Object.entries(values)) {
    message = message.replaceAll(`{${name}}`, String(value));
  }
  return message;
}
