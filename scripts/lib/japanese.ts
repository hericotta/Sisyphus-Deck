/**
 * Japanese texts of the site.
 *
 * The game has none, so they are written in this repository (data/localization/ja) from the
 * Chinese texts, and looked up by those: `texts.json` for every text of the records, and
 * `story-scripts.json` for the lines of the story, in their order, because the same short line
 * ("嗯。") is said differently by different people. addJapanese() puts them into the records as `ja`,
 * next to `zh`, `vi` and `en`. A text without a translation stays without one: pages then show the
 * Chinese, and tests/japanese.test.mjs names it.
 *
 * The files hold plain text. How a rare word is read is in readings.json, which the pages show
 * above the word (src/lib/ruby.ts).
 */
import fs from 'node:fs';
import path from 'node:path';
import type { StoryEntry, Text } from './types.ts';

const DIR = path.join('data', 'localization', 'ja');
const read = (root: string, name: string) => JSON.parse(fs.readFileSync(path.join(root, DIR, name), 'utf8'));

/** Chinese texts without a Chinese character ("AXE", "？？？", "Lv.3") are the same in Japanese. */
export const needsJapanese = (zh: unknown): zh is string => typeof zh === 'string' && /\p{Script=Han}/u.test(zh);

/** Gives every localized text of `records` its `ja`; story lines get the one of their script. */
export function addJapanese(records: { story: StoryEntry[] } & Record<string, unknown>, root: string) {
  const { texts }: { texts: Record<string, string> } = read(root, 'texts.json');
  const { scripts }: { scripts: Record<string, [string, string][]> } = read(root, 'story-scripts.json');
  const seen = new Set<unknown>();

  const visit = (value: any, lookup: (zh: string) => string | undefined) => {
    if (!value || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if (typeof value.zh === 'string') {
      const ja = lookup(value.zh);
      if (ja) value.ja = ja;
    }
    for (const child of Object.values(value)) visit(child, lookup);
  };
  const general = (zh: string) => (needsJapanese(zh) ? texts[zh] : undefined);

  for (const entry of records.story) {
    const script = scripts[entry.slug];
    if (!script) continue;
    let next = 0;
    for (const line of entry.lines) {
      const zh = line.textValue?.zh ?? line.text;
      if (!needsJapanese(zh)) continue;
      const [source, ja] = script[next++] ?? [];
      if (source !== zh) throw new Error(`data/localization/ja/story-scripts.json: ${entry.slug} has "${source}" where the script says "${zh}"`);
      line.textValue = { ...(line.textValue ?? { zh }), ja };
      seen.add(line.textValue);
    }
  }
  visit(records, general);
}
