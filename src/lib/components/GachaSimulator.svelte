<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { onMount } from 'svelte';
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber, numberFormat, rarityLabel } from '#lib/format';
  import { freshState, parseRun, pullOnce, rulesOf, type SimPull, type SimState } from '#lib/gacha-sim';
  import Icon from './Icon.svelte';
  import GachaBannerSelect from './GachaBannerSelect.svelte';
  import Portrait from './Portrait.svelte';

  let {
    banners,
    test2,
    odds,
    locale,
    onuse
  }: {
    banners: any[];
    test2: any[];
    odds: any[];
    locale: Locale;
    /** Takes the count of a banner over into the calculator. */
    onuse: (count: { bannerId: number; pity: number; guaranteed: boolean }) => void;
  } = $props();

  type Run = { state: SimState; total: number; four: number; latest: (SimPull<any> & { key: number })[]; fives: (SimPull<any> & { key: number })[] };
  const newRun = (): Run => ({ state: freshState(), total: 0, four: 0, latest: [], fives: [] });

  // Only banners whose 4★ chance the game states.
  let options = $derived(
    [...banners, ...test2]
      .map((banner: any) => ({ banner, curve: odds.find((curve: any) => curve.banners.some((b: any) => b.id === banner.id)) }))
      .filter((option: any) => option.curve && option.banner.rate4)
      .map(({ banner, curve }: any) => ({ banner, curve, rules: rulesOf<any>(banner, curve.pulls.map((row: any) => row.chance)) }))
  );
  let bannerId = $state<number | null>((() => options[0]?.banner.id ?? null)());
  let current = $derived(options.find((option: any) => option.banner.id === bannerId) ?? options[0] ?? null);

  // Every banner counts for itself, except those the game lets share their pity (shareCount);
  // changing the chosen character keeps the count.
  let runs = $state<Record<number, Run>>({});
  let chosen = $state<Record<number, number>>({});
  let run = $derived(current ? (runs[current.banner.id] ?? newRun()) : newRun());
  let chosenId = $derived(current ? (chosen[current.banner.id] ?? current.rules.featured[0]?.id ?? null) : null);

  const nameOf = (member: any) => display(member.name, locale).text ?? `#${member.id}`;
  let keyName = $derived(display(current?.banner.costItem?.name, locale).text ?? '');
  let perPull = $derived(current?.banner.costItem?.num ?? 1);
  const pct = (value: number, digits = 2) => `${numberFormat(locale, digits, digits).format(value * 100)}%`;
  let average = $derived(run.fives.length ? run.fives.reduce((sum, pull) => sum + pull.at, 0) / run.fives.length : null);

  // Kept in this browser, so a reload does not lose a long run.
  const STORAGE_KEY = 'gacha-sim.v1';
  let loaded = $state(false);
  onMount(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
      for (const { banner, curve, rules } of options) {
        const members = new Map<number, any>([...rules.featured, ...rules.pools[5]].map((member: any) => [member.id, member]));
        const found = parseRun(saved?.runs?.[banner.id], curve.hard, banner.pity4 ?? 10);
        if (found?.fives.every((five) => members.has(five.id))) {
          runs[banner.id] = { ...found, latest: [], fives: found.fives.map(({ id, up, at, key }) => ({ member: members.get(id), rare: 5, up, at, key })) };
        }
        const pick = saved?.chosen?.[banner.id];
        if (banner.featured.some((member: any) => member.id === pick)) chosen[banner.id] = pick;
      }
      if (options.some((option: any) => option.banner.id === saved?.banner)) bannerId = saved.banner;
    } catch {
      /* blocked or damaged: start afresh */
    }
    loaded = true;
  });
  $effect(() => {
    if (!loaded) return;
    const kept = Object.fromEntries(
      Object.entries(runs).filter(([, { state, total }]) => total || state.since5 || state.guaranteed).map(([id, { state, total, four, fives }]) => [id, { state, total, four, fives: fives.map(({ member, up, at, key }) => ({ id: member.id, up, at, key })) }])
    );
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ banner: bannerId, chosen, runs: kept }));
    } catch {
      /* storage full or blocked: the runs just aren't kept */
    }
  });

  /** Hands the count to the next 5★ on to the banners that share it: the pulls and the sure UP. */
  function shareCount(banner: any, { since5, guaranteed }: SimState) {
    for (const { banner: other } of options) {
      if (!banner.pityGroup || other.pityGroup !== banner.pityGroup || other.id === banner.id) continue;
      const theirs = runs[other.id] ?? newRun();
      runs[other.id] = { ...theirs, state: { ...theirs.state, since5, guaranteed } };
    }
  }

  const SHOWN = 10;
  /** Makes `times` pulls, or with null as many as it takes to get a 5★. */
  function pull(times: number | null) {
    if (!current) return;
    const { banner, rules } = current;
    const state = { ...run.state };
    const made: Run['latest'] = [];
    do made.push({ ...pullOnce<any>(rules, state, chosenId), key: run.total + made.length + 1 });
    while (times === null ? made.at(-1)!.rare !== 5 : made.length < times);
    runs[banner.id] = {
      state,
      total: run.total + made.length,
      four: run.four + made.filter((entry) => entry.rare === 4).length,
      latest: made.slice(-SHOWN),
      fives: [...made.filter((entry) => entry.rare === 5).reverse(), ...run.fives]
    };
    shareCount(banner, state);
  }
  function reset() {
    if (!current) return;
    runs[current.banner.id] = newRun();
    shareCount(current.banner, freshState());
  }
</script>

{#if current}
  <div class="panel p-4 sm:p-5">
    <div class="flex flex-wrap items-end gap-3">
      <label class="flex min-w-[min(12rem,100%)] flex-1 flex-col gap-1 text-xs text-foam-400 sm:max-w-72">
        {t(locale, 'gcalc.banner')}
        <GachaBannerSelect {options} {test2} {locale} bind:value={bannerId} />
      </label>
      {#if current.banner.featured.length}
        <fieldset class="m-0 min-w-0 border-0 p-0">
          <legend class="mb-1 p-0 text-xs text-foam-400">{t(locale, 'gsim.featured')}</legend>
          <div class="chip-row">
            {#each current.banner.featured as member (member.id)}
              <label class="chip-option">
                <input type="radio" name="gsim-featured" value={member.id} checked={member.id === chosenId} onchange={() => (chosen[current.banner.id] = member.id)} />
                <span><RubyText text={nameOf(member)} /></span>
              </label>
            {/each}
          </div>
        </fieldset>
      {:else if current.banner.upRate}
        {@const up = current.rules.featured[0]}
        <p class="m-0 text-xs text-foam-400">
          <span class="mb-1 block"><RubyText text={tf(locale, 'gacha.upShare', { rare: 5, rate: pct(current.banner.upRate, 0) })} /></span>
          <a href={up.path} class="reward-chip py-1 pl-1 hover:border-crimson-500/50 hover:text-crimson-300">
            <Portrait src={up.image} size={26} rarity={5} icon={up.path.startsWith('/tidemarks') ? 'cards' : 'users'} />
            <RubyText text={nameOf(up)} />
          </a>
        </p>
      {/if}
      <div class="flex flex-wrap items-center gap-2 sm:ml-auto">
        <button type="button" class="btn" onclick={() => pull(1)}>{tf(locale, 'gsim.pull', { n: 1 })}</button>
        <button type="button" class="btn btn-primary" onclick={() => pull(10)}>{tf(locale, 'gsim.pull', { n: 10 })}</button>
        <button type="button" class="btn btn-ghost" onclick={() => pull(null)}><RubyText text={t(locale, 'gsim.untilFive')} /></button>
      </div>
    </div>

    <p class="sr-only" aria-live="polite">{run.total ? tf(locale, 'gsim.status', { n: run.total, five: run.fives.length, four: run.four }) : ''}</p>

    <div class="mt-4 border-t border-hull-700/50 pt-4">
      {#if run.latest.length}
        <ul class="sim-results" aria-label={t(locale, 'gsim.latest')}>
          {#each run.latest as entry, index (entry.key)}
            <li class="sim-card" style="--delay:{index * 45}ms">
              <a href={entry.member.path} title={`${nameOf(entry.member)} · ${rarityLabel(entry.member.rare, locale)}`}>
                <span class="relative block w-fit">
                  <Portrait src={entry.member.image} size={64} rarity={entry.member.rare} icon={entry.member.path.startsWith('/tidemarks') ? 'cards' : 'users'} />
                  {#if entry.up}<span class="sim-up">{t(locale, 'gsim.up')}</span>{/if}
                </span>
                <span class="sim-name"><RubyText text={nameOf(entry.member)} /></span>
              </a>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="flex items-center gap-2 py-6 text-sm text-foam-400"><Icon name="star" size={16} className="shrink-0 text-brass-300" /><RubyText text={t(locale, run.total ? 'gsim.continued' : 'gsim.empty')} /></p>
      {/if}
    </div>

    <dl class="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-hull-700/50 pt-4 text-sm sm:grid-cols-3 lg:grid-cols-5">
      <div><dt class="text-2xs text-foam-500">{t(locale, 'gsim.total')}</dt><dd class="tabular-nums text-foam-100">{formatNumber(run.total, locale)}</dd></div>
      <div><dt class="text-2xs text-foam-500">{t(locale, 'gsim.spent')}</dt><dd class="tabular-nums text-foam-100">{formatNumber(run.total * perPull, locale)} × {keyName}</dd></div>
      <div><dt class="text-2xs text-foam-500"><RubyText text={t(locale, 'gsim.pity')} /></dt><dd class="tabular-nums text-foam-100">{run.state.since5} / {current.curve.hard}{#if current.banner.sharedWith}<span class="block text-xs text-foam-400"><RubyText text={tf(locale, 'gacha.sharedPity', { name: display(current.banner.sharedWith, locale).text ?? '' })} /></span>{/if}</dd></div>
      <div><dt class="text-2xs text-foam-500"><RubyText text={t(locale, 'gsim.average')} /></dt><dd class="tabular-nums text-foam-100">{average === null ? '—' : numberFormat(locale, 1, 1).format(average)}</dd></div>
      <div><dt class="text-2xs text-foam-500"><RubyText text={t(locale, 'gsim.rate')} /></dt><dd class="tabular-nums text-foam-100">{run.total ? pct(run.fives.length / run.total) : '—'} <span class="text-xs text-foam-400">{tf(locale, 'gsim.rateOf', { p: pct(current.curve.rate) })}</span></dd></div>
    </dl>

    <div class="mt-4">
      <p class="flex flex-wrap items-center gap-2 text-xs font-semibold text-foam-300">
        <RubyText text={t(locale, 'gsim.history')} /> ({run.fives.length})
        {#if run.state.guaranteed}<span class="chip chip-gold"><RubyText text={t(locale, 'gsim.sure')} /></span>{/if}
      </p>
      {#if run.fives.length}
        <ul class="mt-2 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
          {#each run.fives as entry (entry.key)}
            <li>
              <span class="reward-chip py-1 pl-1">
                <Portrait src={entry.member.image} size={26} rarity={5} />
                <RubyText text={nameOf(entry.member)} />
                {#if entry.up}<span class="font-semibold text-brass-300">{t(locale, 'gsim.up')}</span>{/if}
                <span class="tabular-nums text-foam-400">{tf(locale, 'gsim.at', { n: entry.at })}</span>
              </span>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="mt-1 text-xs text-foam-500">{t(locale, 'gsim.none')}</p>
      {/if}
    </div>

    <div class="mt-4 flex flex-wrap items-start justify-between gap-3">
      <p class="max-w-3xl flex-1 basis-64 text-2xs leading-4 text-foam-500"><RubyText text={t(locale, 'gsim.note')} /></p>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn" disabled={!run.total && !run.state.since5 && !run.state.guaranteed} onclick={() => onuse({ bannerId: current.banner.id, pity: run.state.since5, guaranteed: run.state.guaranteed })}>{t(locale, 'gsim.use')}</button>
        <button type="button" class="btn btn-ghost" disabled={!run.total && !run.state.since5 && !run.state.guaranteed} onclick={reset}>{t(locale, 'gsim.reset')}</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .sim-results {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.75rem 0.5rem;
  }
  @media (min-width: 1024px) {
    .sim-results {
      grid-template-columns: repeat(10, minmax(0, 1fr));
    }
  }
  @media (max-width: 639px) {
    .sim-card :global(.portrait) {
      --size: 50px !important;
    }
  }
  .sim-card a {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.375rem;
    text-align: center;
  }
  .sim-name {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    font-size: 0.6875rem;
    line-height: 1.3;
    overflow-wrap: anywhere;
    color: var(--color-foam-200);
  }
  .sim-card a:hover .sim-name {
    color: var(--color-brass-300);
  }
  .sim-up {
    position: absolute;
    top: -0.25rem;
    right: -0.5rem;
    border-radius: 0.25rem;
    background: var(--color-crimson-500);
    padding: 0 0.3rem;
    font-size: 0.625rem;
    font-weight: 700;
    line-height: 1.5;
    color: #fff;
  }
  @media (prefers-reduced-motion: no-preference) {
    .sim-card {
      animation: sim-in 260ms ease-out var(--delay) backwards;
    }
    @keyframes sim-in {
      from {
        opacity: 0;
        transform: translateY(8px) scale(0.94);
      }
    }
  }
</style>
