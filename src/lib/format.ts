import { t, type Locale } from './i18n';

export type Localized = {
  key?: string | null;
  zh?: string | null;
  vi?: string | null;
  en?: string | null;
  ja?: string | null;
  ru?: string | null;
  viSource?: string | null;
  enSource?: string | null;
  translations?: Record<string, string>;
  translationSources?: Record<string, string>;
};

export type DisplayValue = {
  text: string | null;
  fallback: boolean;
  missing: boolean;
  locale: Locale;
  resolvedLocale: Locale | null;
};

export function display(value: Localized | null | undefined, locale: Locale): DisplayValue {
  if (!value) return { text: null, fallback: false, missing: true, locale, resolvedLocale: null };
  const generic = value.translations?.[locale];
  if (generic && generic.trim()) {
    return { text: generic, fallback: false, missing: false, locale, resolvedLocale: locale };
  }
  if (locale === 'vi' || locale === 'zh' || locale === 'en' || locale === 'ja' || locale === 'ru') {
    const direct = value[locale];
    if (direct && direct.trim()) {
      return { text: direct, fallback: false, missing: false, locale, resolvedLocale: locale };
    }
  }
  const zh = value.zh && value.zh.trim() ? value.zh : null;
  if (zh) return { text: zh, fallback: locale !== 'zh', missing: false, locale, resolvedLocale: 'zh' };
  const vi = value.vi && value.vi.trim() ? value.vi : null;
  if (vi) return { text: vi, fallback: locale !== 'vi', missing: false, locale, resolvedLocale: 'vi' };
  const en = value.en && value.en.trim() ? value.en : null;
  if (en) return { text: en, fallback: locale !== 'en', missing: false, locale, resolvedLocale: 'en' };
  return { text: null, fallback: false, missing: true, locale, resolvedLocale: null };
}

export function displayName(entity: { name?: Localized | null } | null | undefined, locale: Locale): DisplayValue {
  return display(entity?.name, locale);
}

export function localeTag(locale: Locale): string {
  if (locale === 'vi') return 'vi-VN';
  if (locale === 'zh') return 'zh-CN';
  if (locale === 'en') return 'en-US';
  if (locale === 'ja') return 'ja-JP';
  if (locale === 'ru') return 'ru-RU';
  // Any other registry locale (de, fr, pt-BR, …) is a valid BCP 47 tag on its own.
  try {
    return Intl.getCanonicalLocales(locale)[0] ?? 'en-US';
  } catch {
    return 'en-US';
  }
}

/** The mark between thousands and the decimal mark. */
const NUMBER_MARKS: Record<string, [string, string]> = { vi: ['.', ','], en: [',', '.'], ja: [',', '.'], ru: ['\u00a0', ','], zh: [',', '.'] };

/** The digits of a plain decimal number, rounded half up at `max` decimals and grouped as `Intl` does it. */
function writeNumber(value: number, [group, point]: [string, string], min: number, max: number): string | null {
  let [whole, part = ''] = String(Math.abs(value)).split('.');
  if (part.length > max) {
    const scaled = Number(whole + part.slice(0, max)) + (part[max] >= '5' ? 1 : 0);
    if (!Number.isSafeInteger(scaled)) return null;
    const digits = String(scaled).padStart(max + 1, '0');
    whole = digits.slice(0, digits.length - max);
    part = digits.slice(digits.length - max);
  }
  part = part.replace(/0+$/, '').padEnd(min, '0');
  const sign = value < 0 || Object.is(value, -0) ? '-' : '';
  return `${sign}${whole.replace(/\B(?=(?:\d{3})+$)/g, group)}${part && point + part}`;
}

const numberFormats = new Map<string, { format(value: number): string }>();

/**
 * Number format of a language. The first `Intl.NumberFormat` of a page makes the browser load the
 * data of all its number formats, on a slow phone 35 ms in which the page does not answer. The
 * languages of the site need two marks each, so they are written here; `Intl` does the rest.
 */
export function numberFormat(locale: Locale, minDigits = 0, maxDigits = 3): { format(value: number): string } {
  const key = `${locale}/${minDigits}/${maxDigits}`;
  let format = numberFormats.get(key);
  if (!format) {
    const marks = NUMBER_MARKS[locale];
    let intl: Intl.NumberFormat | undefined;
    const byIntl = (value: number) =>
      (intl ??= new Intl.NumberFormat(localeTag(locale), { minimumFractionDigits: minDigits, maximumFractionDigits: maxDigits })).format(value);
    format = {
      // Numbers that JavaScript itself writes with an exponent, and what is no number, are for Intl.
      format: (value) =>
        (marks && Number.isFinite(value) && (value === 0 || (Math.abs(value) >= 1e-6 && Math.abs(value) < 1e15)) ? writeNumber(value, marks, minDigits, maxDigits) : null) ??
        byIntl(value)
    };
    numberFormats.set(key, format);
  }
  return format;
}

export function formatNumber(
  value: number | string | null | undefined,
  locale: Locale = 'en'
): string {
  if (value === null || value === undefined || value === '') return '—';
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return String(value);
  return numberFormat(locale).format(numeric);
}

/** A level next to a name: "Lv.80", in Russian "Ур. 80". A few places write "Lv 80". */
export function levelText(level: number | string, locale: Locale, mark = 'Lv.'): string {
  return `${locale === 'ru' ? 'Ур. ' : mark}${level}`;
}

/** How many of an item: "×5", or "×17–59" where the amount varies. */
export function formatAmount({ num, max }: { num: number; max?: number | null }, locale: Locale): string {
  return `×${formatNumber(num, locale)}${max && max > num ? `–${formatNumber(max, locale)}` : ''}`;
}

/** The chance of a reward that does not always drop: 0.438 → "43.8%". */
export function formatChance(chance: number, locale: Locale): string {
  return `${formatNumber(Math.round(chance * 1000) / 10, locale)}%`;
}

export type ValueUnit = 'flat' | 'percent' | 'permille' | 'ratio';

/** Trim trailing zeros while keeping exact permille/ratio results (25‰ → 2.5, 100‰ → 10). */
/** Up to two decimals, as the language writes them: "4.4" or "4,4". */
function shortDecimal(value: number, locale: Locale): string {
  return numberFormat(locale, 0, 2).format(Math.round(value * 100) / 100);
}

/**
 * Format a value whose unit semantics are known. Conversion happens exactly
 * once here: permille (‰) divides by 10 to become percent, ratio multiplies
 * by 100. Flat/count values are never converted.
 */
export function formatTypedValue(
  value: number | string | null | undefined,
  unit: ValueUnit,
  locale: Locale = 'en'
): string {
  if (value === null || value === undefined || value === '') return '—';
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return String(value);
  if (unit === 'permille') return `${shortDecimal(numeric / 10, locale)}%`;
  if (unit === 'ratio') return `${shortDecimal(numeric * 100, locale)}%`;
  if (unit === 'percent') return `${shortDecimal(numeric, locale)}%`;
  return formatNumber(numeric, locale);
}

/**
 * Format a month/day birthday (raw "M.D" string preferred; numeric input is
 * split on '.' and is ambiguous for values like 2.10, so callers should pass
 * the raw string when available). No year is invented and no timezone shift
 * can move the day.
 */
export function formatBirthday(raw: string | number | null | undefined, locale: Locale): string {
  if (raw === null || raw === undefined || raw === '') return '—';
  const parts = String(raw).split('.');
  if (parts.length !== 2) return '—';
  const month = Number(parts[0]);
  const day = Number(parts[1]);
  if (!Number.isInteger(month) || !Number.isInteger(day) || month < 1 || month > 12 || day < 1 || day > 31) {
    return '—';
  }
  // Natural locale order with the locale's own month name: "February 5" (en),
  // "5 tháng 2" (vi). No year is invented; UTC pins the calendar day.
  const date = new Date(Date.UTC(2000, month - 1, day));
  return new Intl.DateTimeFormat(localeTag(locale), {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC'
  }).format(date);
}

/** A calendar day ("2026-12-23") written out in the language of the page, the same day everywhere. */
export function formatDay(day: string, locale: Locale): string {
  return new Intl.DateTimeFormat(localeTag(locale), { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
}

/**
 * Format an ISO timestamp (e.g. meta.generatedAt) for display in the active
 * locale. Returns null for missing/invalid values so callers can hide the
 * row instead of rendering a broken date. Unlike birthdays, timestamps are
 * instants, so the viewer's timezone conversion is applied intentionally.
 */
export function formatTimestamp(value: string | number | Date | null | undefined, locale: Locale): string | null {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const written = new Intl.DateTimeFormat(localeTag(locale), { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  // Next to a month name the year needs no "г." in Russian; the line stays short.
  return locale === 'ru' ? written.replace(/\s+г\./, '') : written;
}

/**
 * Inline style that points --rarity at the rarity colour token (1–6), and --rarity-text at
 * the darker shade the light theme has for text in some of them.
 */
export function rarityStyle(value: number | string | null | undefined): string | undefined {
  const level = Math.round(Number(value));
  if (!Number.isFinite(level) || level < 1) return undefined;
  const token = `--color-rarity-${Math.min(level, 6)}`;
  return `--rarity: var(${token}); --rarity-text: var(${token}-text, var(${token}))`;
}

/**
 * Rarity as text: one compact "n★" label (5★; Japanese puts the star first), never a row of star glyphs.
 * Cards show rarity as a coloured strip instead (RarityStrip). The numeric value
 * in data is unchanged; filters and sorting use the raw value.
 */
export function rarityLabel(value: number | string | null | undefined, locale: Locale): string {
  if (value === null || value === undefined || value === '') return '—';
  const count = Number(value);
  if (!Number.isFinite(count)) return String(value);
  return stars(String(Math.round(count)), locale);
}

const stars = (level: string, locale: Locale) => (locale === 'ja' ? `★${level}` : `${level}★`);

/** Several levels: a run reads "1–5★", otherwise "3★ · 5★". */
export function rarityLevelsLabel(levels: Array<number | string | null | undefined>, locale: Locale): string {
  const unique = [...new Set(levels.filter((v) => v !== null && v !== undefined && v !== '').map(Number))]
    .filter((v) => Number.isFinite(v))
    .map((v) => Math.round(v))
    .sort((a, b) => a - b);
  if (unique.length > 2 && unique[unique.length - 1] - unique[0] === unique.length - 1) {
    return stars(`${unique[0]}–${unique[unique.length - 1]}`, locale);
  }
  return unique.map((level) => rarityLabel(level, locale)).join(' · ');
}
const storyKindKeys = {
  avg: 'story.kind.avg',
  chapter: 'story.kind.chapter',
  'crew-topic': 'story.kind.crew-topic',
  hobby: 'story.kind.hobby',
  letter: 'story.kind.letter',
  moment: 'story.kind.moment',
  touch: 'story.kind.touch',
  voice: 'story.kind.voice',
  'npc-voice': 'story.kind.npc-voice'
} as const;

export function storyKindLabel(locale: Locale, kind: string): string {
  const key = storyKindKeys[kind as keyof typeof storyKindKeys];
  return key ? t(locale, key) : kind;
}

export function typeTone(type: string): string {
  switch (type) {
    case 'character':
      return 'chip-ember';
    case 'tidemark':
      return 'chip-gold';
    case 'equipment':
      return 'chip-jade';
    case 'item':
      return 'chip';
    case 'enemy':
      return 'chip-ember';
    case 'banner':
      return 'chip-gold';
    case 'recipe':
      return 'chip-jade';
    case 'story':
      return 'chip';
    default:
      return 'chip';
  }
}

export function typeLabel(locale: Locale, type: string): string {
  const labels: Record<string, Record<Locale, string>> = {
    character: { vi: 'Nhân vật', en: 'Character', ja: 'キャラクター', ru: 'Персонаж', zh: '角色' },
    'tidemark': { vi: 'Vết Triều', en: 'Tidemark', ja: '汐痕', ru: 'След прилива', zh: '汐痕' },
    equipment: { vi: 'Trang bị', en: 'Equipment', ja: '装備', ru: 'Снаряжение', zh: '装备' },
    item: { vi: 'Vật phẩm', en: 'Item', ja: 'アイテム', ru: 'Предмет', zh: '物品' },
    enemy: { vi: 'Kẻ địch', en: 'Enemy', ja: '敵', ru: 'Враг', zh: '敌人' },
    stage: { vi: 'Màn chơi', en: 'Stage', ja: 'ステージ', ru: 'Этап', zh: '关卡' },
    recipe: { vi: 'Công thức', en: 'Recipe', ja: 'レシピ', ru: 'Рецепт', zh: '配方' },
    story: { vi: 'Cốt truyện', en: 'Story', ja: 'ストーリー', ru: 'Сюжет', zh: '剧情' },
    page: { vi: 'Trang', en: 'Page', ja: 'ページ', ru: 'Страница', zh: '页面' },
    banner: { vi: 'Kênh', en: 'Banner', ja: 'スカウト', ru: 'Баннер', zh: '频段' },
    card: { vi: 'Thẻ Bài Boong Tàu', en: 'Deck Defense', ja: '甲板防衛戦', ru: 'Оборона палубы', zh: '甲板保卫战' },
    abyss: { vi: 'Bí Cảnh Vực Thẳm', en: 'Abyss', ja: '深淵秘境', ru: 'Бездна', zh: '深渊秘境' },
    achievement: { vi: 'Thành tựu', en: 'Achievement', ja: 'アチーブメント', ru: 'Достижение', zh: '成就' },
    task: { vi: 'Nhiệm vụ', en: 'Mission', ja: '任務', ru: 'Задание', zh: '任务' },
    guide: { vi: 'Hướng dẫn', en: 'Guide', ja: 'ガイド', ru: 'Руководство', zh: '引导' }
  };
  return labels[type]?.[locale] ?? type;
}

/** The first words of a text, for a page title. */
export function opening(text: string, locale: Locale): string {
  const length = locale === 'zh' || locale === 'ja' ? 24 : 48;
  const letters = [...text.replace(/\s+/g, ' ').trim()];
  if (letters.length <= length) return letters.join('');
  const cut = letters.slice(0, length).join('');
  const space = cut.lastIndexOf(' ');
  return `${(space > length / 2 ? cut.slice(0, space) : cut).replace(/[\s\p{P}]+$/u, '')}…`;
}

/** A quoted line, in the quotation marks of the language. */
export function quoted(line: string, locale: Locale): string {
  if (locale === 'ru') return `«${line}»`;
  return locale === 'zh' || locale === 'ja' ? `「${line}」` : `"${line}"`;
}

/** Text of a value that may be a plain string or a localized object. */
export function textOf(value: Localized | string | null | undefined, locale: Locale): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value;
  return display(value, locale).text;
}

/** CSS percentage of `value` along [min, max] for a slider's filled track. */
export function rangeFill(value: number, min: number, max: number): string {
  const span = max - min;
  const ratio = span > 0 ? (Math.min(Math.max(value, min), max) - min) / span : 1;
  return `${Math.round(ratio * 1000) / 10}%`;
}
