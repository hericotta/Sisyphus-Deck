<script lang="ts">
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import { formatBytes, formatNumber } from '#lib/format';
  import { buildQuery } from '#lib/pagination';
  import { TABLE_FAMILIES, tableFamily } from '#lib/domain';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import DataTable from '#lib/components/DataTable.svelte';
  import StatCard from '#lib/components/StatCard.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);

  function tabHref(id: string): string {
    return `/database${buildQuery(page.url, { family: id === 'all' ? null : id })}`;
  }

  function familyLabel(name: string): string {
    const id = tableFamily(name);
    const family = TABLE_FAMILIES.find((entry) => entry.id === id);
    return t(locale, family?.labelKey ?? 'database.family.other');
  }

  let columns = $derived([
    { key: 'name', label: t(locale, 'common.table') },
    { key: 'file', label: t(locale, 'common.file') },
    { key: 'records', label: t(locale, 'database.records'), align: 'right' as const },
    { key: 'fields', label: t(locale, 'database.fields'), align: 'right' as const },
    { key: 'duplicates', label: t(locale, 'database.duplicateIds') },
    { key: 'bytes', label: t(locale, 'admin.size') },
    { key: 'sha', label: 'SHA-256' }
  ]);
</script>

<svelte:head><title>{t(locale, 'database.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

{#snippet tabs()}
  <a href={tabHref('all')} class="tab-link" aria-current={data.filters.family === 'all' ? 'page' : undefined}>
    {t(locale, 'database.family.all')} <span class="font-mono text-2xs text-foam-500">{data.totalTables}</span>
  </a>
  {#each TABLE_FAMILIES as family}
    <a href={tabHref(family.id)} class="tab-link" aria-current={data.filters.family === family.id ? 'page' : undefined}>
      {t(locale, family.labelKey)} <span class="font-mono text-2xs text-foam-500">{data.familyCounts[family.id] ?? 0}</span>
    </a>
  {/each}
{/snippet}

<PageHeader
  domain="codex"
  microLabel={t(locale, 'domain.codex.micro')}
  title={t(locale, 'database.title')}
  description={t(locale, 'database.desc')}
  count={data.totalTables}
  countLabel={t(locale, 'database.tables')}
  {tabs}
/>

<div class="mb-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
  <StatCard label={t(locale, 'database.tables')} value={data.totalTables} icon="database" tone="jade" />
  <StatCard label={t(locale, 'common.records')} value={formatNumber(data.totalRecords, locale)} icon="list" />
  <StatCard label={t(locale, 'database.fields')} value={formatNumber(data.totalFields, locale)} icon="table" tone="gold" />
  <StatCard label={`${t(locale, 'database.empty')} / ${t(locale, 'database.duplicateIds')}`} value={`${data.emptyCount} / ${data.duplicateTables}`} icon="alert" tone="ember" />
</div>

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/database"
>
  <label class="min-w-[220px] flex-1">
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'database.search')} />
  </label>
  <input type="hidden" name="family" value={data.filters.family === 'all' ? '' : data.filters.family} />
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.sort')}</span>
    <select class="select" name="sort">
      <option value="name" selected={data.filters.sort === 'name'}>{t(locale, 'common.name')}</option>
      <option value="records" selected={data.filters.sort === 'records'}>{t(locale, 'database.records')}</option>
      <option value="fields" selected={data.filters.sort === 'fields'}>{t(locale, 'database.fields')}</option>
      <option value="duplicates" selected={data.filters.sort === 'duplicates'}>{t(locale, 'database.duplicateIds')}</option>
    </select>
  </label>
</FilterBar>

<p class="mb-2 flex items-center gap-1.5 text-xs text-foam-500"><Icon name="lock" size={12} /> {t(locale, 'database.immutable')} {t(locale, 'database.rawNotice')}</p>

{#snippet cell(table: any, column: { key: string })}
  {#if column.key === 'name'}
    <a href={`/database/${encodeURIComponent(table.name)}`} class="link font-medium">{table.name}</a>
    {#if table.empty}<span class="ml-1 chip chip-missing">{t(locale, 'database.empty')}</span>{/if}
    <div class="mt-0.5 max-w-[360px] truncate text-2xs text-foam-500">{table.fieldNames.slice(0, 8).join(', ') || '—'}</div>
  {:else if column.key === 'file'}
    <span class="font-mono text-2xs text-foam-400">{table.file}</span>
  {:else if column.key === 'records'}
    <span class="tabular-nums">{formatNumber(table.records, locale)}</span>
  {:else if column.key === 'fields'}
    <span class="tabular-nums">{table.fields}</span>
  {:else if column.key === 'duplicates'}
    {#if table.duplicateIds}<span class="chip chip-ember">{table.duplicateIds}</span>{:else}<span class="text-foam-500">0</span>{/if}
  {:else if column.key === 'bytes'}
    <span class="text-xs text-foam-400">{formatBytes(table.bytes)}</span>
  {:else}
    <span class="font-mono text-[9px] text-foam-500">{table.sha256.slice(0, 12)}…</span>
  {/if}
{/snippet}

{#snippet mobileRow(table: any)}
  <a href={`/database/${encodeURIComponent(table.name)}`} class="panel-flat block p-3">
    <div class="flex items-center justify-between gap-2">
      <span class="truncate text-sm font-medium text-foam-100">{table.name}</span>
      <span class="chip chip-gold shrink-0">{familyLabel(table.name)}</span>
    </div>
    <div class="mt-1 flex flex-wrap items-center gap-1.5 text-2xs text-foam-500">
      <span>{formatNumber(table.records, locale)} {t(locale, 'database.records')}</span>
      <span aria-hidden="true">·</span>
      <span>{table.fields} {t(locale, 'database.fields')}</span>
      <span aria-hidden="true">·</span>
      <span>{formatBytes(table.bytes)}</span>
      {#if table.duplicateIds}<span class="chip chip-ember">{table.duplicateIds}</span>{/if}
    </div>
  </a>
{/snippet}

{#if data.tables.length}
  <DataTable
    {columns}
    rows={data.tables}
    rowKey={(table: any) => table.name}
    cell={cell}
    mobile={mobileRow}
    caption={t(locale, 'database.title')}
  />
{:else}
  <EmptyState icon="database" title={t(locale, 'common.noMatch')} message={t(locale, 'search.try')}>
    {#snippet action()}
      <a href="/database" class="btn btn-ghost text-xs">{t(locale, 'common.reset')}</a>
    {/snippet}
  </EmptyState>
{/if}
