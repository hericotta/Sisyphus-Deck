import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getStage } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const full = getStage(params.id);
  if (!full) throw error(404, 'Stage not found');
  // Source-only fields (raw row, provenance, build notes, prefab ids) are not rendered.
  const { raw, provenance, notes, prefab, avgIds, baseCond, ...stage } = full as any;
  return { stage };
});
