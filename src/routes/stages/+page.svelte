<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, textOf } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import EntityGrid from '#lib/components/EntityGrid.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let chapter = $derived(data.chapter);
  let chapterTitle = $derived(chapter ? [display(chapter.number, locale).text, display(chapter.name, locale).text].filter(Boolean).join(' · ') : '');
</script>

<svelte:head><title>{t(locale, 'stage.title')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader
  domain="voyage"
  microLabel={t(locale, 'domain.voyage.micro')}
  title={chapterTitle || t(locale, 'stage.title')}
  description={display(chapter?.description, locale).text ?? t(locale, 'stage.desc')}
  art={chapter?.artSrc}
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
  <EntityGrid>
    {#each data.items as stage (stage.id)}
      {@const name = display(stage.name, locale)}
      {@const description = display(stage.description, locale)}
      <a href={stage.path} class="panel-flat link-tile flex-col items-stretch gap-2.5 p-3">
        <span class="flex items-center gap-2">
          {#if stage.stageIndex}<span class="chip chip-gold shrink-0">{textOf(stage.stageIndexLabel, locale) ?? stage.stageIndex}</span>{/if}
          {#if stage.chapter}<span class="truncate text-2xs text-foam-500">{display(stage.chapter, locale).text}</span>{/if}
          {#if stage.commentLevel}<span class="ml-auto shrink-0 text-2xs tabular-nums text-foam-400" title={t(locale, 'stage.level')}>Lv {stage.commentLevel}</span>{/if}
        </span>
        <span class="min-w-0">
          <span class="link-tile-title">{name.text ?? `${t(locale, 'stage.title')} #${stage.id}`}</span>
          <span class="block truncate text-2xs leading-4 text-foam-500">{description.text ?? textOf(stage.commentLabel, locale) ?? '—'}</span>
        </span>
        {#if stage.heads.length}
          <span class="mt-auto flex gap-1.5">{#each stage.heads as head, index (index)}<Portrait src={head} size={34} icon="skull" />{/each}</span>
        {/if}
      </a>
    {/each}
  </EntityGrid>
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="map" title={t(locale, 'common.noMatch')} message={t(locale, 'search.try')} />
{/if}
