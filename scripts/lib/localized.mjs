/**
 * Quotation marks of a Vietnamese text: "…" where the game writes 「…」, and '…' for a 『…』
 * inside one (owner decision, 2026-12-22). The full-width marks carry their own space, so one
 * is added where a word or a comma touches them: của「Bí Cảnh」là -> của "Bí Cảnh" là.
 */
export function plainQuotes(text) {
  if (typeof text !== 'string') return text;
  let open = 0;
  let inner = '"';
  return text.replace(/[「」『』]/g, (mark, at) => {
    const before = text[at - 1] ?? '';
    const after = text[at + 1] ?? '';
    if (mark === '「' || mark === '『') {
      if (mark === '『') inner = open ? "'" : '"';
      else open += 1;
      return (/[\p{L}\p{M}\p{N},.;:!?…)}%」』]/u.test(before) ? ' ' : '') + (mark === '『' ? inner : '"');
    }
    if (mark === '」') open = Math.max(0, open - 1);
    return (mark === '』' ? inner : '"') + (/[\p{L}\p{N}{(]/u.test(after) ? ' ' : '');
  });
}

/**
 * A localized string holds `vi` and `en` with their source (`viSource`, `enSource`), and a
 * `translations` map with its own sources that mostly repeats the two. The repeated part is
 * left out of the written records; only a translation that differs from the direct field is
 * kept, with its source. The server has that much less to read when it starts.
 *
 * Vietnamese texts get their quotation marks here, whatever layer they come from.
 */
export function slimLocalized(value) {
  if (Array.isArray(value)) return value.map(slimLocalized);
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const [key, child] of Object.entries(value)) {
    if ('zh' in value && (key === 'translations' || key === 'translationSources')) {
      const kept = Object.entries(child ?? {}).filter(([language]) => (value.translations?.[language] ?? null) !== (value[language] ?? null));
      if (kept.length) out[key] = Object.fromEntries(kept.map(([language, text]) => [language, language === 'vi' ? plainQuotes(text) : text]));
      continue;
    }
    out[key] = 'zh' in value && key === 'vi' ? plainQuotes(child) : slimLocalized(child);
  }
  return out;
}
