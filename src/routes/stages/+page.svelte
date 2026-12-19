<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, textOf } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import EntityGrid from '#lib/components/EntityGrid.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
</script>

<svelte:head><title>{t(locale, 'stage.title')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader
  domain="voyage"
  microLabel={t(locale, 'domain.voyage.micro')}
  title={t(locale, 'stage.title')}
  description={t(locale, 'stage.desc')}
/>

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/stages"
>
  <label class="min-w-[220px] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'stage.search')} />
  </label>
  <fieldset class="chip-group">
    <legend>{t(locale, 'stage.chapter')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="chapter" value="" checked={!data.filters.chapter} /><span>{t(locale, 'common.all')}</span></label>
      {#each data.facets.chapters as chapter}
        <label class="chip-option"><input type="radio" name="chapter" value={chapter.id} checked={String(chapter.id) === data.filters.chapter} /><span>{display(chapter.name, locale).text ?? `#${chapter.id}`}</span></label>
      {/each}
    </div>
  </fieldset>
  <fieldset class="chip-group">
    <legend>{t(locale, 'common.sort')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="sort" value="id" checked={data.filters.sort === 'id'} /><span>{t(locale, 'common.defaultOrder')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="index" checked={data.filters.sort === 'index'} /><span>{t(locale, 'stage.index')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="name" checked={data.filters.sort === 'name'} /><span>{t(locale, 'common.name')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="monsters" checked={data.filters.sort === 'monsters'} /><span>{t(locale, 'stage.monsters')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="drops" checked={data.filters.sort === 'drops'} /><span>{t(locale, 'stage.drops')}</span></label>
    </div>
  </fieldset>
</FilterBar>

{#if data.items.length}
  <EntityGrid columns="wide">
    {#each data.items as stage (stage.id)}
      {@const name = display(stage.name, locale)}
      {@const description = display(stage.description, locale)}
      <a href={stage.path} class="panel-flat group flex min-w-0 flex-col p-3 transition-colors hover:border-tide-500/40">
        <span class="flex items-center gap-2">
          {#if stage.stageIndex}<span class="chip chip-gold">{textOf(stage.stageIndexLabel, locale) ?? stage.stageIndex}</span>{/if}
          {#if stage.chapter?.name}
            <span class="chip truncate">{display(stage.chapter.name, locale).text}</span>
          {/if}
        </span>
        <span class="mt-2 flex items-center gap-3">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-tide-500/30 bg-tide-500/5 text-tide-400">
            <Icon name="map" size={17} />
          </span>
          <span class="min-w-0">
            <span class="block truncate text-sm font-medium text-foam-100 transition-colors group-hover:text-tide-300">
              {name.text ?? `${t(locale, 'stage.title')} #${stage.id}`}
            </span>
            <span class="block truncate text-2xs text-foam-500">
              {description.text ?? textOf(stage.commentLabel, locale) ?? stage.comment ?? '—'}
            </span>
          </span>
        </span>
        {#if stage.commentLevel}
          <span class="mt-3 border-t border-hull-600/40 pt-2 text-2xs text-foam-400">{t(locale, 'stage.level')}: {stage.commentLevel}</span>
        {/if}
      </a>
    {/each}
  </EntityGrid>
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="map" title={t(locale, 'common.noMatch')} message={t(locale, 'search.try')} />
{/if}
