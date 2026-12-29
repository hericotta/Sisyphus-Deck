/**
 * Ascension/break milestone logic shared by character and Tidemark detail views.
 *
 * The source tables expose only `BreakLevel` and `HeroLevelUpLimit` per break
 * row (no explicit unlock level). The mapping used here is the cap semantics:
 * a break row is active while the selected level is at or below its
 * `HeroLevelUpLimit`, and the last row stays active above the final limit.
 * It is derived from the data (no hardcoded milestones) and is monotonic, but
 * it is pending confirmation against in-game behaviour.
 *
 * Break rows are cumulative snapshots (values scale with BreakLevel), so only
 * the active row's non-zero AttrType* values are shown - never summed across
 * rows and never interpolated.
 */
export function activeBreak(breaks: any[] | null | undefined, level: number): any | null {
  if (!breaks?.length) return null;
  const sorted = [...breaks].sort(
    (a, b) => (Number(a.HeroLevelUpLimit) || 0) - (Number(b.HeroLevelUpLimit) || 0)
  );
  for (const row of sorted) {
    if ((Number(row.HeroLevelUpLimit) || 0) >= level) return row;
  }
  return sorted[sorted.length - 1];
}

/** What the active break row adds to an attribute at that level; 0 when nothing. */
export function breakBonus(breaks: any[] | null | undefined, level: number, field: string): number {
  return Number(activeBreak(breaks, level)?.[field]) || 0;
}

/**
 * Split an EXP total into EXP items, largest first: take as many of the biggest
 * item as fit, then the next size down, and so on; any remainder still left
 * after the smallest item adds one more smallest item, so the result never
 * falls short. `items` is [key, exp] pairs; returns [key, count] pairs > 0.
 */
export function splitExp(total: number, items: Array<[string, number]>): Array<[string, number]> {
  const sorted = [...items].filter(([, exp]) => exp > 0).sort((a, b) => b[1] - a[1]);
  if (!sorted.length || total <= 0) return [];
  let rest = total;
  const counts = sorted.map(([key, exp]) => {
    const count = Math.floor(rest / exp);
    rest -= count * exp;
    return [key, count] as [string, number];
  });
  if (rest > 0) counts[counts.length - 1][1] += 1;
  return counts.filter(([, count]) => count > 0);
}
