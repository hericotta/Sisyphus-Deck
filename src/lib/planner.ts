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

/** A stored plan, kept within what the tables allow today. */
export function cleanPlan(upgrade: any, plan: any): PlanState {
  const base = fullPlan(upgrade);
  const clamp = (value: unknown, min: number, max: number, fallback: number) =>
    typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
  /** Two ends of one range, the second never below the first. */
  const range = (from: unknown, to: unknown, min: number, max: number) => {
    const start = clamp(from, min, max, min);
    return [start, clamp(to, start, max, max)] as const;
  };
  const [levelFrom, levelTo] = range(plan?.levelFrom, plan?.levelTo, 1, base.levelTo);
  const skills = upgrade.skills.map((skill: any, i: number) => range(plan?.skillFrom?.[i], plan?.skillTo?.[i], 1, skill.max));
  const [majorFrom, majorTo] = range(plan?.majorFrom, plan?.majorTo, 0, base.majorTo);
  const [minorFrom, minorTo] = range(plan?.minorFrom, plan?.minorTo, 0, base.minorTo);
  return {
    levelFrom,
    levelTo,
    skillFrom: skills.map(([from]: readonly number[]) => from),
    skillTo: skills.map(([, to]: readonly number[]) => to),
    majorFrom,
    majorTo,
    minorFrom,
    minorTo
  };
}

export type PlanCost = { sum: Map<string, number>; exp: number; breaks: number; expItems: Cost[] };

/** Everything one plan costs, its EXP still unconverted. */
export function planCost(upgrade: any, plan: PlanState): PlanCost {
  const level = levelCosts(upgrade, plan.levelFrom, plan.levelTo);
  return { sum: addCosts(level.sum, [...skillCosts(upgrade, plan)]), exp: level.exp, breaks: level.breaks, expItems: upgrade.expItems ?? [] };
}

/** EXP that one set of items pays for: every item with what it is worth, largest first. */
export type ExpBalance = { id: string; items: Cost[]; exp: number; stock: number; missing: Map<string, number> };
export type Balance = { items: Map<string, { need: number; missing: number }>; exp: ExpBalance[] };

const stockOf = (items: Cost[], owned: ReadonlyMap<string, number>) => items.reduce((total, [key, worth]) => total + worth * (owned.get(key) ?? 0), 0);

/**
 * What several plans need together, and what is missing with `owned` in stock. EXP is pooled per
 * set of EXP items before it is converted, so what one character has left over goes to the next,
 * and enough small items make up for a lack of large ones.
 */
export function balance(costs: PlanCost[], owned: ReadonlyMap<string, number>): Balance {
  const sum = new Map<string, number>();
  const pools = new Map<string, ExpBalance>();
  for (const cost of costs) {
    addCosts(sum, [...cost.sum]);
    if (!cost.exp || !cost.expItems.length) continue;
    const id = cost.expItems.map(([key]) => key).join();
    const pool = pools.get(id) ?? { id, items: [...cost.expItems].sort((a, b) => b[1] - a[1]), exp: 0, stock: stockOf(cost.expItems, owned), missing: new Map() };
    pool.exp += cost.exp;
    pools.set(id, pool);
  }
  for (const pool of pools.values()) pool.missing = expToItems(pool.exp - pool.stock, pool.items);
  return {
    items: new Map([...sum].map(([key, need]) => [key, { need, missing: Math.max(0, need - (owned.get(key) ?? 0)) }])),
    exp: [...pools.values()]
  };
}

/** The stock left after a plan has been carried out. What was not in stock counts as used up. */
export function spend(cost: PlanCost, owned: ReadonlyMap<string, number>): Map<string, number> {
  const left = new Map(owned);
  const take = (key: string, amount: number) => {
    const taken = Math.min(left.get(key) ?? 0, amount);
    left.set(key, (left.get(key) ?? 0) - taken);
    return taken;
  };
  for (const [key, amount] of cost.sum) take(key, amount);
  let exp = cost.exp;
  const items = [...cost.expItems].sort((a, b) => b[1] - a[1]);
  for (const [key, worth] of items) exp -= worth * take(key, Math.floor(exp / worth));
  // The rest is less than one of each item still in stock: the smallest of them pays for it.
  for (const [key, worth] of items.reverse()) if (exp > 0) exp -= worth * take(key, Math.ceil(exp / worth));
  return new Map([...left].filter(([, amount]) => amount > 0));
}

/** A dungeon floor: what one run costs, and what it gives on average by material key. */
export type Floor = { index: string; cost: number; yields: Record<string, number> };
/** Something still missing: `amount` of what `items` are worth together (an EXP pool), or of one material worth 1. */
export type FarmNeed = { id: string; amount: number; items: Cost[] };
export type FarmRuns = { runs: { index: string; runs: number }[]; total: number; cost: number; unreachable: string[] };

/**
 * How often to run a dungeon's floors for everything it can give of `needs`. Each need is run on
 * the floor that gives the most of it, and what else those runs drop counts, too. `unreachable`
 * names the needs no floor in the list drops.
 */
export function farmRuns(floors: Floor[], needs: FarmNeed[]): FarmRuns {
  const yieldOf = (floor: Floor, need: FarmNeed) => need.items.reduce((sum, [key, worth]) => sum + worth * (floor.yields[key] ?? 0), 0);
  const open = needs.filter((need) => need.amount > 0);
  const best = new Map<string, number>();
  for (const need of open) {
    const given = floors.map((floor) => yieldOf(floor, need));
    const most = Math.max(0, ...given);
    if (most) best.set(need.id, given.indexOf(most));
  }
  const attempt = (order: number[]) => {
    const left = new Map(open.map((need) => [need.id, need.amount]));
    const counts = floors.map(() => 0);
    for (const at of order) {
      // 1e-9: what floating-point sums are off by is no reason for one more run.
      counts[at] = Math.max(0, ...open.filter((need) => best.get(need.id) === at).map((need) => Math.ceil(left.get(need.id)! / yieldOf(floors[at], need) - 1e-9)));
      for (const need of open) left.set(need.id, left.get(need.id)! - counts[at] * yieldOf(floors[at], need));
    }
    return counts;
  };
  const costOf = (counts: number[]) => counts.reduce((sum, count, at) => sum + count * floors[at].cost, 0);
  // Which floor comes first decides what the other ones still have to give.
  const up = floors.map((_, at) => at);
  const counts = [attempt(up), attempt([...up].reverse())].sort((a, b) => costOf(a) - costOf(b))[0];
  return {
    runs: counts.map((runs, at) => ({ index: floors[at].index, runs })).filter(({ runs }) => runs),
    total: counts.reduce((sum, count) => sum + count, 0),
    cost: costOf(counts),
    unreachable: open.filter((need) => !best.has(need.id)).map((need) => need.id)
  };
}
