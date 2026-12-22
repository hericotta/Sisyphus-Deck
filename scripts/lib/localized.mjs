/**
 * A localized string holds `vi` and `en` with their source (`viSource`, `enSource`), and a
 * `translations` map with its own sources that mostly repeats the two. The repeated part is
 * left out of the written records; only a translation that differs from the direct field is
 * kept, with its source. The server has that much less to read when it starts.
 */
export function slimLocalized(value) {
  if (Array.isArray(value)) return value.map(slimLocalized);
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const [key, child] of Object.entries(value)) {
    if ('zh' in value && (key === 'translations' || key === 'translationSources')) {
      const kept = Object.entries(child ?? {}).filter(([language]) => (value.translations?.[language] ?? null) !== (value[language] ?? null));
      if (kept.length) out[key] = Object.fromEntries(kept);
      continue;
    }
    out[key] = slimLocalized(child);
  }
  return out;
}
