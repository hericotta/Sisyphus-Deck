import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { abyssRoutes } from '#lib/server/abyss';
import { getStage } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';
import { getStageScripts } from '#lib/server/story';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const full = getStage(params.id);
  if (!full) throw error(404, 'Stage not found');
  const { id: stageId, stageIndex, name, description, chapter, commentLevel, limitTime, cost, cree, playerExp, rewards, monsters } = full;
  const stage = { id: stageId, stageIndex, name, description, chapter, commentLevel, limitTime, cost, cree, playerExp, rewards, monsters };
  // Abyss floors and resource dungeons are not part of a chapter.
  const { id } = full.chapter;
  const parentPath =
    full.stageType === 7 ? `/resource-dungeons#res-${id}` : abyssRoutes().find((route) => route.id === id)?.path ?? `/stages?chapter=${id}`;
  return { stage, parentPath, scripts: getStageScripts(full.id) };
});
