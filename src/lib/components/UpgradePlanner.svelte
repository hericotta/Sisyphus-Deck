<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber, rarityStyle } from '#lib/format';

  type Cost = [string, number];
  let { upgrade, locale }: { upgrade: any; locale: Locale } = $props();

  const EXP = '300004';
  // The parent keys this component by character, so props are read once here.
  const init = (() => upgrade)();
  let maxLevel = $derived(Math.max(1, upgrade.maxLevel ?? 1));
  let levelFrom = $state(1);
  let levelTo = $state(Math.max(1, init.maxLevel ?? 1));
  let skillFrom = $state<number[]>(init.skills.map(() => 1));
  let skillTo = $state<number[]>(init.skills.map((skill: any) => skill.max));
  let majorFrom = $state(0);
  let majorTo = $state(init.major.length);
  let minorFrom = $state(0);
  let minorTo = $state(init.minor.length);

  // "From" never passes "to": moving one thumb past the other drags it along.
  const clampPair = (from: number, to: number, moved: 'from' | 'to') =>
    from <= to ? [from, to] : moved === 'from' ? [from, from] : [to, to];

  function total(costs: Cost[][]) {
    const sum = new Map<string, number>();
    for (const list of costs) for (const [key, num] of list) sum.set(key, (sum.get(key) ?? 0) + num);
    return sum;
  }

  let levelTotal = $derived.by(() => {
    const lists: Cost[][] = [];
    let exp = 0;
    let gold = 0;
    for (let level = levelFrom; level < levelTo; level += 1) {
      const row = upgrade.levels[level - 1];
      if (row) {
        exp += row[0];
        gold += row[1];
      }
    }
    if (exp) lists.push([[EXP, exp]]);
    if (gold) lists.push([['gold', gold]]);
    for (const ascension of upgrade.breaks) if (ascension.at >= levelFrom && ascension.at < levelTo) lists.push(ascension.cost);
    return total(lists);
  });
  let ascensionCount = $derived(upgrade.breaks.filter((b: any) => b.at >= levelFrom && b.at < levelTo).length);

  let skillTotal = $derived.by(() => {
    const lists: Cost[][] = [];
    upgrade.skills.forEach((skill: any, index: number) => {
      for (let level = (skillFrom[index] ?? 1) + 1; level <= (skillTo[index] ?? 1); level += 1) lists.push(skill.costs[level - 2] ?? []);
    });
    for (const node of upgrade.major.slice(majorFrom, majorTo)) lists.push(node.cost);
    for (const node of upgrade.minor.slice(minorFrom, minorTo)) lists.push(node.cost);
    return total(lists);
  });

  // Gold first, then character EXP, then items by rarity and id.
  function entries(sum: Map<string, number>) {
    const rank = (key: string) => (key === 'gold' ? -2 : key === EXP ? -1 : (upgrade.materials[key]?.rare ?? 0));
    return [...sum.entries()]
      .filter(([, num]) => num > 0)
      .sort(([a], [b]) => rank(a) - rank(b) || Number(a) - Number(b))
      .map(([key, num]) => {
        const ref = key === 'gold' ? null : upgrade.materials[key];
        return {
          key,
          num,
          name: key === 'gold' ? t(locale, 'planner.gold') : (display(ref?.name, locale).text ?? `#${key}`),
          path: ref?.path ?? null,
          rare: key === 'gold' ? 4 : (ref?.rare ?? null)
        };
      });
  }

  const SKILL_LABEL: Record<number, 'characters.normalAttack' | 'characters.skill'> = { 1: 'characters.normalAttack', 2: 'characters.skill' };
</script>

{#snippet mats(sum: Map<string, number>)}
  {@const list = entries(sum)}
  {#if list.length}
    <ul class="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2">
      {#each list as mat (mat.key)}
        <li>
          <svelte:element
            this={mat.path ? 'a' : 'div'}
            href={mat.path ?? undefined}
            class="mat-tile"
            style={rarityStyle(mat.rare)}
          >
            <span class="line-clamp-2 text-xs leading-4 text-foam-200">{mat.name}</span>
            <span class="mt-auto font-display text-base tabular-nums text-foam-50">×{formatNumber(mat.num, locale)}</span>
          </svelte:element>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="text-xs text-foam-500">{t(locale, 'planner.none')}</p>
  {/if}
{/snippet}

{#snippet pair(id: string, label: string, min: number, max: number, from: number, to: number, set: (f: number, t: number) => void)}
  <div class="rounded-md border border-hull-600/60 bg-hull-850/60 p-2.5">
    <div class="flex items-center justify-between gap-2">
      <span class="text-xs font-medium text-foam-300">{label}</span>
      <span class="chip chip-gold tabular-nums text-2xs">{from} → {to}</span>
    </div>
    <label class="mt-2 block text-2xs uppercase tracking-wide text-foam-500" for="{id}-from">{t(locale, 'planner.from')}</label>
    <input
      id="{id}-from"
      type="range"
      class="h-6 w-full cursor-pointer accent-crimson-500"
      {min}
      {max}
      value={from}
      oninput={(event) => {
        const [f, tt] = clampPair(Number(event.currentTarget.value), to, 'from');
        set(f, tt);
      }}
    />
    <label class="block text-2xs uppercase tracking-wide text-foam-500" for="{id}-to">{t(locale, 'planner.to')}</label>
    <input
      id="{id}-to"
      type="range"
      class="h-6 w-full cursor-pointer accent-crimson-500"
      {min}
      {max}
      value={to}
      oninput={(event) => {
        const [f, tt] = clampPair(from, Number(event.currentTarget.value), 'to');
        set(f, tt);
      }}
    />
    <div class="flex justify-between text-2xs tabular-nums text-foam-500"><span>{min}</span><span>{max}</span></div>
  </div>
{/snippet}

<div class="space-y-5">
  <div>
    <div class="mb-2 flex flex-wrap items-baseline justify-between gap-2">
      <h3 class="text-sm font-semibold text-foam-100">{t(locale, 'planner.levelMats')}</h3>
      <span class="text-2xs text-foam-400">Lv.{levelFrom} → Lv.{levelTo} · {tf(locale, 'planner.ascensions', { n: ascensionCount })}</span>
    </div>
    {@render mats(levelTotal)}
    <div class="mt-3">
      {@render pair('plan-level', t(locale, 'common.level'), 1, maxLevel, levelFrom, levelTo, (f, tt) => {
        levelFrom = f;
        levelTo = tt;
      })}
    </div>
  </div>

  <div>
    <h3 class="mb-2 text-sm font-semibold text-foam-100">{t(locale, 'planner.skillMats')}</h3>
    {@render mats(skillTotal)}
    <div class="mt-3 grid gap-2 sm:grid-cols-2">
      {#each upgrade.skills as skill, index (skill.slot)}
        {@render pair(`plan-skill-${skill.slot}`, SKILL_LABEL[skill.slot] ? t(locale, SKILL_LABEL[skill.slot]) : `#${skill.slot}`, 1, skill.max, skillFrom[index] ?? 1, skillTo[index] ?? skill.max, (f, tt) => {
          skillFrom[index] = f;
          skillTo[index] = tt;
        })}
      {/each}
      {#if upgrade.major.length}
        {@render pair('plan-major', t(locale, 'planner.major'), 0, upgrade.major.length, majorFrom, majorTo, (f, tt) => {
          majorFrom = f;
          majorTo = tt;
        })}
      {/if}
      {#if upgrade.minor.length}
        {@render pair('plan-minor', t(locale, 'planner.minor'), 0, upgrade.minor.length, minorFrom, minorTo, (f, tt) => {
          minorFrom = f;
          minorTo = tt;
        })}
      {/if}
    </div>
  </div>
  <p class="text-2xs leading-4 text-foam-500">{t(locale, 'planner.note')}</p>
</div>

<style>
  .mat-tile {
    display: flex;
    min-height: 4.75rem;
    flex-direction: column;
    gap: 0.25rem;
    border-radius: 0.5rem;
    border: 1px solid color-mix(in srgb, var(--rarity, #6b7280) 70%, transparent);
    background: linear-gradient(180deg, color-mix(in srgb, var(--rarity, #6b7280) 16%, transparent), transparent 70%);
    padding: 0.5rem 0.625rem;
    transition: border-color 0.15s;
  }
  a.mat-tile:hover {
    border-color: var(--rarity, #9ca3af);
  }
</style>
