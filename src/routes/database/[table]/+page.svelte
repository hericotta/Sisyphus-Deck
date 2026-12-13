<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { formatBytes, formatNumber, shortJson } from '#lib/format';
  import { TABLE_FAMILIES, tableFamily } from '#lib/domain';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import DataTable from '#lib/components/DataTable.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let familyId = $derived(tableFamily(data.table.name));
  let familyLabel = $derived(
    t(locale, TABLE_FAMILIES.find((family) => family.id === familyId)?.labelKey ?? 'database.family.other')
  );
  let columns = $derived([{ key: '#', label: '#' }, ...data.fields.map((field: string) => ({ key: field, label: field }))]);

  function cellText(value: any): string {
    if (value === null || value === undefined) return '—';
    if (typeof value === 'object') return shortJson(value, 220);
    return String(value);
  }
</script>

<svelte:head><title>{data.table.name} · {t(locale, 'database.title')}</title></svelte:head>

<nav class="mb-2 flex flex-wrap items-center gap-1.5 text-2xs text-foam-500" aria-label={t(locale, 'nav.breadcrumb')}>
  <a href="/database" class="transition-colors hover:text-foam-200">{t(locale, 'database.title')}</a>
  <Icon name="chevron-right" size={11} />
  <a href={`/database?family=${familyId}`} class="transition-colors hover:text-foam-200">{familyLabel}</a>
  <Icon name="chevron-right" size={11} />
  <span class="text-foam-300">{data.table.name}</span>
</nav>

<PageHeader
  domain="codex"
  microLabel={t(locale, 'database.rawRows')}
  title={data.table.name}
  description={t(locale, 'database.rawNotice')}
  count={data.totalRows}
  countLabel={t(locale, 'database.records')}
>
  <a href={`/api/raw/${encodeURIComponent(data.table.name)}`} class="btn btn-ghost h-7 px-2 text-xs">
    <Icon name="file" size={12} /> JSON
  </a>
</PageHeader>

<div class="mb-3 flex flex-wrap items-center gap-1.5 text-2xs">
  <span class="chip chip-gold">{familyLabel}</span>
  <span class="chip font-mono">{data.table.file}</span>
  <span class="chip">{data.table.fields} {t(locale, 'database.fields')}</span>
  <span class="chip font-mono">sha256 {data.table.sha256.slice(0, 12)}…</span>
  <span class="chip">{formatBytes(data.table.bytes)}</span>
  {#if data.table.empty}<span class="chip chip-missing">{t(locale, 'database.empty')}</span>{/if}
  {#if data.table.duplicateIds}<span class="chip chip-ember">{data.table.duplicateIds} {t(locale, 'database.duplicateIds')}</span>{/if}
</div>

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref={`/database/${encodeURIComponent(data.table.name)}`}
>
  <label class="min-w-[240px] flex-1">
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'database.filterRows')}</span>
    <input class="input font-mono text-xs" name="q" value={data.filters.q} placeholder={t(locale, 'database.rowFilter')} />
  </label>
</FilterBar>

{#snippet cell(entry: any, column: { key: string })}
  {#if column.key === '#'}
    <span class="font-mono text-2xs text-foam-500">{entry.index + 1}</span>
  {:else}
    <span class="line-clamp-4 max-w-[320px] break-words font-mono text-2xs leading-4 text-foam-300">{cellText(entry.row[column.key])}</span>
  {/if}
{/snippet}

{#snippet mobileRow(entry: any)}
  <details class="panel-flat overflow-hidden">
    <summary class="flex cursor-pointer items-center gap-2 px-3 py-2 text-xs text-foam-300">
      <span class="font-mono text-2xs text-foam-500">#{entry.index + 1}</span>
      <span class="truncate font-mono text-2xs">{data.fields[0] ? `${data.fields[0]}: ${cellText(entry.row[data.fields[0]])}` : '—'}</span>
    </summary>
    <dl class="border-t border-hull-600/50 px-3 py-2">
      {#each data.fields as field}
        <div class="flex gap-3 border-b border-hull-600/30 py-1 text-2xs last:border-0">
          <dt class="w-28 shrink-0 truncate font-mono text-foam-500">{field}</dt>
          <dd class="min-w-0 break-words font-mono text-foam-300">{cellText(entry.row[field])}</dd>
        </div>
      {/each}
    </dl>
  </details>
{/snippet}

{#if data.items.length}
  <p class="mb-2 text-xs text-foam-500">
    {t(locale, 'common.showing')} {data.from}–{data.to} / {data.matchedRows} {t(locale, 'database.records')}
  </p>
  <DataTable
    {columns}
    rows={data.items}
    rowKey={(entry: any) => String(entry.index)}
    cell={cell}
    mobile={mobileRow}
    caption={`${data.table.name} · ${t(locale, 'database.rawRows')}`}
  />
  <Pagination page={data.page} totalPages={data.totalPages} from={data.from} to={data.to} total={data.matchedRows} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="table" title={t(locale, 'database.noRows')}>
    {#snippet action()}
      <a href={`/database/${encodeURIComponent(data.table.name)}`} class="btn btn-ghost text-xs">{t(locale, 'common.reset')}</a>
    {/snippet}
  </EmptyState>
{/if}
