/**
 * The numbers of a skill at each of its levels.
 *
 * The game writes a skill once, with the numbers of level 1, and keeps two multipliers a level.
 * `scaling.values` (scripts/lib/skill-values.ts) says which numbers of the text a multiplier is for;
 * the others, such as a range or a duration, are the same at every level.
 */
import type { Locale } from './i18n';

/** Percent, seconds, or a plain count (points of Energy). */
type Unit = '%' | 's' | '';

export interface SkillValue {
  /** As level 1 has it: 31.5. */
  value: number;
  unit: Unit;
  /** For each time the number stands in the text: main (1) or second (2) multiplier, or none (0). */
  rates: (0 | 1 | 2)[];
  /** The part of the number that does not grow. */
  fixed?: number;
}

export interface SkillLevel {
  level: number;
  skillRateMil: number | null;
  skillRate2Mil: number | null;
}

export type SkillTextPart = { text: string; scaled: boolean };

const NUMBER = /\d+(?:[.,]\d+)?/g;
const SECONDS = /^\s?(?:giây|s(?![a-z])|秒|сек)/;
/** Decimals a calculated number is rounded to. */
const DECIMALS: Record<Unit, number> = { '%': 1, s: 2, '': 0 };

/** As the texts write a decimal: "31,5" in Vietnamese and Russian, "31.5" elsewhere. */
const written = (value: number, locale: Locale) => (locale === 'vi' || locale === 'ru' ? String(value).replace('.', ',') : String(value));

const unitOf = (after: string): Unit => (/^\s?%/.test(after) ? '%' : SECONDS.test(after) ? 's' : '');

/** Rounded half up; the products of the decimal numbers here can end just below the half. */
function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor + 1e-6) / factor;
}

/** What a number of level 1 is at the level of these multipliers; null where it has none. */
export function valueAt({ value, unit, fixed = 0 }: SkillValue, rate: 0 | 1 | 2, level: SkillLevel | null | undefined): number | null {
  const mil = rate === 1 ? level?.skillRateMil : rate === 2 ? level?.skillRate2Mil : null;
  return mil === null || mil === undefined ? null : round(((value - fixed) * mil) / 1000 + fixed, DECIMALS[unit]);
}

/** The places in a text where its numbers with a multiplier stand, in reading order. */
export function findValues(text: string, values: SkillValue[]): { at: number; length: number; value: SkillValue; rate: 0 | 1 | 2 }[] {
  const seen = new Map<SkillValue, number>();
  return [...text.matchAll(NUMBER)].flatMap((found) => {
    const number = Number(found[0].replace(',', '.'));
    const unit = unitOf(text.slice(found.index + found[0].length));
    const value = values.find((entry) => entry.value === number && entry.unit === unit);
    if (!value) return [];
    const nth = seen.get(value) ?? 0;
    seen.set(value, nth + 1);
    return [{ at: found.index, length: found[0].length, value, rate: value.rates[nth] ?? 0 }];
  });
}

/** The text at a level, cut where a number grows with it. Level 1 is the text as the game has it. */
export function skillText(text: string, values: SkillValue[] | null | undefined, level: SkillLevel | null | undefined, locale: Locale): SkillTextPart[] {
  const parts: SkillTextPart[] = [];
  let end = 0;
  for (const { at, length, value, rate } of findValues(text, values ?? [])) {
    const number = valueAt(value, rate, level);
    if (number === null) continue;
    if (at > end) parts.push({ text: text.slice(end, at), scaled: false });
    // The sign of the percent goes with its number.
    const sign = value.unit === '%' ? (/^\s?%/.exec(text.slice(at + length))?.[0] ?? '') : '';
    parts.push({ text: (level?.level === 1 ? text.slice(at, at + length) : written(number, locale)) + sign, scaled: true });
    end = at + length + sign.length;
  }
  if (end < text.length) parts.push({ text: text.slice(end), scaled: false });
  return parts;
}
