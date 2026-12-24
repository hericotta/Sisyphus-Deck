<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { r2Src } from '#lib/assets';
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber, levelText, rarityStyle } from '#lib/format';
  import { onMount } from 'svelte';
  import { addCosts, cleanPlan, expToItems, levelCosts, skillCosts, sortedEntries } from '#lib/planner';
  import { loadPlans, savePlans } from '#lib/planner-store';
  import Icon from './Icon.svelte';
  import RangePair from './RangePair.svelte';

  // kind 'tidemark' has only the level/breakthrough section.
  let { upgrade, locale, id, kind = 'character' }: { upgrade: any; locale: Locale; id: number; kind?: 'character' | 'tidemark' } = $props();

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

  let levelResult = $derived(levelCosts(upgrade, levelFrom, levelTo));
  let levelTotal = $derived(addCosts(new Map(levelResult.sum), [...expToItems(levelResult.exp, upgrade.expItems)]));
  let ascensionCount = $derived(levelResult.breaks);
  let skillTotal = $derived(
    skillCosts(upgrade, { levelFrom, levelTo, skillFrom, skillTo, majorFrom, majorTo, minorFrom, minorTo })
  );

  // The same ranges can be kept in the upgrade plan of this browser (/planner).
  let planKey = $derived(`${kind === 'tidemark' ? 'tidemark' : 'hero'}:${id}`);
  let ready = $state(false);
  let planned = $state(false);
  let ranges = $derived({ levelFrom, levelTo, skillFrom, skillTo, majorFrom, majorTo, minorFrom, minorTo });
  // The ranges as last kept, so that the button is "done" only while nothing has changed since.
  let kept = $state('');
  let saved = $derived(kept !== '' && kept === JSON.stringify(ranges));
  onMount(() => {
    const found = loadPlans().find((entry) => entry.key === planKey);
    if (found) {
      ({ levelFrom, levelTo, skillFrom, skillTo, majorFrom, majorTo, minorFrom, minorTo } = cleanPlan(upgrade, found.plan));
      planned = true;
    }
    ready = true;
  });
  function keep() {
    const plan = $state.snapshot(ranges);
    const plans = loadPlans();
    const at = plans.findIndex((entry) => entry.key === planKey);
    if (at < 0) plans.push({ key: planKey, plan });
    else plans[at] = { key: planKey, plan };
    savePlans(plans);
    planned = true;
    kept = JSON.stringify(plan);
  }

  function entries(sum: Map<string, number>) {
    return sortedEntries(sum, upgrade.expItems, upgrade.materials).map(([key, num]) => {
      const ref = upgrade.materials[key];
      return { key, num, name: display(ref?.name, locale).text ?? `#${key}`, path: ref?.path ?? null, rare: ref?.rare ?? null, icon: r2Src(ref?.iconSrc) };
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
            <span class="line-clamp-3 text-xs leading-4 text-foam-200"><RubyText text={mat.name} /></span>
            <span class="mt-auto flex items-center gap-1.5 font-display text-base tabular-nums text-foam-50">{#if mat.icon}<img src={mat.icon} alt="" width="28" height="28" loading="lazy" decoding="async" class="-my-1 -ml-0.5 h-7 w-7 shrink-0 object-contain" />{/if}×{formatNumber(mat.num, locale)}</span>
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
      <span class="text-2xs text-foam-400">{levelText(levelFrom, locale)} → {levelText(levelTo, locale)} · {tf(locale, 'planner.ascensions', { n: ascensionCount })}</span>
    </div>
    {@render mats(levelList)}
    <div class="mt-3">
      <RangePair id="plan-level" label={t(locale, 'common.level')} min={1} max={maxLevel} bind:from={levelFrom} bind:to={levelTo} {...fromTo} />
    </div>
  </div>

  {#if upgrade.skills.length || upgrade.major.length || upgrade.minor.length}
  <div>
    <h3 class="mb-2 text-sm font-semibold text-foam-100"><RubyText text={t(locale, 'planner.skillMats')} /></h3>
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
    </div>
  </div>
  {/if}
  <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
    <button type="button" class="btn h-9" class:btn-done={saved} disabled={!ready} onclick={keep}><Icon name="clipboard-check" size={14} /><RubyText text={t(locale, planned ? 'planner.updatePlan' : 'planner.addToPlan')} /></button>
    <p class="text-xs text-foam-300" role="status">{saved ? t(locale, 'planner.savedToPlan') : ''}</p>
    {#if planned}<a href="/planner" class="link text-xs">{t(locale, 'planner.openPlan')}</a>{/if}
  </div>
  <p class="text-2xs leading-4 text-foam-500"><RubyText text={t(locale, kind === 'tidemark' ? 'planner.tidemarkNote' : 'planner.note')} /></p>
</div>
