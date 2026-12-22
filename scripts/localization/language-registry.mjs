#!/usr/bin/env node
/**
 * Locale normalization and language-registry helpers shared by the
 * translation validator and the data builder.
 *
 * This module deliberately contains no language list. The only locale list is
 * UI_MESSAGE_LOCALES, which describes which UI message catalogues ship in
 * src/lib/messages/ (see src/lib/i18n.ts). It is not a list of Crowdin languages.
 */

const UI_MESSAGE_LOCALES = ['vi', 'en', 'zh'];
const SOURCE_WEBSITE_LOCALE = 'zh';

// Legacy ISO 639 aliases that can otherwise create duplicate language entries.
const LANGUAGE_ALIASES = new Map([
  ['in', 'id'],
  ['iw', 'he'],
  ['ji', 'yi'],
  ['jw', 'jv'],
  ['mo', 'ro'],
  ['sh', 'sr-Latn'],
  ['tl', 'fil']
]);

/**
 * Canonicalize a Crowdin/BCP-47 locale without adding or removing languages.
 * Examples: "vi_vn" -> "vi-VN", "ZH-cn" -> "zh-CN", "en" -> "en".
 */
export function canonicalizeLocale(value) {
  if (value === null || value === undefined) return '';
  const raw = String(value).trim().replace(/_/g, '-');
  if (!raw) return '';
  const parts = raw.split('-').filter(Boolean);
  if (parts.length === 0) return '';
  const language = (LANGUAGE_ALIASES.get(parts[0].toLowerCase()) ?? parts[0]).toLowerCase();
  const rest = parts.slice(1).map((part) => {
    if (/^[A-Za-z]{4}$/.test(part)) return part[0].toUpperCase() + part.slice(1).toLowerCase();
    if (/^[A-Za-z]{2}$/.test(part) || /^\d{3}$/.test(part)) return part.toUpperCase();
    return part.toLowerCase();
  });
  return [language, ...rest].join('-');
}

function localeBase(value) {
  return canonicalizeLocale(value).split('-')[0] ?? '';
}

/**
 * Collapse regional/script spellings that denote the same translation family.
 * Simplified Chinese and Traditional Chinese stay distinct.
 */
export function languageFamilyKey(value) {
  const canonical = canonicalizeLocale(value);
  if (!canonical) return '';
  const base = localeBase(canonical);
  if (base === 'zh') {
    if (/-(hant|tw|hk|mo)\b/i.test(canonical)) return 'zh-hant';
    return 'zh-hans';
  }
  if (UI_MESSAGE_LOCALES.includes(base)) return base;
  return canonical;
}

/**
 * Map a Crowdin language id/locale to the locale the website stores in its
 * cookie. Regional variants of languages that have a UI catalogue collapse to
 * that catalogue; all other languages keep their normalized locale so that
 * two Crowdin languages can never be counted as one by accident.
 */
export function websiteLocaleFor(crowdinCode, sourceLanguage) {
  const canonical = canonicalizeLocale(crowdinCode);
  if (!canonical) return '';
  const sourceFamily = languageFamilyKey(sourceLanguage);
  if (sourceFamily && languageFamilyKey(canonical) === sourceFamily) {
    return SOURCE_WEBSITE_LOCALE;
  }
  const base = localeBase(canonical);
  if (base === 'en' || base === 'vi') return base;
  return canonical;
}

/** Local path, relative to the translation root, where Crowdin writes a file. */
export function translationPathFor(fileEntry) {
  return String(fileEntry.translationPath ?? fileEntry.source ?? '').replace(/^\/+/, '');
}

/**
 * Directories that may contain a language's downloaded files. The exact
 * Crowdin locale is preferred, followed by the Crowdin id, the two-letter code,
 * and any existing directory from the same language family.
 */
export function translationDirectoriesFor(entry, availableDirectories = []) {
  const candidates = new Set();
  for (const value of [entry.crowdinLocale, entry.crowdinId, entry.twoLettersCode, entry.websiteLocale]) {
    if (value) candidates.add(canonicalizeLocale(value));
  }
  for (const directory of availableDirectories) {
    if (languageFamilyKey(directory) === languageFamilyKey(entry.websiteLocale ?? entry.crowdinId)) {
      candidates.add(canonicalizeLocale(directory));
    }
  }
  const exactLocale = canonicalizeLocale(entry.crowdinLocale);
  const exactId = canonicalizeLocale(entry.crowdinId);
  const rank = (value) => (value === exactLocale ? 0 : value === exactId ? 1 : 2);
  return [...candidates].filter(Boolean).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}
