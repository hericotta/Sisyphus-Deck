import type { GameTables, Reward } from './game-tables.ts';

/**
 * What stages and enemies give. A drop pack (`Drop`) is a list of pools (`DropPool`):
 * each pool comes up in DropRate of 1000 cases and then gives one of its rewards,
 * picked by weight. Several pools of a pack can hold the same item: "5, and in 85% of
 * the runs one more" is two pools.
 */

/** One item of a pack. */
interface Drops { reward: Reward; num: number; max: number; chance: number; average: number }

/**
 * Pack ID → every item in it once, over all its pools: the smallest and largest amount one
 * run gives, the chance to get any at all (1 = always), and what a run gives on average.
 */
export function dropContents({ Drop = [], DropPool = [] }: Partial<Pick<GameTables, 'Drop' | 'DropPool'>>) {
  const packs = new Map(Drop.map((row) => [row.ID, row]));
  const pools = new Map(DropPool.map((row) => [row.ID, row]));
  return (packId: number | undefined) => {
    const found = new Map<string, { reward: Reward; sure: number; least: number; max: number; miss: number; average: number }>();
    for (const poolId of packs.get(packId!)?.DropPoolIds ?? []) {
      const pool = pools.get(poolId);
      const rewards = pool?.RewardPools ?? [];
      const total = rewards.reduce((sum, reward) => sum + (reward.Weight ?? 0), 0);
      for (const options of Map.groupBy(rewards, (reward) => `${reward.Type}:${reward.ID}`).values()) {
        // A pool that holds one item only gives it whatever the weights say.
        const weight = options.reduce((sum, reward) => sum + (reward.Weight ?? 0), 0);
        const share = options.length === rewards.length || !total ? 1 : weight / total;
        const chance = ((pool!.DropRate ?? 1000) / 1000) * share;
        const amounts = options.map((reward) => reward.Num);
        const [least, most] = [Math.min(...amounts), Math.max(...amounts)];
        const mean = options.reduce((sum, reward) => sum + reward.Num * (weight ? (reward.Weight ?? 0) / weight : 1 / options.length), 0);
        const [{ Type, ID }] = options;
        const item = found.get(`${Type}:${ID}`) ?? { reward: options[0], sure: 0, least: Infinity, max: 0, miss: 1, average: 0 };
        if (chance === 1) item.sure += least;
        item.least = Math.min(item.least, least);
        item.max += most;
        item.miss *= 1 - chance;
        item.average += chance * mean;
        found.set(`${Type}:${ID}`, item);
      }
    }
    return [...found.values()].map(({ reward, sure, least, max, miss, average }) => ({ reward, num: sure || least, max, chance: 1 - miss, average }));
  };
}

/**
 * Several packs as one list, for an enemy whose pack grows with its level or the
 * floors of a dungeon: each reward once, with its smallest and largest amount.
 */
export function dropRanges(contents: ReturnType<typeof dropContents>, packIds: (number | undefined)[]) {
  const found = new Map<string, Omit<Drops, 'average'>>();
  for (const { reward, num, max, chance } of [...new Set(packIds)].flatMap(contents)) {
    const key = `${reward.Type}:${reward.ID}`;
    const seen = found.get(key);
    if (!seen) {
      found.set(key, { reward, num, max, chance });
      continue;
    }
    seen.num = Math.min(seen.num, num);
    seen.max = Math.max(seen.max, max);
    seen.chance = Math.max(seen.chance, chance);
  }
  return [...found.values()];
}

/** /drops/ID was a page per pack. It leads to the stage or enemy with that pack, or to the list if several share it. */
export function dropRedirects({ Drop = [], Stage = [], MonsterLevel = [] }: Partial<Pick<GameTables, 'Drop' | 'Stage' | 'MonsterLevel'>>) {
  const users = new Map(Drop.map((row) => [row.ID, new Set<string>()]));
  for (const row of Stage) for (const id of [row.DropID, row.RepeatDropID]) users.get(id!)?.add(`/stages/${row.ID}`);
  for (const row of MonsterLevel) users.get(row.DropGoods1)?.add(`/enemies/${row.MonsterID}`);
  return Object.fromEntries([...users].map(([id, paths]) => [`/drops/${id}`, paths.size === 1 ? [...paths][0] : '/drops']));
}
