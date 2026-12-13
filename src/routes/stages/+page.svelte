<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import EntityGrid from '#lib/components/EntityGrid.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
</script>

<svelte:head><title>{t(locale, 'stage.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader
  domain="voyage"
  microLabel={t(locale, 'domain.voyage.micro')}
  title={t(locale, 'stage.title')}
  description={t(locale, 'stage.desc')}
  count={data.totalAll}
  countLabel={t(locale, 'common.records')}
/>

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/stages"
>
  <label class="min-w-[220px] flex-1">
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'stage.search')} />
  </label>
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'stage.chapter')}</span>
    <select class="select max-w-[220px]" name="chapter">
      <option value="">{t(locale, 'common.all')}</option>
      {#each data.facets.chapters as chapter}
        <option value={chapter.id} selected={String(chapter.id) === data.filters.chapter}>
          {chapter.id} · {chapter.label || '—'}
        </option>
      {/each}
    </select>
  </label>
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.sort')}</span>
    <select class="select" name="sort">
      <option value="id" selected={data.filters.sort === 'id'}>ID</option>
      <option value="index" selected={data.filters.sort === 'index'}>{t(locale, 'stage.index')}</option>
      <option value="name" selected={data.filters.sort === 'name'}>{t(locale, 'common.name')}</option>
      <option value="monsters" selected={data.filters.sort === 'monsters'}>{t(locale, 'stage.monsters')}</option>
      <option value="drops" selected={data.filters.sort === 'drops'}>{t(locale, 'stage.drops')}</option>
    </select>
  </label>
</FilterBar>

{#if data.items.length}
  <EntityGrid columns="wide">
    {#each data.items as stage (stage.id)}
      {@const name = display(stage.name, locale)}
      {@const description = display(stage.description, locale)}
      <a href={stage.path} class="panel-flat group flex min-w-0 flex-col p-3 transition-colors hover:border-tide-500/40">
        <span class="flex items-center gap-2">
          <span class="chip chip-gold font-mono">{stage.stageIndex ?? stage.id}</span>
          {#if stage.chapter}
            <span class="chip">{t(locale, 'stage.chapter')} {stage.chapter.id}</span>
          {/if}
          <span class="ml-auto font-mono text-2xs text-foam-500">#{stage.id}</span>
        </span>
        <span class="mt-2 flex items-center gap-3">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-tide-500/30 bg-tide-500/5 text-tide-400">
            <Icon name="map" size={17} />
          </span>
          <span class="min-w-0">
            <span class="block truncate text-sm font-medium text-foam-100 transition-colors group-hover:text-tide-300">
              {name.text ?? `Stage #${stage.id}`}
            </span>
            <span class="block truncate text-2xs text-foam-500">
              {description.text ?? stage.comment ?? '—'}
            </span>
          </span>
        </span>
        <span class="mt-3 flex flex-wrap gap-1.5 border-t border-hull-600/40 pt-2 text-2xs">
          <span class="chip">
            <Icon name="skull" size={10} />
            {stage.monsters} {t(locale, 'stage.monsters')}
          </span>
          <span class="chip">
            <Icon name="gift" size={10} />
            {stage.drops} {t(locale, 'stage.drops')}
          </span>
          {#if stage.commentLevel}<span class="chip chip-missing">Lv {stage.commentLevel}</span>{/if}
        </span>
      </a>
    {/each}
  </EntityGrid>
  <Pagination page={data.page} totalPages={data.totalPages} from={data.from} to={data.to} total={data.total} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="map" title={t(locale, 'common.noMatch')} message={t(locale, 'search.try')} />
{/if}
