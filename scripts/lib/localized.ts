/**
 * Quotation marks of a Vietnamese or English text: "…" where the text has 「…」, 『…』, “…” or «…»,
 * and '…' for a 『…』 inside another quotation (owner decision, 2026-12-22). The full-width
 * marks carry their own space, so one is added where a word, a comma or a dash touches them:
 * của「Bí Cảnh」là -> của "Bí Cảnh" là.
 */
export function plainQuotes<T>(text: T): T;
export function plainQuotes(text: any) {
  if (typeof text !== 'string') return text;
  text = text.replace(/[“«]/g, '「').replace(/[”»]/g, '」');
  let open = 0;
  let inner = '"';
  // A line of speech in straight marks is a quotation too: "After『Basic Magic』, read this."
  const inSpeech = (at: number) => text.slice(text.lastIndexOf('\n', at) + 1, at).split('"').length % 2 === 0;
  return text.replace(/[「」『』]/g, (mark: string, at: number) => {
    if (mark === '「' || mark === '『') {
      if (mark === '『') inner = open || inSpeech(at) ? "'" : '"';
      else open += 1;
      return (/[\p{L}\p{M}\p{N},.;:!?…)}%」』]/u.test(text[at - 1] ?? '') ? ' ' : '') + (mark === '『' ? inner : '"');
    }
    if (mark === '」') open = Math.max(0, open - 1);
    return (mark === '』' ? inner : '"') + (/^(?:[\p{L}\p{N}{(]|[-–—] )/u.test(text.slice(at + 1, at + 3)) ? ' ' : '');
  });
}

const PLAIN: Record<string, string> = {
  '，': ',', '、': ',', '。': '.', '；': ';', '：': ':', '！': '!', '？': '?',
  '（': '(', '）': ')', '【': '[', '】': ']', '《': '"', '》': '"',
  '＋': '+', '％': '%', '／': '/', '～': '~'
};

/**
 * Full-width marks a translation kept from the Chinese text, as the marks Vietnamese and
 * English use. They carry their own space, so one is added where a word follows or precedes.
 * A double dash, or a hyphen between spaces, becomes a dash: with spaces between words in
 * Vietnamese, without in English; a double ellipsis and three dots become one ellipsis.
 */
function plainMarks(text: unknown, locale: string) {
  if (typeof text !== 'string') return text;
  /** Whether a "…" of this line is still open here. */
  const quoted = (whole: string, at: number) => whole.slice(whole.lastIndexOf('\n', at) + 1, at).split('"').length % 2 === 0;
  /** Whether a word, a bracket or a quotation (not the end of one) starts here. */
  const starts = (whole: string, at: number) => {
    if (whole[at] === '"') return !quoted(whole, at);
    return /[\p{L}\p{N}'({[]/u.test(whole[at] ?? '');
  };
  return text
    .replace(/[，、。；：！？（）【】《》＋％／～]/g, (mark, at, whole) => {
      const before = whole[at - 1] ?? '';
      const after = whole[at + 1] ?? '';
      const plain = PLAIN[mark];
      if ('（【《'.includes(mark)) return (/[\p{L}\p{M}\p{N},.;:!?)%]/u.test(before) ? ' ' : '') + plain;
      const closes = '，、。；：！？）】》'.includes(mark) && !(/\p{N}/u.test(before) && /\p{N}/u.test(after));
      return plain + (closes && starts(whole, at + 1) ? ' ' : '');
    })
    .replace(/(?<!—)[^\S\n]*——[^\S\n]*(?!—)/g, (dash, at, whole) => {
      const before = whole[at - 1] ?? '\n';
      if (before === '\n') return '— ';
      return locale === 'vi' && starts(whole, at + dash.length) ? ' — ' : '—';
    })
    // A hyphen between words stands for a dash; after a date or a number it only divides.
    .replace(/(?<=[^\s\d]|[A-Z]-\d) - (?=\S)/g, locale === 'vi' ? ' — ' : '—')
    // A line that is broken off ends with a dash as well: "The Stele Array -".
    .replace(/(?<=\p{L}[^\s\w]?|\d) -(?=\n|$|["”])/gu, locale === 'vi' ? ' —' : '—')
    .replace(/(?<=\S) — (?=\S)/g, locale === 'vi' ? ' — ' : '—')
    .replace(/\.{3,}|…{2,}/g, '…')
    // "4.5 giây" is 4,5 in Vietnamese; other numbers with a dot (versions, stages) stay.
    .replace(/(?<![\d.,])(\d+)\.(\d{1,2})(?=\s?(?:%|℃|giây|phút|lần))/g, locale === 'vi' ? '$1,$2' : '$&');
}

/** A Vietnamese or English text as the site writes it. */
export function plainText<T>(text: T, locale: string): T;
export function plainText(text: unknown, locale: string) {
  return locale === 'vi' || locale === 'en' ? plainMarks(plainQuotes(text), locale) : text;
}

/**
 * A localized string holds `vi` and `en` with their source (`viSource`, `enSource`), and a
 * `translations` map with its own sources that mostly repeats the two. The repeated part is
 * left out of the written records; only a translation that differs from the direct field is
 * kept, with its source. The server has that much less to read when it starts.
 *
 * Vietnamese and English texts get their punctuation here, whatever layer they come from.
 */
export function slimLocalized(value: any): unknown {
  if (Array.isArray(value)) return value.map(slimLocalized);
  if (!value || typeof value !== 'object') return value;
  const out: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if ('zh' in value && (key === 'translations' || key === 'translationSources')) {
      const kept = Object.entries(child ?? {}).filter(([language]) => (value.translations?.[language] ?? null) !== (value[language] ?? null));
      if (kept.length) out[key] = Object.fromEntries(kept.map(([language, text]) => [language, plainText(text, language)]));
      continue;
    }
    out[key] = 'zh' in value && typeof child === 'string' ? plainText(child, key) : slimLocalized(child);
  }
  return out;
}
