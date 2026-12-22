/**
 * Localized strings carry metadata about where each language came from (viSource, enSource,
 * translationSources) and a `translations` map that mostly repeats `vi` and `en`. Neither the
 * site nor the checks read them, so they are left out of the written records: only a
 * translation that differs from the direct field is kept. That halves the files the server
 * has to read when it starts.
 */
const SOURCE_FIELDS = new Set(['viSource', 'enSource', 'translationSources']);

export function slimLocalized(value) {
  if (Array.isArray(value)) return value.map(slimLocalized);
  if (!value || typeof value !== 'object') return value;
  const isLocalized = 'zh' in value;
  const out = {};
  for (const [key, child] of Object.entries(value)) {
    if (isLocalized && SOURCE_FIELDS.has(key)) continue;
    if (isLocalized && key === 'translations') {
      const kept = Object.fromEntries(Object.entries(child ?? {}).filter(([language, text]) => text !== value[language]));
      if (Object.keys(kept).length) out[key] = kept;
      continue;
    }
    out[key] = slimLocalized(child);
  }
  return out;
}
