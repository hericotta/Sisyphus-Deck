import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getStage } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const stage = getStage(params.id);
  if (!stage) throw error(404, 'Stage not found');
  return { stage };
});
