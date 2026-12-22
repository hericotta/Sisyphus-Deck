const PLAIN_QUOTES = new Set(['vi', 'en']);

/**
 * Quotation marks of a Vietnamese or English text: "…" where the game writes 「…」 or 『…』,
 * and '…' for a 『…』 inside another quotation (owner decision, 2026-12-22). The full-width
 * marks carry their own space, so one is added where a word, a comma or a dash touches them:
 * của「Bí Cảnh」là -> của "Bí Cảnh" là.
 */
export function plainQuotes(text) {
  if (typeof text !== 'string') return text;
  let open = 0;
  let inner = '"';
  // A line of speech in straight marks is a quotation too: "After『Basic Magic』, read this."
  const inSpeech = (at) => text.slice(text.lastIndexOf('\n', at) + 1, at).split('"').length % 2 === 0;
  return text.replace(/[「」『』]/g, (mark, at) => {
    if (mark === '「' || mark === '『') {
      if (mark === '『') inner = open || inSpeech(at) ? "'" : '"';
      else open += 1;
      return (/[\p{L}\p{M}\p{N},.;:!?…)}%」』]/u.test(text[at - 1] ?? '') ? ' ' : '') + (mark === '『' ? inner : '"');
    }
    if (mark === '」') open = Math.max(0, open - 1);
    return (mark === '』' ? inner : '"') + (/^(?:[\p{L}\p{N}{(]|- )/u.test(text.slice(at + 1, at + 3)) ? ' ' : '');
  });
}

/**
 * A localized string holds `vi` and `en` with their source (`viSource`, `enSource`), and a
 * `translations` map with its own sources that mostly repeats the two. The repeated part is
 * left out of the written records; only a translation that differs from the direct field is
 * kept, with its source. The server has that much less to read when it starts.
 *
 * Vietnamese and English texts get their quotation marks here, whatever layer they come from.
 */
export function slimLocalized(value) {
  if (Array.isArray(value)) return value.map(slimLocalized);
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const [key, child] of Object.entries(value)) {
    if ('zh' in value && (key === 'translations' || key === 'translationSources')) {
      const kept = Object.entries(child ?? {}).filter(([language]) => (value.translations?.[language] ?? null) !== (value[language] ?? null));
      if (kept.length) out[key] = Object.fromEntries(kept.map(([language, text]) => [language, PLAIN_QUOTES.has(language) ? plainQuotes(text) : text]));
      continue;
    }
    out[key] = 'zh' in value && PLAIN_QUOTES.has(key) ? plainQuotes(child) : slimLocalized(child);
  }
  return out;
}
