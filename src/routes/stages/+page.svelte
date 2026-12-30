<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, levelText } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import NoMatch from '#lib/components/NoMatch.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import EntityGrid from '#lib/components/EntityGrid.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import ChecklistBar from '#lib/components/ChecklistBar.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { checklist } from '#lib/checklist.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let chapter = $derived(data.chapter);
  const markOf = (id: number) => `stage:${id}`;
  let nextOpen = $derived(data.ids.find((id: number) => !checklist.done.has(markOf(id))));
  let chapterTitle = $derived(chapter ? [display(chapter.number, locale).text, display(chapter.name, locale).text].filter(Boolean).join(' · ') : '');
</script>

<svelte:head><title>{t(locale, 'nav.stages')} · {t(locale, 'site.title')}</title></svelte:head>

{#snippet emblem()}
  <span class="glyph-plate size-14 sm:size-16"><img src={r2Src(chapter?.iconSrc)} alt="" width="48" height="48" decoding="async" class="size-11 object-contain sm:size-12" /></span>
{/snippet}

<PageHeader
  domain="voyage"
  microLabel={t(locale, 'domain.voyage.micro')}
  title={chapterTitle || t(locale, 'nav.stages')}
  description={display(chapter?.description, locale).text ?? t(locale, 'stage.desc')}
  art={chapter?.artSrc}
  actions={r2Src(chapter?.iconSrc) ? emblem : undefined}
/>

{#if chapter?.after}
  <p class="mb-4 text-sm text-foam-300">
    {t(locale, 'stage.chapterOpens')}: <a class="link" href={chapter.after.path}><RubyText text={[tf(locale, 'pl.afterStage', { stage: chapter.after.stageIndex ?? '' }), display(chapter.after.name, locale).text].filter(Boolean).join(' · ')} /></a>
  </p>
{/if}

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/stages"
>
  <label class="min-w-[min(13.75rem,100%)] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'stage.search')} />
  </label>
  <fieldset class="chip-group">
    <legend>{t(locale, 'stage.chapter')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="chapter" value="" checked={!data.filters.chapter} /><span>{t(locale, 'common.all')}</span></label>
      {#each data.facets.chapters as chapter}
        <label class="chip-option"><input type="radio" name="chapter" value={chapter.id} checked={String(chapter.id) === data.filters.chapter} /><span><RubyText text={display(chapter.name, locale).text ?? `#${chapter.id}`} /></span></label>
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
    </div>
  </fieldset>
</FilterBar>

{#if data.items.length}
  <ChecklistBar entries={data.ids.map((id: number) => ({ mark: markOf(id), rewards: [] }))} hideable={false} note={t(locale, 'stage.checkNote')} {locale}>
    {#if nextOpen}<a href="/stages/{nextOpen}" class="link tap-room text-xs">{t(locale, 'stage.nextOpen')}</a>{/if}
  </ChecklistBar>
  <EntityGrid>
    {#each data.items as stage (stage.id)}
      {@const name = display(stage.name, locale)}
      {@const description = display(stage.description, locale)}
      {@const done = checklist.done.has(markOf(stage.id))}
      <div class="relative grid">
      <!-- beside the link, not in it: the first line leaves room for the box -->
      <label class="absolute top-0 left-0 z-10 grid size-11 cursor-pointer place-items-center">
        <input type="checkbox" class="check-box check-done" checked={done} disabled={!checklist.ready} aria-label={tf(locale, 'stage.clearedMark', { name: [stage.stageIndex, name.text].filter(Boolean).join(' ') })} onchange={(event) => checklist.mark(markOf(stage.id), event.currentTarget.checked)} />
      </label>
      <a href={stage.path} class="panel-flat link-tile flex-col items-stretch gap-2.5 p-3">
        <span class="flex items-center gap-2 pl-7">
          {#if stage.stageIndex}<span class="chip stage-stub">{stage.stageIndex}</span>{/if}
          {#if stage.chapter}<span class="truncate text-2xs text-foam-500"><RubyText text={display(stage.chapter, locale).text} /></span>{/if}
          {#if stage.commentLevel}<span class="ml-auto shrink-0 text-2xs tabular-nums text-foam-400" title={t(locale, 'stage.level')}>{levelText(stage.commentLevel, locale, 'Lv ')}</span>{/if}
        </span>
        <span class="min-w-0">
          <span class="link-tile-title {done ? 'line-through decoration-foam-500' : ''}"><RubyText text={name.text ?? `${t(locale, 'stage.title')} #${stage.id}`} /></span>
          {#if description.text}<span class="line-clamp-2 text-2xs leading-4 text-foam-500"><RubyText text={description.text} /></span>{/if}
        </span>
        {#if stage.heads.length}
          <span class="mt-auto flex flex-wrap gap-1.5 {done ? 'opacity-50' : ''}">{#each stage.heads as head, index (index)}<Portrait src={head} size={34} icon="monster" />{/each}</span>
        {/if}
      </a>
      </div>
    {/each}
  </EntityGrid>
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <NoMatch {locale} icon="pin" query={data.filters.q} resetHref="/stages" />
{/if}
