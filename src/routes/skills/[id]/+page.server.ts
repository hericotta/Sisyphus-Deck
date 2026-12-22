import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getSkill } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const full = getSkill(params.id);
  if (!full) throw error(404, 'Skill not found');
  // The raw row stays on the server: its comment is an internal note.
  const { name, description, type, cd, isUltimate, iconSrc, heroes } = full;
  return { skill: { name, description, type, cd, isUltimate, iconSrc, heroes } };
});
