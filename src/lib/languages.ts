import registry from '../../data/localization/languages.json';
import { evaluateLanguageEligibility, type EligibilityInput } from './language-availability';

/** A language the reader can choose. */
export type LanguageOption = {
  code: string;
  /** Name of the language in the language itself. */
  label: string;
  short: string;
  htmlLang: string;
};

type RegistryLanguage = EligibilityInput & {
  crowdinId: string;
  nativeName?: string;
  shortCode?: string;
  htmlLang?: string;
  phrases?: { total?: number } | null;
};

const { sourceLanguage, targetLanguages }: { sourceLanguage: RegistryLanguage; targetLanguages: RegistryLanguage[] } = registry.project;
const phraseTotal = targetLanguages.find((entry) => typeof entry.phrases?.total === 'number')?.phrases?.total ?? null;

/** Languages translated in this repository (data/localization/<code>) instead of on Crowdin, so its registry does not know them. */
const repositoryLanguages: RegistryLanguage[] = [
  { crowdinId: 'ja', websiteLocale: 'ja', nativeName: '日本語', shortCode: 'JA', htmlLang: 'ja', enabled: true, translationReady: true },
  { crowdinId: 'ru', websiteLocale: 'ru', nativeName: 'Русский', shortCode: 'RU', htmlLang: 'ru', enabled: true, translationReady: true }
];

/** The translations that have usable text, then the source language. */
export const languageOptions: LanguageOption[] = [
  ...[...targetLanguages, ...repositoryLanguages].filter((entry) => evaluateLanguageEligibility(entry, phraseTotal).selectable),
  sourceLanguage
].map((entry) => ({
  code: entry.websiteLocale,
  label: entry.nativeName || entry.crowdinId,
  short: entry.shortCode || entry.websiteLocale.split('-')[0].toUpperCase(),
  htmlLang: entry.htmlLang || entry.websiteLocale
}));

const byCode = new Map(languageOptions.map((option) => [option.code, option]));

export function isAvailableLocale(value: string | null | undefined): value is string {
  return typeof value === 'string' && byCode.has(value);
}

export function defaultLocale(): string {
  return byCode.has('en') ? 'en' : sourceLanguage.websiteLocale;
}

export function htmlLangForLocale(locale: string): string {
  return byCode.get(locale)?.htmlLang ?? locale;
}
