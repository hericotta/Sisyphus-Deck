/**
 * Exact wish probabilities by dynamic programming over (pity, guarantee, copies).
 *
 * `chances[i]` is the 5★ chance of the pull made after i pulls without a 5★
 * (index 0 = first pull after a 5★); the last entry is the hard pity (1).
 * With `upRate` (limited banners: Gacha.Rare5UpOdds, 500‰), a 5★ is the
 * featured one with that chance, and a miss makes the next 5★ featured for
 * sure (per the banners' rules text). Without it, any 5★ counts.
 */
export type WishInput = {
  chances: number[];
  upRate: number | null;
  pity: number; // pulls already made since the last 5★
  guaranteed: boolean; // next 5★ is the featured one
  target: number; // featured (or any 5★) copies wanted
};

type Dist = Float64Array; // index = ((count * 2) + g) * hard + pity

function step(dist: Dist, input: WishInput, hard: number) {
  const next = new Float64Array(dist.length);
  const { chances, upRate, target } = input;
  for (let count = 0; count <= target; count += 1) {
    for (let g = 0; g < 2; g += 1) {
      for (let p = 0; p < hard; p += 1) {
        const mass = dist[(count * 2 + g) * hard + p];
        if (!mass) continue;
        if (count === target) {
          next[(count * 2 + g) * hard + p] += mass; // done: absorbing
          continue;
        }
        const q = Math.min(1, chances[p] ?? 1);
        if (p + 1 < hard) next[(count * 2 + g) * hard + p + 1] += mass * (1 - q);
        if (!q) continue;
        const hit = Math.min(target, count + 1);
        if (!upRate || g === 1) {
          next[(hit * 2 + 0) * hard + 0] += mass * q;
        } else {
          next[(hit * 2 + 0) * hard + 0] += mass * q * upRate;
          next[(count * 2 + 1) * hard + 0] += mass * q * (1 - upRate);
        }
      }
    }
  }
  return next;
}

function start(input: WishInput, hard: number): Dist {
  const dist = new Float64Array((input.target + 1) * 2 * hard);
  const pity = Math.max(0, Math.min(hard - 1, Math.floor(input.pity)));
  dist[(0 * 2 + (input.upRate && input.guaranteed ? 1 : 0)) * hard + pity] = 1;
  return dist;
}

function done(dist: Dist, input: WishInput, hard: number) {
  let sum = 0;
  for (let i = input.target * 2 * hard; i < dist.length; i += 1) sum += dist[i];
  return sum;
}

/** Chance of reaching the target within `pulls` pulls. */
export function chanceWithin(input: WishInput, pulls: number): number {
  const hard = input.chances.length;
  if (input.target <= 0) return 1;
  let dist = start(input, hard);
  for (let i = 0; i < pulls; i += 1) dist = step(dist, input, hard);
  return done(dist, input, hard);
}

/**
 * Pulls needed to reach each probability mark, plus the worst case (the pull
 * count at which success is certain) and the expected number of pulls.
 */
export function pullsFor(input: WishInput, marks: number[]) {
  const hard = input.chances.length;
  const result = new Map<number, number>();
  if (input.target <= 0) return { marks: result, worst: 0, expected: 0 };
  let dist = start(input, hard);
  let previous = 0;
  let expected = 0;
  // Worst case is bounded: at most 2 * hard pulls per featured copy.
  const limit = input.target * hard * (input.upRate ? 2 : 1) + hard;
  let worst = limit;
  for (let pull = 1; pull <= limit; pull += 1) {
    dist = step(dist, input, hard);
    const reached = done(dist, input, hard);
    expected += pull * (reached - previous);
    previous = reached;
    for (const mark of marks) if (!result.has(mark) && reached >= mark - 1e-12) result.set(mark, pull);
    if (reached >= 1 - 1e-12) {
      worst = pull;
      break;
    }
  }
  return { marks: result, worst, expected };
}
