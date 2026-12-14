<script lang="ts">
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import { display, storyKindLabel } from '#lib/format';
  import { buildQuery } from '#lib/pagination';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);

  function tabHref(kind: string | null): string {
    return `${page.url.pathname}${buildQuery(page.url, { kind, page: null })}`;
  }
</script>

<svelte:head><title>{t(locale, 'story.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

{#snippet tabs()}
  <a href={tabHref(null)} class="tab-link" aria-current={!data.filters.kind ? 'page' : undefined}>
    {t(locale, 'common.all')}
  </a>
  {#each data.kinds as kind}
    <a href={tabHref(kind.value)} class="tab-link" aria-current={data.filters.kind === kind.value ? 'page' : undefined}>
      {storyKindLabel(locale, kind.value)}
    </a>
  {/each}
{/snippet}

<PageHeader
  domain="comms"
  microLabel={t(locale, 'domain.comms.micro')}
  title={t(locale, 'story.title')}
  description={t(locale, 'story.desc')}
  {tabs}
>
</PageHeader>

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/story"
>
  <label class="min-w-[220px] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'story.search')} />
  </label>
  <fieldset class="chip-group">
    <legend>{t(locale, 'story.kind')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="kind" value="" checked={!data.filters.kind} /><span>{t(locale, 'common.all')}</span></label>
      {#each data.kinds as kind}
        <label class="chip-option"><input type="radio" name="kind" value={kind.value} checked={kind.value === data.filters.kind} /><span>{storyKindLabel(locale, kind.value)} ({kind.count})</span></label>
      {/each}
    </div>
  </fieldset>
  <fieldset class="chip-group">
    <legend>{t(locale, 'common.sort')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="sort" value="id" checked={data.filters.sort === 'id'} /><span>{t(locale, 'common.defaultOrder')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="title" checked={data.filters.sort === 'title'} /><span>{t(locale, 'common.name')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="kind" checked={data.filters.sort === 'kind'} /><span>{t(locale, 'story.kind')}</span></label>
    </div>
  </fieldset>
</FilterBar>

{#if data.items.length}
  <div class="space-y-2">
    {#each data.items as entry (entry.path)}
      {@const title = display(entry.titleValue, locale)}
      {@const body = display(entry.textValue, locale)}
      <a href={entry.path} class="transmission group block">
        <div class="flex flex-wrap items-center gap-2">
          <span class="chip chip-ember">{storyKindLabel(locale, entry.kind)}</span>
          {#if entry.subtitle}<span class="text-2xs text-foam-500">{entry.subtitle}</span>{/if}
          {#if entry.heroes.length}
            <span class="text-2xs text-foam-500">· {entry.heroes.map((hero: any) => display(hero.name, locale).text).filter(Boolean).join(', ')}</span>
          {/if}
        </div>
        <p class="mt-1.5 line-clamp-2 text-sm font-medium text-foam-100 transition-colors group-hover:text-brass-300">
          {title.text || storyKindLabel(locale, entry.kind)}
        </p>
        {#if body.text}
          <p class="mt-1 line-clamp-2 whitespace-pre-wrap text-xs leading-5 text-foam-400">
            {body.text}
          </p>
        {:else if entry.lines.length}
          <p class="mt-1 line-clamp-2 text-xs leading-5 text-foam-400">
            {entry.lines.map((line: any) => display(line.textValue, locale).text).filter(Boolean).join(' / ')}
          </p>
        {:else}
          <p class="mt-1 text-xs text-foam-500">{t(locale, 'story.noLines')}</p>
        {/if}

      </a>
    {/each}
  </div>
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="scroll" title={t(locale, 'common.noMatch')} message={t(locale, 'search.try')} />
{/if}
