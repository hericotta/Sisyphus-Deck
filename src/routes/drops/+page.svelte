<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import DataTable from '#lib/components/DataTable.svelte';
  import StatCard from '#lib/components/StatCard.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let columns = $derived([
    { key: 'id', label: 'ID' },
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
  count={data.totalAll}
  countLabel={t(locale, 'common.records')}
>
  <a href="/database/Drop" class="btn btn-ghost text-xs"><Icon name="table" size={13} /> Drop</a>
  <a href="/database/DropPool" class="btn btn-ghost text-xs"><Icon name="table" size={13} /> DropPool</a>
</PageHeader>

<div class="mb-3 grid gap-2 sm:grid-cols-3">
  <StatCard label={t(locale, 'drops.pools')} value={data.totalPools} icon="layers" tone="jade" />
  <StatCard label={t(locale, 'drops.rewards')} value={data.totalRewards} icon="gift" tone="gold" />
  <StatCard label={t(locale, 'common.showing')} value={data.total} icon="list" />
</div>

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/drops"
>
  <label class="min-w-[220px] flex-1">
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'drops.search')} />
  </label>
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.status')}</span>
    <select class="select" name="state">
      <option value="">{t(locale, 'common.all')}</option>
      <option value="found" selected={data.filters.state === 'found'}>{t(locale, 'drops.found')}</option>
      <option value="missing" selected={data.filters.state === 'missing'}>{t(locale, 'drops.missing')}</option>
      <option value="stages" selected={data.filters.state === 'stages'}>{t(locale, 'drops.stageLink')}</option>
      <option value="no-pools" selected={data.filters.state === 'no-pools'}>{t(locale, 'drops.noPools')}</option>
    </select>
  </label>
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.sort')}</span>
    <select class="select" name="sort">
      <option value="id" selected={data.filters.sort === 'id'}>ID</option>
      <option value="pools" selected={data.filters.sort === 'pools'}>{t(locale, 'drops.pools')}</option>
      <option value="rewards" selected={data.filters.sort === 'rewards'}>{t(locale, 'drops.rewards')}</option>
      <option value="stages" selected={data.filters.sort === 'stages'}>{t(locale, 'drops.stages')}</option>
    </select>
  </label>
</FilterBar>

{#snippet cell(drop: any, column: { key: string })}
  {#if column.key === 'id'}
    <span class="font-mono text-2xs text-foam-500">{drop.id}</span>
  {:else if column.key === 'comment'}
    <a href={drop.path} class="link font-medium">{drop.comment ?? `Drop #${drop.id}`}</a>
    <div class="mt-0.5 max-w-[520px] truncate text-2xs text-foam-500">
      {drop.pools.map((pool: any) => pool.comment).filter(Boolean).join(' · ') || '—'}
    </div>
  {:else if column.key === 'pools'}
    <span class="chip">{drop.counts.pools}</span>
    {#if drop.pools.some((pool: any) => pool.found)}<span class="ml-1 chip chip-jade">DropPool</span>{/if}
    {#if drop.pools.some((pool: any) => !pool.found)}<span class="ml-1 chip chip-missing">{t(locale, 'common.missing')}</span>{/if}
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
      <span class="font-mono text-2xs text-foam-500">#{drop.id}</span>
      {#if drop.counts.rewards}
        <span class="chip chip-jade">{t(locale, 'common.available')}</span>
      {:else}
        <span class="chip chip-missing">{t(locale, 'common.notAvailable')}</span>
      {/if}
    </div>
    <p class="mt-1 truncate text-sm font-medium text-foam-100">{drop.comment ?? `Drop #${drop.id}`}</p>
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
  <Pagination page={data.page} totalPages={data.totalPages} from={data.from} to={data.to} total={data.total} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="gift" title={t(locale, 'common.noMatch')} />
{/if}
