import { splitExp } from './ascension';

/**
 * Upgrade-cost arithmetic shared by the per-character planner and the
 * multi-character planner (/planner). `upgrade` is the character's
 * build-data `upgrade` block: levels[level-1] = [exp, cree, items?],
 * breaks[{at, cost}], skills[{slot, max, costs[]}], major/minor talent nodes.
 */
export type Cost = [string, number];

export type PlanState = {
  levelFrom: number;
  levelTo: number;
  skillFrom: number[];
  skillTo: number[];
  majorFrom: number;
  majorTo: number;
  minorFrom: number;
  minorTo: number;
};

/** A plan from the starting state to everything maxed. */
export function fullPlan(upgrade: any): PlanState {
  return {
    levelFrom: 1,
    levelTo: Math.max(1, upgrade.maxLevel ?? 1),
    skillFrom: upgrade.skills.map(() => 1),
    skillTo: upgrade.skills.map((skill: any) => skill.max),
    majorFrom: 0,
    majorTo: upgrade.major.length,
    minorFrom: 0,
    minorTo: upgrade.minor.length
  };
}

export function addCosts(sum: Map<string, number>, list: Cost[]) {
  for (const [key, num] of list) sum.set(key, (sum.get(key) ?? 0) + num);
  return sum;
}

/** Level and breakthrough costs, with the EXP still unconverted. */
export function levelCosts(upgrade: any, from: number, to: number) {
  const sum = new Map<string, number>();
  let exp = 0;
  for (let level = from; level < to; level += 1) {
    const row = upgrade.levels[level - 1];
    if (!row) continue;
    exp += row[0];
    if (row[1]) addCosts(sum, [['cree', row[1]]]);
    if (row[2]) addCosts(sum, row[2]);
  }
  let breaks = 0;
  for (const ascension of upgrade.breaks) {
    if (ascension.at >= from && ascension.at < to) {
      addCosts(sum, ascension.cost);
      breaks += 1;
    }
  }
  return { sum, exp, breaks };
}

/** Skill and talent costs. */
export function skillCosts(upgrade: any, plan: PlanState) {
  const sum = new Map<string, number>();
  upgrade.skills.forEach((skill: any, index: number) => {
    for (let level = (plan.skillFrom[index] ?? 1) + 1; level <= (plan.skillTo[index] ?? 1); level += 1) addCosts(sum, skill.costs[level - 2] ?? []);
  });
  for (const node of upgrade.major.slice(plan.majorFrom, plan.majorTo)) addCosts(sum, node.cost);
  for (const node of upgrade.minor.slice(plan.minorFrom, plan.minorTo)) addCosts(sum, node.cost);
  return sum;
}

/** EXP paid with EXP items, largest first, rounded up with the smallest. */
export function expToItems(exp: number, expItems: Cost[]) {
  return new Map(splitExp(exp, expItems ?? []));
}

/** Cree first, then EXP items (largest first), then other items by rarity and id. */
export function sortedEntries(sum: Map<string, number>, expItems: Cost[], materials: Record<string, any>) {
  const expRank = new Map((expItems ?? []).map(([key], index) => [key, index - 100]));
  const rank = (key: string) => (key === 'cree' ? -1000 : (expRank.get(key) ?? materials[key]?.rare ?? 0));
  return [...sum.entries()]
    .filter(([, num]) => num > 0)
    .sort(([a], [b]) => rank(a) - rank(b) || Number(a) - Number(b));
}
