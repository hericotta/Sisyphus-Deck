import type { PageServerLoad } from './$types';
import { getEnemies, getStages, getSystems } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

/** Entries that give exactly the same share one row. */
const byRewards = (entries: any[], rewardsOf: (entry: any) => any[]) =>
  [...Map.groupBy(entries, (entry) => JSON.stringify(rewardsOf(entry))).values()].map((from) => ({ from, rewards: rewardsOf(from[0]) }));

export const load: PageServerLoad = localizedLoad(() => {
  // Chapters have a number; the Abyss routes and dungeons that stages also belong to have none.
  const story = getStages().filter((stage) => stage.chapter.number && stage.rewards.first.length);
  const chapters = [...Map.groupBy(story, (stage) => stage.chapter.id).values()].map((stages) => {
    const { id, number, name } = stages[0].chapter;
    return {
      id,
      number,
      name,
      rows: byRewards(stages, (stage) => stage.rewards.first).map(({ from, rewards }) => ({
        from: from.map((stage) => ({ path: stage.path, index: stage.stageIndex, name: stage.name })),
        rewards
      }))
    };
  });
  const dungeons = getSystems().resDungeons.map(({ id, name, workingName, bossSrc, rewards, stages }: any) => ({
    id,
    name: name ?? workingName,
    bossSrc,
    floors: [stages[0].index, stages.at(-1).index],
    rewards
  }));
  const enemies = byRewards(
    getEnemies().filter((enemy) => enemy.drops.length),
    (enemy) => enemy.drops
  ).map(({ from, rewards }) => ({ from: from.map(({ path, name, iconSrc }) => ({ path, name, iconSrc })), rewards }));
  return { chapters, dungeons, enemies };
});
