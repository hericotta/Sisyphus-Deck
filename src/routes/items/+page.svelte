<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName } from '#lib/format';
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
  function knownType(type: string | null) {
    const label = itemTypeLabel(locale, type);
    return label === t(locale, 'itemType.unknown') ? '' : label;
  }
</script>

<svelte:head><title>{t(locale, 'items.title')} · {t(locale, 'site.title')}</title></svelte:head>

{#snippet tabs()}
  <a href="/items" class="tab-link" aria-current={!sourceTab ? 'page' : undefined}>{t(locale, 'items.tab.itemdb')}</a>
  <a href="/items?tab=source" class="tab-link" aria-current={sourceTab ? 'page' : undefined}>{t(locale, 'items.tab.source')}</a>
{/snippet}

<PageHeader
  domain="cargo"
  microLabel={t(locale, 'domain.cargo.micro')}
  title={t(locale, 'items.title')}
  description={t(locale, 'items.desc')}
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
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'items.search')} />
  </label>
  {#if sourceTab}
    <fieldset class="chip-group">
      <legend>{t(locale, 'items.sourceTable')}</legend>
      <div class="chip-row">
        <label class="chip-option"><input type="radio" name="table" value="" checked={!data.filters.table} /><span>{t(locale, 'common.all')}</span></label>
        {#each data.facets.tables as table}
          <label class="chip-option"><input type="radio" name="table" value={table} checked={table === data.filters.table} /><span>{table}</span></label>
        {/each}
      </div>
    </fieldset>
    <fieldset class="chip-group">
      <legend>{t(locale, 'common.sort')}</legend>
      <div class="chip-row">
        <label class="chip-option"><input type="radio" name="sort" value="id" checked={data.filters.sort === 'id'} /><span>{t(locale, 'items.sort.id')}</span></label>
        <label class="chip-option"><input type="radio" name="sort" value="name" checked={data.filters.sort === 'name'} /><span>{t(locale, 'items.sort.name')}</span></label>
        <label class="chip-option"><input type="radio" name="sort" value="table" checked={data.filters.sort === 'table'} /><span>{t(locale, 'items.sourceTable')}</span></label>
      </div>
    </fieldset>
  {:else}
    <fieldset class="chip-group">
      <legend>{t(locale, 'items.itemType')}</legend>
      <div class="chip-row">
        <label class="chip-option"><input type="radio" name="type" value="" checked={!data.filters.type} /><span>{t(locale, 'common.all')}</span></label>
        {#each data.facets.types as type}
          <label class="chip-option"><input type="radio" name="type" value={type} checked={type === data.filters.type} /><span>{itemTypeLabel(locale, type)}</span></label>
        {/each}
      </div>
    </fieldset>
    <fieldset class="chip-group">
      <legend>{t(locale, 'common.sort')}</legend>
      <div class="chip-row">
        <label class="chip-option"><input type="radio" name="sort" value="id" checked={data.filters.sort === 'id'} /><span>{t(locale, 'items.sort.id')}</span></label>
        <label class="chip-option"><input type="radio" name="sort" value="name" checked={data.filters.sort === 'name'} /><span>{t(locale, 'items.sort.name')}</span></label>
        <label class="chip-option"><input type="radio" name="sort" value="type" checked={data.filters.sort === 'type'} /><span>{t(locale, 'items.sort.type')}</span></label>
      </div>
    </fieldset>
  {/if}
</FilterBar>

{#if data.items.length}
  <h2 class="sr-only">{t(locale, 'items.title')}</h2>
  <EntityGrid density="compact">
    {#each data.items as item (item.path)}
      {#if sourceTab}
        <EntityCard
          href={item.path}
          title={display(item.names, locale).text ?? item.name}
          subtitle={knownType(item.itemType ? String(item.itemType) : null)}
          iconSrc={item.iconSrc ?? null}
          category="item"
          variant="compact"
          rarity={item.rareLevel || null}
        />
      {:else}
        {@const name = displayName(item, locale)}
        {@const description = display(item.description, locale)}
        <EntityCard
          href={item.path}
          title={name.text ?? t(locale, 'items.title')}
          subtitle={knownType(item.type)}
          iconSrc={item.iconSrc ?? null}
          category="item"
          variant="compact"
        />
      {/if}
    {/each}
  </EntityGrid>
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="package" title={t(locale, 'common.noMatch')} />
{/if}
