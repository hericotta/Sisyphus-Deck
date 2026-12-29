/**
 * One pull after another, by the rules of a banner: the 5★ chance follows the odds curve up
 * to its hard pity, a 4★ comes at the latest on the tenth pull, and on a limited banner a 5★
 * that is not the chosen character makes the next one that character for sure.
 *
 * The 4★ chance is a share of all pulls. Whether a 5★ also starts the 4★ count anew follows
 * from the consolidated rate the game states for the banner (fiveRestarts4).
 */
export type SimMember = { id: number; share?: number; /** Has the raised chance of its rarity. */ up?: boolean };

export type SimBanner<M extends SimMember = SimMember> = {
  /** 5★ chance of the pull made after i pulls without one; the last entry is 1. */
  chances: number[];
  rate4: number;
  /** A 4★ comes at the latest on this pull, unless it is a 5★. */
  pity4: number;
  /** A 5★ starts the count to that 4★ anew. */
  fiveRestarts4?: boolean;
  /** Chance that a 5★ is the chosen one; null without any. */
  upRate: number | null;
  /** Share of the UP ones among the 4★. */
  upRate4?: number | null;
  /** The UP 5★, or those to choose it from. One not chosen can still come as an ordinary 5★. */
  featured: M[];
  pools: { 5: M[]; 4: M[]; 3: M[] };
};

export type SimState = { since5: number; since4: number; guaranteed: boolean };

export type SimPull<M extends SimMember = SimMember> = {
  member: M;
  rare: 5 | 4 | 3;
  /** An UP one: the chosen 5★ of the banner, or one of its UP 4★. */
  up: boolean;
  /** The pull number since the last 5★. */
  at: number;
};

/** The rules of a banner of the site's data; `chances` is its odds curve. */
export function rulesOf<M extends SimMember>(banner: any, chances: number[]): SimBanner<M> {
  const { rate4, fiveRestarts4, upRate, upRate4, pools } = banner;
  // Where there is nothing to choose, the UP 5★ stand marked in the pool.
  const featured = banner.featured.length ? banner.featured : pools[5].filter((member: M) => member.up);
  return { chances, rate4, pity4: banner.pity4 ?? 10, fiveRestarts4, upRate, upRate4, featured, pools };
}

export const freshState = (): SimState => ({ since5: 0, since4: 0, guaranteed: false });

function pick<M extends SimMember>(members: M[], random: () => number): M {
  const total = members.reduce((sum, member) => sum + (member.share ?? 1), 0);
  let left = random() * total;
  for (const member of members) {
    left -= member.share ?? 1;
    if (left < 0) return member;
  }
  return members[members.length - 1];
}

/** Makes one pull and moves `state` on. */
export function pullOnce<M extends SimMember>(banner: SimBanner<M>, state: SimState, chosenId: number | null, random: () => number = Math.random): SimPull<M> {
  const at = state.since5 + 1;
  const chance5 = banner.chances[state.since5] ?? 1;
  const roll = random();
  if (roll < chance5) {
    const chosen = banner.featured.find((member) => member.id === chosenId) ?? banner.featured[0] ?? null;
    const up = Boolean(chosen && banner.upRate && (state.guaranteed || random() < banner.upRate));
    state.since5 = 0;
    state.since4 = banner.fiveRestarts4 ? 0 : state.since4 + 1;
    state.guaranteed = Boolean(chosen && banner.upRate) && !up;
    if (up && chosen) return { member: chosen, rare: 5, up, at };
    return { member: pick([...banner.pools[5], ...banner.featured].filter((member) => member.id !== chosen?.id), random), rare: 5, up, at };
  }
  state.since5 = at;
  if (state.since4 + 1 >= banner.pity4 || roll < chance5 + banner.rate4) {
    state.since4 = 0;
    const up = Boolean(banner.upRate4 && random() < banner.upRate4);
    return { member: pick(banner.upRate4 ? banner.pools[4].filter((member) => Boolean(member.up) === up) : banner.pools[4], random), rare: 4, up, at };
  }
  state.since4 += 1;
  return { member: pick(banner.pools[3], random), rare: 3, up: false, at };
}

/** The runs of the simulator as this browser keeps them: ids instead of members. */
export type StoredRun = { state: SimState; total: number; four: number; fives: { id: number; up: boolean; at: number; key: number }[] };

/** A stored run, or null when it is damaged or cannot come from this banner. */
export function parseRun(value: any, hard: number, pity4: number): StoredRun | null {
  const count = (number: unknown, max = 10_000_000) => typeof number === 'number' && Number.isSafeInteger(number) && number >= 0 && number <= max;
  if (!value || typeof value !== 'object' || !count(value.total) || !count(value.four, value.total)) return null;
  const { state, fives } = value;
  if (!state || !count(state.since5, hard - 1) || !count(state.since4, pity4 - 1) || !Array.isArray(fives) || fives.length > value.total) return null;
  if (!fives.every((five: any) => five && count(five.id) && count(five.at, hard) && count(five.key, value.total))) return null;
  return {
    state: { since5: state.since5, since4: state.since4, guaranteed: state.guaranteed === true },
    total: value.total,
    four: value.four,
    fives: fives.map(({ id, up, at, key }: any) => ({ id, up: up === true, at, key }))
  };
}
