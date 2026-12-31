<script lang="ts">
  import { t, tf, type Locale, type TranslationKey } from '#lib/i18n';
  import { display, formatNumber } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import ListFilter from '#lib/components/ListFilter.svelte';
  import NoMatch from '#lib/components/NoMatch.svelte';
  import ShowMore from '#lib/components/ShowMore.svelte';
  import ClampText from '#lib/components/ClampText.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { matchesQuery } from '#lib/search-text';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let life: any = $derived(data.life ?? {});

  const secs = (n: number | null, locale: Locale) => (n === null || n === undefined ? null : tf(locale, 'abyss.seconds', { n: formatNumber(n, locale) }));
  const range = (a: number | null, b: number | null, locale: Locale) =>
    a !== null && b !== null && a !== b ? `${secs(a, locale)} – ${secs(b, locale)}` : secs(b ?? a, locale);

  let query = $state('');
  const entryText = (e: any) => [display(e.name, locale).text, display(e.description, locale).text, e.name?.zh, display(e.category, locale).text, display(e.theme, locale).text].join(' ');
  const keep = (list: any[]) => list.filter((e) => matchesQuery(entryText(e), query));
  let furniture: any[] = $derived(keep(life.furniture ?? []));
  let buildings: any[] = $derived(keep(life.buildings ?? []));
  let total = $derived(['plants', 'insects', 'crops', 'pests', 'furniture', 'buildings'].reduce((n, k) => n + (life[k]?.length ?? 0), 0));

  let sections: { id: string; title: TranslationKey; list: any[] }[] = $derived(([
    { id: 'plants', title: 'life.plants', list: keep(life.plants ?? []) },
    { id: 'insects', title: 'life.insects', list: keep(life.insects ?? []) },
    { id: 'crops', title: 'life.crops', list: keep(life.crops ?? []) },
    { id: 'pests', title: 'life.pests', list: keep(life.pests ?? []) }
  ] as { id: string; title: TranslationKey; list: any[] }[]).filter((section) => section.list.length));

  // Each list shows its first entries until expanded; a search shows every match.
  const LIMIT = 9;
  let expanded = $state<Record<string, boolean>>({});
  // Phones: the entry of each list whose details are open; null once the reader closed them.
  let picked = $state<Record<string, number | null>>({});
  const cut = (id: string, list: any[]) => (expanded[id] || query ? list : list.slice(0, LIMIT));

  function stats(entry: any, locale: Locale): [string, string][] {
    const out: [string, string][] = [];
    if (entry.type === 4) {
      if (entry.seedCost !== null) out.push([t(locale, 'life.seedCost'), `${formatNumber(entry.seedCost, locale)} ${t(locale, 'life.gold')}`]);
      if (entry.regenMax !== null) out.push([t(locale, 'life.growTime'), secs(entry.regenMax, locale)!]);
      if (entry.sproutTime !== null) out.push([t(locale, 'life.sprout'), secs(entry.sproutTime, locale)!]);
      if (entry.exp !== null) out.push([t(locale, 'life.exp'), formatNumber(entry.exp, locale)]);
      if (entry.fertilizer !== null) out.push([t(locale, 'life.fertilizer'), formatNumber(entry.fertilizer, locale)]);
    } else if (entry.type === 5) {
      if (entry.maxEat !== null) out.push([t(locale, 'life.maxEat'), formatNumber(entry.maxEat, locale)]);
      if (entry.lifetime !== null) out.push([t(locale, 'life.lifetime'), secs(entry.lifetime, locale)!]);
      if (entry.speed !== null) out.push([t(locale, 'life.speed'), formatNumber(entry.speed, locale)]);
    } else {
      if (entry.regenMax !== null) out.push([t(locale, 'life.respawn'), range(entry.regenMin, entry.regenMax, locale)!]);
      if (entry.speed !== null) out.push([t(locale, 'life.speed'), formatNumber(entry.speed, locale)]);
    }
    if (entry.staminaCost !== null && entry.type !== 5) out.push([t(locale, 'life.stamina'), formatNumber(entry.staminaCost, locale)]);
    return out;
  }
</script>

<svelte:head><title>{t(locale, 'nav.life')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="comms" microLabel={t(locale, 'domain.comms.micro')} title={t(locale, 'nav.life')} description={t(locale, 'life.subtitle')} />

<SectionNav
  items={[
    ...sections.map((section) => ({ id: `life-${section.id}`, label: t(locale, section.title), count: section.list.length })),
    ...(furniture.length ? [{ id: 'life-furniture', label: t(locale, 'life.furniture'), count: furniture.length }] : []),
    ...(buildings.length ? [{ id: 'life-buildings', label: t(locale, 'life.buildings'), count: buildings.length }] : [])
  ]}
  label={t(locale, 'common.onThisPage')}
  paged={!query}
/>
<div class="mb-4">
  <ListFilter bind:value={query} placeholder={t(locale, 'life.filterPlaceholder')} shown={sections.reduce((n, s) => n + s.list.length, 0) + furniture.length + buildings.length} {total} />
</div>
{#if !sections.length && !furniture.length && !buildings.length}<NoMatch {locale} {query} onreset={() => (query = '')} />{/if}

<div class="{query ? '' : 'parts'} space-y-6">
  {#each sections as section (section.id)}
    <section id={`life-${section.id}`} class="panel anchor-target map-card p-4 sm:p-5">
      <ContourLines />
      <h2 class="section-title"><RubyText text={t(locale, section.title)} /></h2>
      {#if section.id === 'crops' && life.farmLevels?.length}
        <p class="sub-head mt-2">{t(locale, 'life.farmLevels')}</p>
        <ul class="mt-1 flex flex-wrap gap-1.5 text-xs">
          {#each life.farmLevels as level (level.level)}
            <li class="chip">{tf(locale, 'life.farmLevel', { n: level.level })}: {tf(locale, 'life.plots', { n: level.plots })}</li>
          {/each}
        </ul>
      {/if}
      <ul class="bag-list mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
        {#each cut(section.id, section.list) as entry, index (entry.id)}
          {@const open = picked[section.id] === undefined ? index === 0 : picked[section.id] === entry.id}
          <li class="tile bag-item" data-open={open || undefined}>
            <!-- Phones: a tile that opens the details under its row. -->
            <button type="button" class="bag-pick" aria-expanded={open} aria-controls={`life-${section.id}-${entry.id}`} onclick={() => (picked[section.id] = open ? null : entry.id)}>
              <Portrait src={entry.iconSrc} icon="package" size={48} />
              <span><RubyText text={display(entry.name, locale).text} /></span>
            </button>
            <div id={`life-${section.id}-${entry.id}`} class="bag-body">
            <p class="flex items-center gap-2.5 font-medium text-foam-100"><span class="max-sm:hidden"><Portrait src={entry.iconSrc} icon="package" size={48} /></span><RubyText text={display(entry.name, locale).text} /></p>
            {#if display(entry.description, locale).text}<ClampText text={display(entry.description, locale).text?.trim() ?? ''} lines={2} {locale} class="mt-1 text-xs leading-5 text-foam-400" />{/if}
            <dl class="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-2xs">
              {#each stats(entry, locale) as [label, value] (label)}
                <dt class="text-foam-500">{label}</dt><dd class="text-right text-foam-200">{value}</dd>
              {/each}
            </dl>
            </div>
          </li>
        {/each}
      </ul>
      {#if !query}<ShowMore bind:expanded={() => expanded[section.id] ?? false, (v) => (expanded[section.id] = v)} total={section.list.length} limit={LIMIT} {locale} />{/if}
    </section>
  {/each}

  {#if furniture.length}
    <section id="life-furniture" class="panel anchor-target map-card p-4 sm:p-5">
      <ContourLines />
      <h2 class="section-title">{t(locale, 'life.furniture')}</h2>
      <ul class="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
        {#each cut('furniture', furniture) as item (item.id)}
          <li class="tile">
            <div class="flex flex-wrap items-center gap-1.5">
              <Portrait src={item.iconSrc} icon="package" size={48} />
              <span class="font-medium text-foam-100"><RubyText text={display(item.name, locale).text} /></span>
              {#if item.category}<span class="chip text-2xs"><RubyText text={display(item.category, locale).text} /></span>{/if}
              {#if item.theme}<span class="chip chip-gold text-2xs"><RubyText text={display(item.theme, locale).text} /></span>{/if}
            </div>
            {#if display(item.description, locale).text}<ClampText text={display(item.description, locale).text ?? ''} lines={2} {locale} class="mt-1 text-xs leading-5 text-foam-400" />{/if}
            {#if item.size}<p class="mt-2 text-2xs text-foam-500">{t(locale, 'life.size')}: {item.size[0]} × {item.size[1]}</p>{/if}
          </li>
        {/each}
      </ul>
      {#if !query}<ShowMore bind:expanded={() => expanded.furniture ?? false, (v) => (expanded.furniture = v)} total={furniture.length} limit={LIMIT} {locale} />{/if}
    </section>
  {/if}

  {#if buildings.length}
    <section id="life-buildings" class="panel anchor-target map-card p-4 sm:p-5">
      <ContourLines />
      <h2 class="section-title">{t(locale, 'life.buildings')}</h2>
      <ul class="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
        {#each buildings as building (building.id)}
          <li class="tile flex items-center gap-3">
            {#if r2Src(building.iconSrc)}<span class="glyph-plate size-14"><img src={building.iconSrc} alt="" width="48" height="48" loading="lazy" decoding="async" /></span>{/if}
            <div class="min-w-0">
              <p class="font-medium text-foam-100"><RubyText text={display(building.name, locale).text} /></p>
              {#if display(building.description, locale).text}<p class="mt-0.5 text-xs leading-5 text-foam-400"><RubyText text={display(building.description, locale).text} /></p>{/if}
            </div>
          </li>
        {/each}
      </ul>
    </section>
  {/if}
</div>
