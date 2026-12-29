<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber } from '#lib/format';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let pl = $derived(data.playerLevel ?? { levels: [] });
  const text = (value: any) => display(value, locale).text;
  let title = $derived(t(locale, 'nav.playerLevel'));
  let from = $state(1);
  let to = $state(100);
  let maxLevel = $derived(pl.levels.length || 100);
  // EXP from level `from` to level `to`: the rows from..to-1 hold the EXP to reach the next level.
  let expNeeded = $derived(pl.levels.filter((row: any) => row.level >= from && row.level < to).reduce((sum: number, row: any) => sum + (row.exp ?? 0), 0));
  // Reaching a level gives the Vigor of the row before it.
  let vigor = $derived(pl.levels.filter((row: any) => row.level >= from && row.level < to).reduce((sum: number, row: any) => sum + (row.staminaReward ?? 0), 0));
  // The page of a feature, by its row in the game's feature table.
  const FEATURE_PAGE: Record<number, string> = { 1: '/cabin-live', 3: '/tasks', 5: '/shops', 7: '/phone', 10: '/expedition', 13: '/achievements', 21: '/resource-dungeons', 22: '/abyss' };
  // The table shows 20 levels at a time; without scripts and on paper it is whole.
  const STEP = 20;
  let shownFrom = $state(1);
  let ranges = $derived(Array.from({ length: Math.ceil(maxLevel / STEP) }, (_, i) => ({ from: i * STEP + 1, to: Math.min((i + 1) * STEP, maxLevel) })));
  let staminaName = $derived(text(pl.stamina) ?? '');
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="systems" microLabel={t(locale, 'domain.systems.micro')} {title} description={tf(locale, 'pl.subtitle', { stamina: staminaName })} />

<div class="space-y-6">
  <section class="panel map-card p-4 sm:p-5">
    <ContourLines />
    <h2 class="section-title mb-3">{t(locale, 'pl.calc')}</h2>
    <div class="flex flex-wrap items-end gap-3 text-sm">
      <label class="flex flex-col gap-1 text-xs text-foam-400">{t(locale, 'pl.from')}<input type="number" class="input h-9 w-24" min="1" max={maxLevel} bind:value={from} /></label>
      <label class="flex flex-col gap-1 text-xs text-foam-400">{t(locale, 'pl.to')}<input type="number" class="input h-9 w-24" min="1" max={maxLevel} bind:value={to} /></label>
      <span class="chevrons flex h-9 items-center text-lg"></span>
      <p class="result">{t(locale, 'pl.expNeeded')}<span>{formatNumber(expNeeded, locale)}</span></p>
      <p class="result">{tf(locale, 'pl.reward', { stamina: staminaName })}<span>+{formatNumber(vigor, locale)}</span></p>
    </div>
    <p class="mt-2 text-xs text-foam-500">{tf(locale, 'pl.total', { n: formatNumber(pl.totalExp ?? 0, locale) })}</p>
  </section>

  <section>
    <h2 class="section-title mb-3">{t(locale, 'pl.unlocks')}</h2>
    <ul class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
      {#each pl.unlocks ?? [] as entry (entry.id)}
        <li class="tile flex items-center justify-between gap-3 text-sm">
          {#if FEATURE_PAGE[entry.id]}<a href={FEATURE_PAGE[entry.id]} class="tap-room min-w-0 font-medium text-foam-100 hover:text-crimson-300"><RubyText text={text(entry.name)} /></a>
          {:else}<span class="min-w-0 font-medium text-foam-100"><RubyText text={text(entry.name)} /></span>{/if}
          {#if entry.stage}<a href={entry.stage.path} class="chip stage-stub font-medium">{tf(locale, 'pl.afterStage', { stage: entry.stage.index })}</a>
          {:else}<span class="chip shrink-0">{tf(locale, 'pl.atLevel', { n: entry.level })}</span>{/if}
        </li>
      {/each}
    </ul>
  </section>

  <section>
    <h2 class="section-title mb-3">{t(locale, 'pl.table')}</h2>
    <div class="floor-picker max-w-5xl" role="group" aria-label={t(locale, 'pl.table')}>
      {#each ranges as range (range.from)}
        <button type="button" aria-pressed={range.from === shownFrom} aria-label={`${t(locale, 'pl.level')} ${range.from}–${range.to}`} onclick={() => (shownFrom = range.from)}>{range.from}–{range.to}</button>
      {/each}
    </div>
    <div class="panel max-w-5xl overflow-x-auto p-0">
      <table class="w-full text-sm tabular-nums">
        <thead class="tear-head text-2xs uppercase tracking-wide text-foam-400">
          <tr class="align-bottom">
            <th class="p-2.5 text-left">{t(locale, 'pl.level')}</th>
            <th class="p-2.5 text-right">{t(locale, 'pl.exp')}</th>
            <th class="p-2.5 text-right">{tf(locale, 'pl.maxStamina', { stamina: staminaName })}</th>
            <th class="p-2.5 text-right">{tf(locale, 'pl.reward', { stamina: staminaName })}</th>
          </tr>
        </thead>
        <tbody>
          {#each pl.levels as row (row.level)}
            <tr class="border-b border-hull-700/40 last:border-0 {row.level % 10 === 0 ? 'bg-hull-900/40' : ''}" class:other={row.level < shownFrom || row.level >= shownFrom + STEP}>
              <td class="p-2.5 text-foam-100">{row.level}</td>
              <td class="p-2.5 text-right text-foam-300">{row.exp != null ? formatNumber(row.exp, locale) : '—'}</td>
              <td class="p-2.5 text-right text-foam-300">{row.maxStamina ?? '—'}</td>
              <td class="p-2.5 text-right text-foam-300">{row.exp != null && row.staminaReward ? `+${row.staminaReward}` : '—'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="mt-2 text-xs text-foam-500">{t(locale, 'pl.note')}</p>
  </section>
</div>

<style>
  @media screen and (scripting: enabled) {
    .other {
      display: none;
    }
  }
  .floor-picker > button {
    max-width: 8rem;
  }
  @media (width < 40rem) {
    .floor-picker > button {
      max-width: none;
      font-size: 0.6875rem;
    }
  }
  /* A label over its value, in line with the two fields. The value has a box of fixed size, for
     the late font of the numerals. */
  .result {
    display: grid;
    gap: 0.25rem;
    min-width: 7.25rem;
    font-size: 0.6875rem;
    color: var(--color-foam-400);
  }
  .result > span {
    display: flex;
    align-items: center;
    height: 2.25rem;
    contain: size;
    font: 400 1.5rem/1 var(--font-num);
    letter-spacing: -0.02em;
    color: var(--color-foam-100);
  }
</style>
