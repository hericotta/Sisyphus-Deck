import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getTidemark } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

const BASE_LEVEL_FIELDS = ['Level', 'AttrTypeHp', 'AttrTypeAtt', 'AttrTypeDef'];

// Send only what the page renders: level rows keep the base stats plus the
// percentage stats that are non-zero at some level; talents/raw/provenance
// are not shown on this page.
function slimLevels(levels: any[] = []) {
  const percentFields = levels.length
    ? Object.keys(levels[0]).filter(
        (field) => /^AttrType.*Mil$/.test(field) && levels.some((row) => Number(row[field]) !== 0)
      )
    : [];
  const keep = [...BASE_LEVEL_FIELDS, ...percentFields];
  return levels.map((row) => Object.fromEntries(keep.map((field) => [field, row[field]])));
}

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const full = getTidemark(params.id);
  if (!full) throw error(404, 'Tidemark not found');
  const { talents, raw, provenance, counts, levels, ...rest } = full as any;
  return { card: { ...rest, levels: slimLevels(levels) } };
});
