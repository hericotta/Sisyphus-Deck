import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getEnemy, getStage } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const full = getEnemy(params.id);
  if (!full) throw error(404, 'Enemy not found');
  const { name, description, iconSrc, rating, role, mode, unit, cooldowns, levels, skills, stages, drops, versions } = full;
  // The index of a dungeon or abyss floor ("1") says nothing without its dungeon.
  const chapters = [...Map.groupBy(stages, (stage: any) => stage.chapter)].map(([id, list]) => {
    const { chapter, stageType } = getStage(list[0].id) ?? {};
    return { id, number: chapter?.number ?? null, name: chapter?.name ?? null, plain: stageType === 1 || stageType === 6, stages: list };
  });
  return { chapters, enemy: { name, description, iconSrc, rating, role, mode, unit, cooldowns, levels, skills, stages, drops, versions } };
});
