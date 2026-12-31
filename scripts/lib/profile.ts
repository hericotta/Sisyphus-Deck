/**
 * Character profile cards.
 *
 * The game keeps them as one text per hero (Heroinfo.*), one "【label】value"
 * line per fact. Here they become rows, so pages can lay them out. The overlay of the
 * later build (data/archive-overlay/character-profile.json, which records the source)
 * adds the rows this card leaves empty and replaces the facts that changed.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Text } from './types.ts';

const LOCALES = ['zh', 'vi', 'en'] as const;
const LINE = /^(?:【([^】]+)】|([^：:【】]{1,6})[：:])\s*(.+)$/;

/** zh label → row key, in the order a card lists them. The name row is left out: it is the page title. */
const ROW_KEYS = new Map([
  ['代号', 'codename'],
  ['型号', 'model'],
  ['出生地', 'birthplace'],
  ['出身地', 'birthplace'],
  ['产地', 'birthplace'],
  ['所属', 'affiliation'],
  ['势力', 'affiliation'],
  ['制造商', 'manufacturer'],
  ['身份', 'role'],
  ['社会身份', 'role'],
  ['种族', 'race'],
  ['出厂时间', 'manufactured'],
  ['年龄', 'age'],
  ['身高', 'height'],
  ['高度', 'height'],
  ['生日', 'birthday'],
  ['出厂日', 'birthday'],
  ['血型', 'bloodType'],
  ['体质', 'constitution'],
  ['重要的人', 'important'],
  ['重视的事', 'values'],
  ['想做的事', 'wish'],
  ['特长', 'specialty'],
  ['爱好', 'hobby'],
  ['爱物', 'likes'],
  ['喜好', 'likes'],
  ['喜欢', 'likes'],
  ['厌恶', 'dislikes'],
  ['讨厌', 'dislikes'],
  ['能力评级', 'rating'],
  ['能力测评', 'rating'],
  ['失序者能力测评', 'rating']
]);
/** One fact of a card; `archive` marks one the later build added or changed. */
export interface ProfileRow { key: string; label: Text; value: Text; archive?: boolean }
type Facts = Record<string, Text>;

const ORDER = [...new Set(ROW_KEYS.values())];
const NAME_LABEL = '姓名';

const parseLines = (text: unknown) =>
  String(text ?? '')
    .split('\n')
    .map((line) => LINE.exec(line.trim()))
    .filter(Boolean)
    .map((match) => ({ label: match[1] ?? match[2], value: match[3].trim() }));

/** The game's own card as rows; [] when there is none (or only the "to be filled in" placeholder). */
export function gameProfileRows(baseinfo: Text | null): ProfileRow[] {
  const [zh, vi, en] = LOCALES.map((locale) => parseLines(baseinfo?.[locale]));
  return zh
    .map((row, index) => {
      if (row.label === NAME_LABEL) return null;
      const key = ROW_KEYS.get(row.label);
      if (!key) throw new Error(`profile: unknown label "${row.label}"`);
      // A translation lines up only when it has the same number of facts.
      const cell = (rows: typeof zh, field: 'label' | 'value') => (rows.length === zh.length ? rows[index][field] : null);
      return {
        key,
        label: { zh: row.label, vi: cell(vi, 'label'), en: cell(en, 'label') },
        value: { zh: row.value, vi: cell(vi, 'value'), en: cell(en, 'value') }
      };
    })
    .filter(Boolean);
}

/** "5月19日" → "5.19"; null when the card gives no exact day. */
function birthdayOf(rows: ProfileRow[]) {
  const match = /^(\d{1,2})月(\d{1,2})日$/.exec(rows.find((row) => row.key === 'birthday')?.value.zh ?? '');
  return match ? `${Number(match[1])}.${Number(match[2])}` : null;
}

export function loadProfiles(root: string) {
  const overlay: { labels: Facts; heroes: Record<string, { replacesGame?: boolean; rows?: Facts; laterRows?: Facts }> } = JSON.parse(fs.readFileSync(path.join(root, 'data', 'archive-overlay', 'character-profile.json'), 'utf8'));
  /**
   * Rows and birthday of one hero. Hero.Birthday is only
   * the last resort because that column holds run-on filler dates (2.5, 2.6,
   * 2.7 …) that disagree with the cards.
   */
  return function profileOf(heroId: number, baseinfo: Text | null, tableBirthday: string | null | undefined) {
    const entry = overlay.heroes[String(heroId)];
    const rows = entry?.replacesGame ? [] : gameProfileRows(baseinfo);
    const known = new Map(rows.map((row) => [row.key, row]));
    for (const [key, value] of Object.entries({ ...entry?.rows, ...entry?.laterRows })) {
      const row = known.get(key);
      if (!row) rows.push({ key, label: overlay.labels[key], value, archive: true });
      else if (entry!.laterRows?.[key]) Object.assign(row, { value, archive: true });
    }
    rows.sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));
    const hasBirthdayRow = rows.some((row) => row.key === 'birthday');
    return { rows, birthday: hasBirthdayRow ? birthdayOf(rows) : tableBirthday || null };
  };
}
