<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName, secondaryDisplay } from '#lib/format';
  import { itemTypeLabel } from '#lib/enum-display';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import EntityCard from '#lib/components/EntityCard.svelte';
  import EntityGrid from '#lib/components/EntityGrid.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let sourceTab = $derived(data.tab === 'source');
</script>

<svelte:head><title>{t(locale, 'items.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

{#snippet tabs()}
  <a href="/items" class="tab-link" aria-current={!sourceTab ? 'page' : undefined}>{t(locale, 'items.tab.itemdb')}</a>
  <a href="/items?tab=source" class="tab-link" aria-current={sourceTab ? 'page' : undefined}>{t(locale, 'items.tab.source')}</a>
{/snippet}

<PageHeader
  domain="cargo"
  microLabel={t(locale, 'domain.cargo.micro')}
  title={t(locale, 'items.title')}
  description={t(locale, 'items.desc')}
  count={data.totalAll}
  countLabel={sourceTab ? t(locale, 'items.tab.source') : t(locale, 'items.tab.itemdb')}
  {tabs}
/>

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref={sourceTab ? '/items?tab=source' : '/items'}
>
  <input type="hidden" name="tab" value={data.tab} />
  <label class="min-w-[200px] flex-1">
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'items.search')} />
  </label>
  {#if sourceTab}
    <label>
      <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'items.sourceTable')}</span>
      <select class="select" name="table">
        <option value="">{t(locale, 'common.all')}</option>
        {#each data.facets.tables as table}
          <option value={table} selected={table === data.filters.table}>{table}</option>
        {/each}
      </select>
    </label>
    <label>
      <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.sort')}</span>
      <select class="select" name="sort">
        <option value="id" selected={data.filters.sort === 'id'}>{t(locale, 'items.sort.id')}</option>
        <option value="name" selected={data.filters.sort === 'name'}>{t(locale, 'items.sort.name')}</option>
        <option value="table" selected={data.filters.sort === 'table'}>{t(locale, 'items.sourceTable')}</option>
      </select>
    </label>
  {:else}
    <label>
      <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'items.itemType')}</span>
      <select class="select" name="type">
        <option value="">{t(locale, 'common.all')}</option>
        {#each data.facets.types as type}
          <option value={type} selected={type === data.filters.type}>{itemTypeLabel(locale, type)}</option>
        {/each}
      </select>
    </label>
    <label>
      <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.sort')}</span>
      <select class="select" name="sort">
        <option value="id" selected={data.filters.sort === 'id'}>{t(locale, 'items.sort.id')}</option>
        <option value="name" selected={data.filters.sort === 'name'}>{t(locale, 'items.sort.name')}</option>
        <option value="type" selected={data.filters.sort === 'type'}>{t(locale, 'items.sort.type')}</option>
      </select>
    </label>
  {/if}
</FilterBar>

{#if data.items.length}
  <EntityGrid density="compact">
    {#each data.items as item (item.path)}
      {#if sourceTab}
        <EntityCard
          href={item.path}
          title={item.name}
          subtitle={itemTypeLabel(locale, item.itemType ? String(item.itemType) : null)}
          category="item"
          variant="compact"
          badge={item.rareLevel ? `${item.rareLevel}★` : ''}
          meta={[
            { label: t(locale, 'items.tab.source'), tone: 'gold' },
            ...(item.hasLocalizedName ? [{ label: t(locale, 'common.name'), tone: 'jade' as const }] : [])
          ]}
        />
      {:else}
        {@const name = displayName(item, locale)}
        {@const description = display(item.description, locale)}
        {@const secondary = secondaryDisplay(item.name, locale, name.text)}
        <EntityCard
          href={item.path}
          title={name.text ?? t(locale, 'items.title')}
          subtitle={itemTypeLabel(locale, item.type)}
          category="item"
          variant="compact"
          secondaryLabel={secondary?.text ?? ''}
          lang={secondary?.lang}
          meta={[
            { label: item.type ?? t(locale, 'items.title') },
            { label: `${item.sourceMatches.length} ${t(locale, 'items.sourceMatches')}`, tone: 'jade' }
          ]}
        />
      {/if}
    {/each}
  </EntityGrid>
  <Pagination page={data.page} totalPages={data.totalPages} from={data.from} to={data.to} total={data.total} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="package" title={t(locale, 'common.noMatch')} />
{/if}
