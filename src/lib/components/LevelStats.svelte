<script lang="ts">
  /** Level slider over the stats at that level; the table button opens every level. */
  import type { Snippet } from 'svelte';
  import { t, type Locale } from '#lib/i18n';
  import { rangeFill } from '#lib/format';
  import StatList, { type StatItem } from './StatList.svelte';
  import StatTables, { type StatTab } from './StatTables.svelte';

  let {
    level = $bindable(1),
    max,
    items,
    tabs,
    table,
    locale
  }: {
    level?: number;
    max: number;
    /** Stats at the chosen level. */
    items: StatItem[];
    tabs: StatTab[];
    /** The full table of a tab. */
    table: Snippet<[string]>;
    locale: Locale;
  } = $props();
</script>

<div class="flex items-center justify-between gap-2 border-b border-hull-600/50 pb-2">
  <h2 class="font-display text-lg text-foam-100">{t(locale, 'common.level')}</h2>
  <div class="flex items-center gap-1.5">
    <span class="chip chip-ember tabular-nums">{level}</span>
    <StatTables {tabs} label={t(locale, 'characters.statTables')} {locale} content={table} />
  </div>
</div>
{#if max > 1}
  <input
    type="range"
    class="range mt-4"
    min={1}
    {max}
    style:--fill={rangeFill(level, 1, max)}
    bind:value={level}
    aria-label={t(locale, 'characters.levelPicker')}
  />
  <div class="range-scale mb-3 mt-1"><span>1</span><span>{max}</span></div>
{/if}
<StatList {items} className={max > 1 ? '' : 'mt-3'} />
