import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getEnemies, getEnemy, getStage, getUpcomingEntry } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';
import { byId, neighbours, placeOf } from '#lib/server/neighbours';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const full = getEnemy(params.id);
  if (!full) {
    const upcoming = getUpcomingEntry('enemies', params.id);
    if (upcoming) return { upcoming };
    throw error(404, 'Enemy not found');
  }
  const { name, description, iconSrc, rating, role, mode, unit, cooldowns, levels, skills, stages, drops, versions } = full;
  // The index of a dungeon or abyss floor ("1") says nothing without its dungeon.
  const chapters = [...Map.groupBy(stages, (stage: any) => stage.chapter)].map(([id, list]) => {
    const { chapter, stageType } = getStage(list[0].id) ?? {};
    return { id, number: chapter?.number ?? null, name: chapter?.name ?? null, plain: stageType === 1 || stageType === 6, stages: list };
  });
  // Other versions of an enemy are not in the list: they have the neighbours of the original.
  const list = getEnemies().filter((enemy) => !enemy.copyOf);
  const near = neighbours(list, full.copyOf ?? full.id, byId);
  const place = placeOf(list, full.copyOf ?? full.id, byId);
  return { chapters, near, place, enemy: { name, description, iconSrc, rating, role, mode, unit, cooldowns, levels, skills, stages, drops, versions } };
});
