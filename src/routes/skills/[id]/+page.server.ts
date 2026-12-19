import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getSkill } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const full = getSkill(params.id);
  if (!full) throw error(404, 'Skill not found');
  const skill = {
    id: full.id,
    path: full.path,
    name: full.name,
    description: full.description,
    dataName: full.dataName,
    type: full.type,
    cd: full.cd,
    isUltimate: full.isUltimate,
    icon: full.icon,
    icon2: full.icon2,
    iconSrc: full.iconSrc,
    heroes: (full.heroes ?? []).map((hero: any) => ({ id: hero.id, path: hero.path, name: hero.name })),
    provenance: full.provenance,
    raw: full.raw
  };
  return { skill };
});
