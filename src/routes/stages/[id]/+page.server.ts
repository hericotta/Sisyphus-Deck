import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { abyssRoutes } from '#lib/server/abyss';
import { getStage, getStages } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';
import { byId, neighbours, placeOf } from '#lib/server/neighbours';
import { getStageScripts } from '#lib/server/story';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const full = getStage(params.id);
  if (!full) throw error(404, 'Stage not found');
  const { id: stageId, stageIndex, name, description, chapter, commentLevel, limitTime, cost, cree, playerExp, rewards, monsters, waves } = full;
  const stage = { id: stageId, stageIndex, name, description, chapter, commentLevel, limitTime, cost, cree, playerExp, rewards, monsters, waves };
  // Abyss floors and resource dungeons are not part of a chapter.
  const { id } = full.chapter;
  const parentPath =
    full.stageType === 7 ? `/resource-dungeons#res-${id}` : abyssRoutes().find((route) => route.id === id)?.path ?? `/stages?chapter=${id}`;
  // The chapters of the story follow each other; a dungeon's floors stay among themselves.
  const story = (type: number) => type === 1 || type === 6;
  const line = getStages().filter((other) => other.chapter?.id === id || (story(full.stageType) && story(other.stageType)));
  return { stage, near: neighbours(line, full.id, byId), place: placeOf(line, full.id, byId), parentPath, scripts: getStageScripts(full.id) };
});
