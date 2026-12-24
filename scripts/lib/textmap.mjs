/** Turns a text-map key into a record with its Chinese, Vietnamese and English text. */
import { pinyin } from 'pinyin-pro';

export const VI_CORRECTIONS = [
  // CV names: the VI export kept Han characters (some a wrong variant of the
  // source). The map keeps the Hán-Việt reading; the character page shows the
  // original Chinese name for Vietnamese (owner decision 2026-12-20).
  { from: '万景墨', to: 'Vạn Cảnh Đình', reason: 'CV.3005: Hán-Việt reading of source 万景霆.' },
  { from: '闫么么', to: 'Diêm Yêu Yêu', reason: 'CV.5004: Hán-Việt reading of source 阎么么.' },
  { from: '魔暗', to: 'Lộc Âm', reason: 'CV.5005: Hán-Việt reading of source 鹿喑.' }
];

export const viCorrectionCounts = new Map();

function applyNameCorrections(value, counts) {
  if (value === null || value === undefined) return value;
  let text = String(value);
  for (const correction of VI_CORRECTIONS) {
    if (!text.includes(correction.from)) continue;
    const occurrences = text.split(correction.from).length - 1;
    text = text.split(correction.from).join(correction.to);
    if (counts) {
      const label = `${correction.from} → ${correction.to}`;
      counts.set(label, (counts.get(label) ?? 0) + occurrences);
    }
  }
  return text;
}

export function correctVi(value) {
  return applyNameCorrections(value, viCorrectionCounts);
}

/** Same correction for lookup indexes: applied silently, never double-counted. */
function correctViSilent(value) {
  return applyNameCorrections(value, null);
}

export function correctViTextIndex(index) {
  for (const [source, target] of index.byText) index.byText.set(source, correctViSilent(target));
  return index;
}

export function collapse(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

export const viSourceByKey = new Map();

export const enSourceByKey = new Map();

export const localeSources = new Map();

export function genericTranslations(sourceText, zhMap, key) {
  const translations = {};
  const translationSources = {};
  for (const [locale, entry] of localeSources) {
    if (locale === 'zh') continue;
    const direct = key ? entry.byKey.get(key) : null;
    // Crowdin exports the source text for untranslated entries. An echo of the
    // Chinese source is not a translation and must fall back with a badge
    // instead of being labelled as the target language.
    const zhText = key ? zhMap.get(key) : sourceText;
    const directIsRealTranslation =
      typeof direct === 'string' &&
      direct.trim() !== '' &&
      collapse(direct) !== collapse(zhText ?? '');
    if (directIsRealTranslation) {
      // The canonical-name corrections apply to every VI projection, not only
      // to the direct vi map.
      translations[locale] = locale === 'vi' ? correctVi(direct) : direct;
      translationSources[locale] = 'crowdin';
      continue;
    }
    const reused = zhText ? entry.byText.get(collapse(zhText)) : null;
    if (reused) {
      translations[locale] = locale === 'vi' ? correctVi(reused) : reused;
      translationSources[locale] = 'reuse-crowdin';
    }
  }
  return { translations, translationSources };
}

/**
 * Latin display name for a voice actor: Chinese names become toneless pinyin
 * with capitalized syllables ("真理" -> "Zhen Li"), Latin names are returned
 * unchanged. Derived from the original Chinese, never from a Han-Vietnamese
 * rendering. Returns null when the source is empty or already Latin (the UI
 * then keeps the original Latin name).
 */
export function cvPinyin(rawKey, zhMap) {
  const zh = rawKey ? zhMap.get(rawKey) : null;
  if (!zh || UNFILLED.test(zh) || !/[\u4e00-\u9fff]/.test(zh)) return null;
  const syllables = pinyin(zh, { toneType: 'none', type: 'array' });
  return syllables
    .map((syllable) => (/^[a-z]/.test(syllable) ? syllable.charAt(0).toUpperCase() + syllable.slice(1) : syllable))
    .join(' ');
}

/** What the designers wrote where a text is still missing: there is no text to show. */
const UNFILLED = /^(?:（待策划填写）|待补)$/;
/** Their note behind a finished text: "深渊浅层的第一道关口。（占位）", "(Tạm thời)", "(Placeholder)". */
const DESIGN_NOTE = /（(?:占位|待策划)[^）]*）/;

/** A text of the game without the designers' notes. */
function withoutDesignNotes(text) {
  if (UNFILLED.test(text.zh ?? '')) return { ...text, zh: null, vi: null, en: null, viSource: null, enSource: null, translations: {}, translationSources: {} };
  if (!DESIGN_NOTE.test(text.zh ?? '')) return text;
  const cut = (part) => (typeof part === 'string' ? part.replace(/\s*\([^()]*\)/, '') : part);
  return {
    ...text,
    zh: text.zh.replace(DESIGN_NOTE, ''),
    vi: cut(text.vi),
    en: cut(text.en),
    translations: Object.fromEntries(Object.entries(text.translations).map(([language, part]) => [language, cut(part)]))
  };
}

export function localized(key, zhMap, viMap, enMap = new Map()) {
  const clean = typeof key === 'string' && key.length ? key : null;
  if (!clean) {
    return {
      zh: null,
      vi: null,
      en: null,
      key: null,
      viSource: null,
      enSource: null,
      translations: {},
      translationSources: {}
    };
  }
  const zh = zhMap.get(clean) ?? null;
  // A text without Chinese ("Nice to meet you~") is the same in every language.
  const shared = zh && !/\p{Script=Han}/u.test(zh) ? zh : null;
  const vi = viMap.get(clean) ?? shared;
  const en = enMap.get(clean) ?? shared;
  const { translations, translationSources } = genericTranslations(null, zhMap, clean);
  return withoutDesignNotes({
    key: clean,
    zh,
    vi,
    en,
    viSource: vi ? viSourceByKey.get(clean) ?? null : null,
    enSource: en ? enSourceByKey.get(clean) ?? null : null,
    translations,
    translationSources
  });
}

/** The same text with {0} filled in, in every language. */
/** A text with the value put in for {0}, or for the slot of that number. */
export function fillLocalized(text, value, slot = 0) {
  if (!text) return null;
  const fill = (part) => (typeof part === 'string' ? part.replaceAll(`{${slot}}`, String(value)) : part);
  return {
    ...text,
    zh: fill(text.zh),
    vi: fill(text.vi),
    en: fill(text.en),
    translations: Object.fromEntries(Object.entries(text.translations || {}).map(([language, part]) => [language, fill(part)]))
  };
}

/** Text written for the site, for things the game leaves without a name. */
export function literal(zh, vi, en) {
  return { key: null, zh, vi, en, translations: {} };
}

export function entityPath(type, id) {
  return `/${type}/${encodeURIComponent(String(id))}`;
}

export function safeText(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

export function collectCrowdinByText(vi, zhMap) {
  const values = new Map();
  for (const [key, target] of vi) {
    const source = collapse(zhMap.get(key));
    if (!source || !target) continue;
    if (!values.has(source)) values.set(source, new Set());
    values.get(source).add(target);
  }
  const byText = new Map();
  let ambiguous = 0;
  for (const [source, targets] of values) {
    if (targets.size === 1) byText.set(source, [...targets][0]);
    else ambiguous += 1;
  }
  return { byText, ambiguous };
}

export function pickTextTranslation(text, ...maps) {
  const key = collapse(text);
  if (!key) return null;
  for (const map of maps) {
    const value = map.get(key);
    if (value) return value;
  }
  return null;
}
