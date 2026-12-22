import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getEnemy } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const full = getEnemy(params.id);
  if (!full) throw error(404, 'Enemy not found');
  const { name, description, iconSrc, rating, role, mode, unit, cooldowns, dropCoin, levels, skills, stages, drops, versions } = full;
  return { enemy: { name, description, iconSrc, rating, role, mode, unit, cooldowns, dropCoin, levels, skills, stages, drops, versions } };
});
