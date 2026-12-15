<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import { textOf } from '#lib/format';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import DataTable from '#lib/components/DataTable.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let columns = $derived([
    { key: 'comment', label: t(locale, 'drops.comment') },
    { key: 'pools', label: t(locale, 'drops.pools') },
    { key: 'rewards', label: t(locale, 'drops.rewards'), align: 'right' as const },
    { key: 'stages', label: t(locale, 'drops.stages') },
    { key: 'status', label: t(locale, 'common.status') }
  ]);
</script>

<svelte:head><title>{t(locale, 'drops.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader
  domain="voyage"
  microLabel={t(locale, 'domain.voyage.micro')}
  title={t(locale, 'drops.title')}
  description={t(locale, 'drops.desc')}
>
</PageHeader>

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/drops"
>
  <label class="min-w-[220px] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'drops.search')} />
  </label>
  <fieldset class="chip-group">
    <legend>{t(locale, 'common.status')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="state" value="" checked={!data.filters.state} /><span>{t(locale, 'common.all')}</span></label>
      <label class="chip-option"><input type="radio" name="state" value="found" checked={data.filters.state === 'found'} /><span>{t(locale, 'drops.found')}</span></label>
      <label class="chip-option"><input type="radio" name="state" value="missing" checked={data.filters.state === 'missing'} /><span>{t(locale, 'drops.missing')}</span></label>
      <label class="chip-option"><input type="radio" name="state" value="stages" checked={data.filters.state === 'stages'} /><span>{t(locale, 'drops.stageLink')}</span></label>
      <label class="chip-option"><input type="radio" name="state" value="no-pools" checked={data.filters.state === 'no-pools'} /><span>{t(locale, 'drops.filterNoPools')}</span></label>
    </div>
  </fieldset>
  <fieldset class="chip-group">
    <legend>{t(locale, 'common.sort')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="sort" value="id" checked={data.filters.sort === 'id'} /><span>{t(locale, 'common.defaultOrder')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="pools" checked={data.filters.sort === 'pools'} /><span>{t(locale, 'drops.pools')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="rewards" checked={data.filters.sort === 'rewards'} /><span>{t(locale, 'drops.rewards')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="stages" checked={data.filters.sort === 'stages'} /><span>{t(locale, 'drops.stages')}</span></label>
    </div>
  </fieldset>
</FilterBar>

{#snippet cell(drop: any, column: { key: string })}
  {#if column.key === 'comment'}
    <a href={drop.path} class="link font-medium">{textOf(drop.label, locale) ?? t(locale, 'drops.title')}</a>
    <div class="mt-0.5 max-w-[520px] truncate text-2xs text-foam-500">
      {drop.pools.map((pool: any) => textOf(pool.label, locale)).filter(Boolean).join(' · ') || '—'}
    </div>
  {:else if column.key === 'pools'}
    <span class="tabular-nums">{drop.counts.pools}</span>
  {:else if column.key === 'rewards'}
    <span class="tabular-nums">{drop.counts.rewards}</span>
  {:else if column.key === 'stages'}
    {#if drop.stages.length}
      <div class="flex flex-wrap gap-1">
        {#each drop.stages.slice(0, 3) as stage}
          <a href={stage.path} class="chip chip-gold hover:border-brass-400">{stage.stageIndex ?? stage.id}</a>
        {/each}
        {#if drop.stages.length > 3}<span class="text-2xs text-foam-500">+{drop.stages.length - 3}</span>{/if}
      </div>
    {:else}
      <span class="text-2xs text-foam-500">—</span>
    {/if}
  {:else}
    {#if drop.counts.rewards}
      <span class="chip chip-jade">{t(locale, 'common.available')}</span>
    {:else}
      <span class="chip chip-missing">{t(locale, 'common.notAvailable')}</span>
    {/if}
  {/if}
{/snippet}

{#snippet mobileRow(drop: any)}
  <a href={drop.path} class="panel-flat block p-3">
    <div class="flex items-center justify-between gap-2">
      <span class="truncate text-sm font-medium text-foam-100">{textOf(drop.label, locale) ?? t(locale, 'drops.title')}</span>
      {#if drop.counts.rewards}
        <span class="chip chip-jade">{t(locale, 'common.available')}</span>
      {:else}
        <span class="chip chip-missing">{t(locale, 'common.notAvailable')}</span>
      {/if}
    </div>
    <div class="mt-1 flex flex-wrap items-center gap-1.5 text-2xs text-foam-500">
      <span>{drop.counts.pools} {t(locale, 'drops.pools')}</span>
      <span aria-hidden="true">·</span>
      <span>{drop.counts.rewards} {t(locale, 'drops.rewards')}</span>
      <span aria-hidden="true">·</span>
      <span>{drop.stages.length} {t(locale, 'drops.stages')}</span>
    </div>
  </a>
{/snippet}

{#if data.items.length}
  <DataTable
    columns={columns}
    rows={data.items}
    rowKey={(drop: any) => String(drop.id)}
    cell={cell}
    mobile={mobileRow}
    caption={t(locale, 'drops.title')}
  />
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="gift" title={t(locale, 'common.noMatch')} />
{/if}
