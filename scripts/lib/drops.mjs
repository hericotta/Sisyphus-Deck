/**
 * What stages and enemies give. A drop pack (`Drop`) is a list of pools (`DropPool`):
 * each pool comes up in DropRate of 1000 cases and then gives one of its rewards,
 * picked by weight.
 */

/** Pack ID → every reward in it with its chance (1 = always). */
export function dropContents({ Drop = [], DropPool = [] }) {
  const packs = new Map(Drop.map((row) => [row.ID, row]));
  const pools = new Map(DropPool.map((row) => [row.ID, row]));
  return (packId) =>
    (packs.get(packId)?.DropPoolIds ?? []).flatMap((poolId) => {
      const pool = pools.get(poolId);
      const rewards = pool?.RewardPools ?? [];
      const total = rewards.reduce((sum, reward) => sum + (reward.Weight ?? 0), 0);
      return rewards.map((reward) => ({
        reward,
        chance: ((pool.DropRate ?? 1000) / 1000) * (rewards.length > 1 && total ? (reward.Weight ?? 0) / total : 1)
      }));
    });
}

/**
 * Several packs as one list, for an enemy whose pack grows with its level or the
 * floors of a dungeon: each reward once, with its smallest and largest amount.
 */
export function dropRanges(contents, packIds) {
  const found = new Map();
  for (const { reward, chance } of [...new Set(packIds)].flatMap(contents)) {
    const key = `${reward.Type}:${reward.ID}`;
    const seen = found.get(key);
    if (!seen) {
      found.set(key, { reward, num: reward.Num, max: reward.Num, chance });
      continue;
    }
    seen.num = Math.min(seen.num, reward.Num);
    seen.max = Math.max(seen.max, reward.Num);
    seen.chance = Math.max(seen.chance, chance);
  }
  return [...found.values()];
}

/** /drops/ID was a page per pack. It leads to the stage or enemy with that pack, or to the list if several share it. */
export function dropRedirects({ Drop = [], Stage = [], MonsterLevel = [] }) {
  const users = new Map(Drop.map((row) => [row.ID, new Set()]));
  for (const row of Stage) for (const id of [row.DropID, row.RepeatDropID]) users.get(id)?.add(`/stages/${row.ID}`);
  for (const row of MonsterLevel) users.get(row.DropGoods1)?.add(`/enemies/${row.MonsterID}`);
  return Object.fromEntries([...users].map(([id, paths]) => [`/drops/${id}`, paths.size === 1 ? [...paths][0] : '/drops']));
}
