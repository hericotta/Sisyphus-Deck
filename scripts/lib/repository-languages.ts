/**
 * Japanese and Russian texts of the site.
 *
 * The game has none, so they are written in this repository (data/localization/<language>) from the
 * Chinese texts, and looked up by those: `texts.json` for every text of the records, and
 * `story-scripts.json` for the lines of the story, in their order, because the same short line
 * ("嗯。") is said differently by different people. addRepositoryLanguages() puts them into the
 * records as `ja` and `ru`, next to `zh`, `vi` and `en`. A text without a translation stays without
 * one: pages then show the Chinese, and tests/japanese.test.mjs and tests/russian.test.mjs name it.
 *
 * The files hold plain text. How a rare Japanese word is read is in ja/readings.json, which the
 * pages show above the word (src/lib/ruby.ts).
 */
import fs from 'node:fs';
import path from 'node:path';
import type { StoryEntry, Text } from './types.ts';

export const REPOSITORY_LANGUAGES = ['ja', 'ru'] as const;
type Language = (typeof REPOSITORY_LANGUAGES)[number];

const fileOf = (language: Language, name: string) => path.join('data', 'localization', language, name);
const read = (root: string, language: Language, name: string) => JSON.parse(fs.readFileSync(path.join(root, fileOf(language, name)), 'utf8'));

/** Chinese texts without a Chinese character ("AXE", "？？？", "Lv.3") are the same in every language. */
export const needsTranslation = (zh: unknown): zh is string => typeof zh === 'string' && /\p{Script=Han}/u.test(zh);

/** The same text with Russian marks, for the ones that are nothing but marks and Latin words: "？！" → "?!". */
export const withRussianMarks = (zh: string) =>
  zh
    .replace(/[！-～]/g, (mark) => String.fromCharCode(mark.charCodeAt(0) - 0xfee0))
    .replace(/、(?=[^、])/g, ', ')
    .replaceAll('、', ',')
    .replaceAll('。', '.')
    .replace(/…{2,}/g, '…')
    .replace(/“([^”]*)”/g, '«$1»')
    .replace(/(\d)cm\b/g, '$1 см');

/** Gives every localized text of `records` its `ja` and `ru`; story lines get the ones of their script. */
export function addRepositoryLanguages(records: { story: StoryEntry[] } & Record<string, unknown>, root: string) {
  const sources = REPOSITORY_LANGUAGES.map((language) => ({
    language,
    texts: read(root, language, 'texts.json').texts as Record<string, string>,
    scripts: read(root, language, 'story-scripts.json').scripts as Record<string, [string, string][]>
  }));
  const seen = new Set<unknown>();

  const visit = (value: any) => {
    if (!value || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if (needsTranslation(value.zh)) {
      // A record that brings its own (the cards of data/localization/deck-card-rules.json) keeps it.
      for (const { language, texts } of sources) if (texts[value.zh]) value[language] ??= texts[value.zh];
    } else if (typeof value.zh === 'string' && ('vi' in value || 'en' in value)) {
      const written = withRussianMarks(value.zh);
      if (written !== value.zh) value.ru = written;
    }
    for (const child of Object.values(value)) visit(child);
  };

  for (const entry of records.story) {
    let next = 0;
    for (const line of entry.lines) {
      const zh = line.textValue?.zh ?? line.text;
      if (!needsTranslation(zh)) continue;
      const said: Partial<Text> = {};
      for (const { language, scripts } of sources) {
        const script = scripts[entry.slug];
        if (!script) continue;
        const [source, text] = script[next] ?? [];
        if (source !== zh) throw new Error(`${fileOf(language, 'story-scripts.json')}: ${entry.slug} has "${source}" where the script says "${zh}"`);
        said[language] = text;
      }
      next += 1;
      if (!Object.keys(said).length) continue;
      line.textValue = { ...(line.textValue ?? { zh }), ...said };
      seen.add(line.textValue);
    }
  }
  visit(records);
}
