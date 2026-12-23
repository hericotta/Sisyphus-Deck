/** From how many rewards on a shared chance and amount become one line ("any of 18 items"). */
const FOLD = 8;

/** Splits rewards into those shown one by one and the pools that share one chance and one amount. */
export function splitPools<T extends { num?: number | null; max?: number | null; chance?: number | null }>(rewards: T[]): { single: T[]; pools: T[][] } {
  const groups = new Map<string, T[]>();
  for (const reward of rewards) {
    if (!reward.chance) continue;
    const key = `${reward.chance}|${reward.num}|${reward.max ?? ''}`;
    groups.set(key, [...(groups.get(key) ?? []), reward]);
  }
  const pools = [...groups.values()].filter((group) => group.length >= FOLD);
  const pooled = new Set(pools.flat());
  return { single: rewards.filter((reward) => !pooled.has(reward)), pools };
}
