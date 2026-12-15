<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber, rarityStyle } from '#lib/format';
  import { splitExp } from '#lib/ascension';
  import RangePair from './RangePair.svelte';
  import RangeControl from './RangeControl.svelte';

  type Cost = [string, number];
  // kind 'tidemark' swaps the second section to talent levels × talent count.
  let { upgrade, locale, kind = 'character' }: { upgrade: any; locale: Locale; kind?: 'character' | 'tidemark' } = $props();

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
  let talentFrom = $state(0);
  let talentTo = $state(init.talents?.max ?? 0);
  let talentCount = $state(init.talents?.slots ?? 0);

  function total(costs: Cost[][]) {
    const sum = new Map<string, number>();
    for (const list of costs) for (const [key, num] of list) sum.set(key, (sum.get(key) ?? 0) + num);
    return sum;
  }

  let levelTotal = $derived.by(() => {
    const lists: Cost[][] = [];
    let exp = 0;
    let cree = 0;
    for (let level = levelFrom; level < levelTo; level += 1) {
      const row = upgrade.levels[level - 1];
      if (row) {
        exp += row[0];
        cree += row[1];
        if (row[2]) lists.push(row[2]);
      }
    }
    // EXP is paid with EXP items (largest first, rounded up with the smallest).
    lists.push(splitExp(exp, upgrade.expItems ?? []));
    if (cree) lists.push([['cree', cree]]);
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
    if (upgrade.talents) {
      for (let level = talentFrom + 1; level <= talentTo; level += 1) {
        const cost: Cost[] = upgrade.talents.costs[level - 1] ?? [];
        lists.push(cost.map(([key, num]) => [key, num * talentCount]));
      }
    }
    return total(lists);
  });

  // Cree first, then EXP items (largest first), then other items by rarity and id.
  let expRank = $derived(new Map<string, number>((upgrade.expItems ?? []).map(([key]: [string, number], index: number) => [key, index - 100])));
  function entries(sum: Map<string, number>) {
    const rank = (key: string) => (key === 'cree' ? -1000 : (expRank.get(key) ?? upgrade.materials[key]?.rare ?? 0));
    return [...sum.entries()]
      .filter(([, num]) => num > 0)
      .sort(([a], [b]) => rank(a) - rank(b) || Number(a) - Number(b))
      .map(([key, num]) => {
        const ref = upgrade.materials[key];
        return { key, num, name: display(ref?.name, locale).text ?? `#${key}`, path: ref?.path ?? null, rare: ref?.rare ?? null };
      });
  }

  let levelList = $derived(entries(levelTotal));
  let skillList = $derived(entries(skillTotal));
  let fromTo = $derived({ fromLabel: t(locale, 'planner.from'), toLabel: t(locale, 'planner.to') });
  const SKILL_LABEL: Record<number, 'characters.normalAttack' | 'characters.skill'> = { 1: 'characters.normalAttack', 2: 'characters.skill' };
</script>

{#snippet mats(list: ReturnType<typeof entries>)}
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


<div class="space-y-5">
  <div>
    <div class="mb-2 flex flex-wrap items-baseline justify-between gap-2">
      <h3 class="text-sm font-semibold text-foam-100">{t(locale, 'planner.levelMats')}</h3>
      <span class="text-2xs text-foam-400">Lv.{levelFrom} → Lv.{levelTo} · {tf(locale, 'planner.ascensions', { n: ascensionCount })}</span>
    </div>
    {@render mats(levelList)}
    <div class="mt-3">
      <RangePair id="plan-level" label={t(locale, 'common.level')} min={1} max={maxLevel} bind:from={levelFrom} bind:to={levelTo} {...fromTo} />
    </div>
  </div>

  <div>
    <h3 class="mb-2 text-sm font-semibold text-foam-100">{t(locale, kind === 'tidemark' ? 'planner.talentMats' : 'planner.skillMats')}</h3>
    {@render mats(skillList)}
    <div class="planner-grid mt-3">
      {#each upgrade.skills as skill, index (skill.slot)}
        <RangePair
          id="plan-skill-{skill.slot}"
          label={SKILL_LABEL[skill.slot] ? t(locale, SKILL_LABEL[skill.slot]) : `#${skill.slot}`}
          min={1}
          max={skill.max}
          bind:from={skillFrom[index]}
          bind:to={skillTo[index]}
          {...fromTo}
        />
      {/each}
      {#if upgrade.major.length}
        <RangePair id="plan-major" label={t(locale, 'planner.major')} min={0} max={upgrade.major.length} bind:from={majorFrom} bind:to={majorTo} {...fromTo} />
      {/if}
      {#if upgrade.minor.length}
        <RangePair id="plan-minor" label={t(locale, 'planner.minor')} min={0} max={upgrade.minor.length} bind:from={minorFrom} bind:to={minorTo} {...fromTo} />
      {/if}
      {#if upgrade.talents}
        <RangePair id="plan-talent" label={t(locale, 'planner.talentLevel')} min={0} max={upgrade.talents.max} bind:from={talentFrom} bind:to={talentTo} {...fromTo} />
        <RangeControl id="plan-talent-count" label={t(locale, 'planner.talentCount')} min={1} max={upgrade.talents.slots} bind:value={talentCount} />
      {/if}
    </div>
  </div>
  <p class="text-2xs leading-4 text-foam-500">{t(locale, kind === 'tidemark' ? 'planner.tidemarkNote' : 'planner.note')}</p>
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
  .planner-grid {
    display: grid;
    gap: 0.5rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
  }
  a.mat-tile:hover {
    border-color: var(--rarity, #9ca3af);
  }
</style>
