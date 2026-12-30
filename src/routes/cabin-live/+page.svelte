<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let live = $derived(data.live ?? { cabins: [], states: [], lines: [], heroes: [] });
  const text = (value: any) => display(value, locale).text;
  let title = $derived(text(live.title) ?? t(locale, 'nav.cabinLive'));
  let cabinById = $derived(new Map(live.cabins.map((cabin: any) => [cabin.id, cabin])));
  const heroName = (hero: any) => text(hero?.name) ?? `#${hero?.id}`;

  let selected = $state<number | null>(null);
  let heroId = $derived(selected ?? live.heroes[0]?.id ?? null);
  let hero = $derived(live.heroes.find((entry: any) => entry.id === heroId) ?? null);

  // A row covers hour h of [from, to), wrapping past midnight; 0–0 is an all-day fallback.
  const allDay = (row: any) => row.from === row.to;
  const covers = (row: any, h: number) => (row.from < row.to ? h >= row.from && h < row.to : h >= row.from || h < row.to);
  // Own rows for the hour win over the shared schedule; all-day rows are only a fallback.
  function candidates(id: number, h: number) {
    const pick = (owner: number, whole: boolean) => live.states.filter((row: any) => row.hero === owner && allDay(row) === whole && (whole || covers(row, h)));
    for (const [owner, whole] of [[id, false], [0, false], [id, true], [0, true]] as const) {
      const rows = pick(owner, whole);
      if (rows.length) return rows;
    }
    return [];
  }
  // Consecutive hours with the same candidates become one block.
  let blocks = $derived.by(() => {
    if (heroId == null) return [];
    const out: { from: number; to: number; rows: any[] }[] = [];
    for (let h = 0; h < 24; h++) {
      const rows = candidates(heroId, h);
      const key = rows.map((row: any) => row.id).join(',');
      const last = out.at(-1);
      if (last && last.rows.map((row: any) => row.id).join(',') === key) last.to = h + 1;
      else out.push({ from: h, to: h + 1, rows });
    }
    return out;
  });
  const hh = (h: number) => `${String(h % 24).padStart(2, '0')}:00`;
  const share = (row: any, rows: any[]) => Math.round((row.weight / rows.reduce((sum, other) => sum + other.weight, 0)) * 100);
  const where = (row: any) => (row.cabin ? text((cabinById.get(row.cabin) as any)?.name) : null) ?? text(row.place) ?? '';

  let nowHour = $state<number | null>(null);
  $effect(() => {
    nowHour = new Date().getHours();
  });

  let ownLines = $derived(live.lines.filter((line: any) => line.hero === heroId));
  let met = $derived(live.encounters?.find((row: any) => row.hero === heroId) ?? null);
  let sharedLines = $derived(live.lines.filter((line: any) => line.hero === 0));
  const periodLabel = (period: number) => (period === 1 ? t(locale, 'cl.period.day') : period === 2 ? t(locale, 'cl.period.night') : t(locale, 'cl.period.any'));
  const lineWhere = (line: any) => (line.cabin ? text((cabinById.get(line.cabin) as any)?.name) : t(locale, 'cl.anyCabin'));
  let onWatch = $derived(live.nightWatch?.heroes?.includes(heroId) ?? false);
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="comms" microLabel={t(locale, 'domain.comms.micro')} {title} description={t(locale, 'cl.subtitle')} />

<SectionNav
  items={[
    { id: 'cl-cabins', label: t(locale, 'cl.cabins') },
    { id: 'cl-schedule', label: t(locale, 'cl.schedule') },
    { id: 'cl-lines', label: t(locale, 'cl.lines') }
  ]}
  label={t(locale, 'common.onThisPage')}
  paged
/>

{#snippet picker(className: string)}
  <div class="{className} grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-1.5" role="group" aria-label={t(locale, 'cl.pickHero')}>
    {#each live.heroes as entry (entry.id)}
      <button type="button" class="pick-tile" aria-pressed={entry.id === heroId} onclick={() => (selected = entry.id)}>
        <Portrait src={entry.iconSrc} size={48} />
        <span class="w-full truncate text-center text-2xs"><RubyText text={heroName(entry)} /></span>
        {#if entry.own}<span class="pick-tile-dot" title={t(locale, 'cl.ownSchedule')} aria-hidden="true"></span>{/if}
      </button>
    {/each}
  </div>
{/snippet}

<div class="parts space-y-6">
  <section id="cl-cabins" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'cl.cabins')}</h2>
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
      {#each live.cabins as cabin (cabin.id)}
        <div class="panel map-card p-4">
          <ContourLines />
          {#if r2Src(cabin.artSrc)}
            <div class="cabin-scene">
              <img class="card-scene" src={r2Src(cabin.artSrc)} alt="" width="1600" height="675" loading="lazy" decoding="async" />
              {#if r2Src(cabin.nightSrc)}<img class="card-scene cabin-night" src={r2Src(cabin.nightSrc)} alt="" width="1600" height="675" loading="lazy" decoding="async" />{/if}
            </div>
          {/if}
          <p class="flex items-center justify-between gap-2">
            <span class="news-tag"><RubyText text={cabin.plate} /></span>
            {#if text(cabin.deck)}<span class="chip text-2xs"><RubyText text={text(cabin.deck)} /></span>{/if}
          </p>
          <p class="mt-1 font-display text-base text-foam-100"><RubyText text={text(cabin.name)} /></p>
          {#if text(cabin.description)}<p class="mt-1 text-xs leading-5 text-foam-400"><RubyText text={text(cabin.description)} /></p>{/if}
        </div>
      {/each}
    </div>
    {#if live.areas?.length}
      <h3 class="sub-head mb-2 mt-4">{t(locale, 'cl.areas')}</h3>
      <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {#each live.areas as area (area.id)}
          {@const [floor, place] = (text(area.name) ?? '').split(/ · |・/)}
          <li class="tile">
            {#if place}<p class="text-2xs text-foam-500"><RubyText text={floor} /></p>{/if}
            <p class="font-display text-base text-foam-100"><RubyText text={place ?? floor} /></p>
            {#if text(area.description)}<p class="mt-1 text-xs leading-5 text-foam-400"><RubyText text={text(area.description)} /></p>{/if}
          </li>
        {/each}
      </ul>
    {/if}
    {#if live.outside?.length}
      <h3 class="sub-head mb-2 mt-4">{t(locale, 'cl.outside')}</h3>
      <ul class="grid gap-3 sm:grid-cols-3">
        {#each live.outside as place (place.id)}
          <li class="tile">
            <p class="font-display text-base text-foam-100"><RubyText text={text(place.name)} /></p>
            <p class="mt-1 text-xs leading-5 text-foam-400"><RubyText text={text(place.description)} /></p>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <section id="cl-schedule" class="anchor-target">
    <h2 class="section-title mb-1">{t(locale, 'cl.schedule')}</h2>
    <p class="mb-3 text-xs text-foam-400">{t(locale, 'cl.scheduleDesc')}</p>
    {@render picker('mb-3')}
    {#if hero}
      <div class="panel p-0">
        <div class="flex flex-wrap items-center gap-2.5 border-b border-hull-600/60 p-3">
          <Portrait src={hero.iconSrc} size={36} />
          <a href={hero.path} class="font-display text-base text-foam-100 hover:text-crimson-300"><RubyText text={heroName(hero)} /></a>
          <span class="text-xs text-foam-500">{hero.own ? t(locale, 'cl.ownSchedule') : t(locale, 'cl.sharedSchedule')}</span>
        </div>
        <ol>
          {#each blocks as block (block.from)}
            {@const isNow = nowHour != null && nowHour >= block.from && nowHour < block.to}
            <li class="grid gap-2 border-b border-hull-700/40 p-3 last:border-0 sm:grid-cols-[8rem_1fr] {isNow ? 'bg-brass-500/10' : ''}">
              <p class="text-sm tabular-nums text-foam-200">
                {hh(block.from)}–{hh(block.to)}
                {#if isNow}<span class="chip chip-gold ml-1 text-2xs">{t(locale, 'cl.now')}</span>{/if}
              </p>
              <ul class="space-y-1">
                {#each block.rows as row (row.id)}
                  <li class="flex flex-wrap items-baseline gap-x-2 text-sm">
                    <span class="text-foam-100"><RubyText text={text(row.doing)} /></span>
                    <span class="text-xs text-foam-400">· <RubyText text={where(row) || t(locale, 'cl.offShip')} /></span>
                    {#if block.rows.length > 1}<span class="text-2xs tabular-nums text-foam-500">{share(row, block.rows)}%</span>{/if}
                  </li>
                {/each}
              </ul>
            </li>
          {/each}
        </ol>
      </div>
      {#if onWatch && live.nightWatch}
        <p class="mt-2 flex items-center gap-1.5 text-xs text-foam-400">
          <Icon name="clock" size={12} />
          <RubyText text={tf(locale, 'cl.nightWatch', { from: hh(live.nightWatch.from), to: hh(live.nightWatch.to), place: text((cabinById.get(live.nightWatch.cabin) as any)?.name) ?? '', doing: text(live.nightWatch.doing) ?? '' })} />
        </p>
      {/if}
    {/if}
    <p class="mt-2 text-xs text-foam-500"><RubyText text={t(locale, 'cl.scheduleNote')} /></p>
  </section>

  <section id="cl-lines" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'cl.lines')}{#if hero}{' · '}<RubyText text={heroName(hero)} />{/if}</h2>
    <!-- Phones show this section without the one above, so the choice comes along. -->
    {@render picker('mb-3 sm:hidden')}
    {#snippet lineList(lines: any[])}
      <ul class="divide-y divide-hull-700/40">
        {#each lines as line (line.id)}
          <li class="grid gap-1 p-3 sm:grid-cols-[11rem_1fr]">
            <p class="text-2xs text-foam-500"><RubyText text={lineWhere(line)} /> · <RubyText text={periodLabel(line.period)} />{#if line.level}{' · '}{tf(locale, 'characters.affinityLevel', { level: line.level })}{/if}</p>
            <p class="text-sm leading-6 text-foam-200"><RubyText text={text(line.text)} /></p>
          </li>
        {/each}
      </ul>
    {/snippet}
    {#if met || ownLines.length}
      <div class="panel p-0">
        {#if met}
          <ul class="divide-y divide-hull-700/40 {ownLines.length ? 'border-b border-hull-700/40' : ''}">
            {#each met.lines as line, index (index)}
              <li class="grid gap-1 p-3 sm:grid-cols-[11rem_1fr]">
                <p class="text-2xs text-foam-500">{t(locale, 'cl.meet')}</p>
                <p class="text-sm leading-6 text-foam-200"><RubyText text={text(line)} /></p>
              </li>
            {/each}
          </ul>
        {/if}
        {#if ownLines.length}{@render lineList(ownLines)}{/if}
      </div>
    {:else}
      <p class="panel p-4 text-sm text-foam-400">{t(locale, 'cl.noOwnLines')}</p>
    {/if}
    {#if sharedLines.length}
      <details class="fold panel mt-3 p-0">
        <summary class="cursor-pointer p-3 text-sm text-foam-200">{tf(locale, 'cl.sharedLines', { n: sharedLines.length })}</summary>
        <div class="border-t border-hull-600/60">{@render lineList(sharedLines)}</div>
      </details>
    {/if}
  </section>
</div>
