<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, formatNumber, rarityLabel, secondaryDisplay } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import EntityCard from '#lib/components/EntityCard.svelte';
  import EntityGrid from '#lib/components/EntityGrid.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
</script>

<svelte:head><title>{t(locale, 'tidemarks.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader
  domain="crew"
  microLabel={t(locale, 'domain.crew.micro')}
  title={t(locale, 'tidemarks.title')}
  description={t(locale, 'tidemarks.desc')}
  count={data.totalAll}
  countLabel={t(locale, 'common.records')}
/>

<FilterBar
  {locale}
  collapsible
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/tide-scars"
>
  <label class="min-w-[220px] flex-1">
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'tidemarks.search')} />
  </label>
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'tidemarks.rare')}</span>
    <select class="select" name="rare">
      <option value="">{t(locale, 'common.all')}</option>
      {#each data.facets.rares as rare}
        <option value={rare} selected={String(rare) === data.filters.rare}>{rarityLabel(rare)}</option>
      {/each}
    </select>
  </label>
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'tidemarks.linkedCharacter')}</span>
    <select class="select max-w-[220px]" name="hero">
      <option value="">{t(locale, 'common.all')}</option>
      {#each data.facets.heroes as hero}
        <option value={hero.id} selected={String(hero.id) === data.filters.hero}>{display(hero.name, locale).text ?? t(locale, 'characters.title')}</option>
      {/each}
    </select>
  </label>
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.sort')}</span>
    <select class="select" name="sort">
      <option value="id" selected={data.filters.sort === 'id'}>{t(locale, 'characters.sort.id')}</option>
      <option value="name" selected={data.filters.sort === 'name'}>{t(locale, 'common.name')}</option>
      <option value="rare" selected={data.filters.sort === 'rare'}>{t(locale, 'tidemarks.rare')}</option>
      <option value="hero" selected={data.filters.sort === 'hero'}>{t(locale, 'tidemarks.linkedCharacter')}</option>
    </select>
  </label>
</FilterBar>

{#if data.items.length}
  <EntityGrid columns="roster" density="compact">
    {#each data.items as card (card.id)}
      {@const name = display(card.name, locale)}
      {@const description = display(card.description, locale)}
      {@const secondary = secondaryDisplay(card.name, locale, name.text)}
      <EntityCard
        href={card.path}
        title={name.text ?? t(locale, 'tidemarks.title')}
        summary={description.text ?? t(locale, 'common.noData')}
        imageSrc={card.assets?.subStaticSrc ?? card.assets?.subAnimatedSrc ?? null}
        imageAlt={name.text ?? ''}
        category="tidemark"
        variant="roster"
        rarity={card.rareLevel}
        badge={rarityLabel(card.rareLevel)}
        secondaryLabel={secondary?.text ?? ''}
        lang={secondary?.lang}
        meta={[
          { label: `${formatNumber(card.counts.levels, locale)} ${t(locale, 'common.levels')}` },
          { label: `${card.counts.breaks} ${t(locale, 'tidemarks.breaks')}`, tone: 'gold' },
          { label: `${card.counts.talents} ${t(locale, 'tidemarks.talents')}` }
        ]}
      />
    {/each}
  </EntityGrid>
  <Pagination page={data.page} totalPages={data.totalPages} from={data.from} to={data.to} total={data.total} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="layers" title={t(locale, 'common.noMatch')} message={t(locale, 'search.try')} />
{/if}
