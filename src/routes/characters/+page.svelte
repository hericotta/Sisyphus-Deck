<script lang="ts">
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName, rarityLabel, secondaryDisplay } from '#lib/format';
  import { buildQuery } from '#lib/pagination';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import EntityCard from '#lib/components/EntityCard.svelte';
  import EntityGrid from '#lib/components/EntityGrid.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import ActiveFilterChips from '#lib/components/ActiveFilterChips.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let sortLabels = $derived<Record<string, string>>({
    id: t(locale, 'characters.sort.id'),
    name: t(locale, 'characters.sort.name'),
    rarity: t(locale, 'characters.sort.rarity')
  });

  let activeFilters = $derived(
    [
      data.filters.q
        ? { label: t(locale, 'common.search'), value: data.filters.q, href: `${page.url.pathname}${buildQuery(page.url, { q: null, page: null })}` }
        : null,
      data.filters.rarity
        ? { label: t(locale, 'characters.rarity'), value: rarityLabel(data.filters.rarity), href: `${page.url.pathname}${buildQuery(page.url, { rarity: null, page: null })}` }
        : null,
      data.filters.sort !== 'id'
        ? { label: t(locale, 'common.sort'), value: sortLabels[data.filters.sort] ?? data.filters.sort, href: `${page.url.pathname}${buildQuery(page.url, { sort: null, page: null })}` }
        : null
    ].filter((item): item is { label: string; value: string; href: string } => Boolean(item))
  );
</script>

<svelte:head><title>{t(locale, 'characters.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader
  domain="crew"
  microLabel={t(locale, 'domain.crew.micro')}
  title={t(locale, 'characters.title')}
  description={t(locale, 'characters.desc')}
  count={data.totalAll}
  countLabel={t(locale, 'common.records')}
>
  <a href="/search?type=character" class="btn btn-ghost text-xs"><Icon name="search" size={13} /> {t(locale, 'common.search')}</a>
</PageHeader>

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/characters"
>
  <label class="min-w-[200px] flex-1">
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'characters.search')} />
  </label>
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'characters.rarity')}</span>
    <select class="select" name="rarity">
      <option value="">{t(locale, 'common.all')}</option>
      {#each data.facets.rarities as rarity}
        <option value={rarity} selected={String(rarity) === data.filters.rarity}>{rarityLabel(rarity)}</option>
      {/each}
    </select>
  </label>
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.sort')}</span>
    <select class="select" name="sort">
      <option value="id" selected={data.filters.sort === 'id'}>{t(locale, 'characters.sort.id')}</option>
      <option value="name" selected={data.filters.sort === 'name'}>{t(locale, 'characters.sort.name')}</option>
      <option value="rarity" selected={data.filters.sort === 'rarity'}>{t(locale, 'characters.sort.rarity')}</option>
    </select>
  </label>
</FilterBar>

<ActiveFilterChips filters={activeFilters} clearHref="/characters" clearLabel={t(locale, 'common.reset')} {locale} />

{#if data.items.length}
  <EntityGrid columns="roster" density="compact">
    {#each data.items as character (character.id)}
      {@const name = displayName(character, locale)}
      {@const description = display(character.description, locale)}
      {@const secondary = secondaryDisplay(character.name, locale, name.text)}
      <EntityCard
        href={character.path}
        title={name.text ?? t(locale, 'characters.title')}
        summary={description.text ?? t(locale, 'common.noData')}
        imageSrc={character.assets?.staticSrc ?? character.assets?.animatedSrc ?? null}
        imageAlt={name.text ?? ''}
        category="character"
        variant="roster"
        rarity={character.rareLevel}
        secondaryLabel={secondary?.text ?? ''}
        lang={secondary?.lang}
        meta={[
          { label: `${character.counts.skills} ${t(locale, 'characters.skills')}` },
          { label: `${character.counts.subcards} ${t(locale, 'characters.subcards')}`, tone: 'gold' },
          { label: `${character.counts.levels} ${t(locale, 'characters.levels')}` }
        ]}
      />
    {/each}
  </EntityGrid>
  <Pagination page={data.page} totalPages={data.totalPages} from={data.from} to={data.to} total={data.total} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="users" title={t(locale, 'common.noMatch')} message={t(locale, 'search.try')} />
{/if}
