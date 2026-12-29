<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, quoted, typeLabel, typeTone } from '#lib/format';
  import { highlight } from '#lib/search-text';
  import { SEARCH_TYPE_ICON } from '#lib/search-types';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
</script>

<svelte:head><title>{t(locale, 'search.title')} · {t(locale, 'site.title')}</title></svelte:head>

{#snippet marked(text: string, words: string)}{#each highlight(text, words) as piece}{#if piece.hit}<mark class="search-hit"><RubyText text={piece.text} /></mark>{:else}<RubyText text={piece.text} />{/if}{/each}{/snippet}

<PageHeader
  domain="codex"
  microLabel={t(locale, 'domain.codex.micro')}
  title={t(locale, 'search.title')}
  description={t(locale, 'search.desc')}
/>

<FilterBar
  {locale}
  submitLabel={t(locale, 'search.submit')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/search"
  action="/search"
>
  <label class="min-w-[min(15rem,100%)] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'search.title')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'search.placeholder')} autocomplete="off" />
  </label>
  <fieldset class="chip-group">
    <legend>{t(locale, 'search.filterType')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="type" value="" checked={!data.filters.type} /><span>{t(locale, 'search.allTypes')}{data.filters.q ? ` (${data.matches})` : ''}</span></label>
      {#each data.types as type}
        <label class="chip-option"><input type="radio" name="type" value={type.value} checked={type.value === data.filters.type} /><span><RubyText text={typeLabel(locale, type.value)} />{data.filters.q ? ` (${type.count})` : ''}</span></label>
      {/each}
    </div>
  </fieldset>
</FilterBar>

{#if !data.filters.q}
  <EmptyState icon="search" title={t(locale, 'search.noQuery')} message={t(locale, 'search.try')} />
{:else if data.items.length}
  <p class="mb-2 text-xs text-foam-400" aria-live="polite">
    {t(locale, 'search.resultsFor')} <span class="text-foam-200"><RubyText text={quoted(data.filters.q, locale)} readings={false} /></span>
    {#if data.truncated}<span class="ml-2 text-brass-400"><RubyText text={t(locale, 'search.limitNotice')} /></span>{/if}
  </p>
  <div class="space-y-2">
    {#each data.items as doc}
      {@const name = display(doc.name, locale).text ?? typeLabel(locale, doc.type)}
      {@const snippet = display(doc.snippet, locale).text}
      <!-- A line of dialogue is its own title. -->
      {@const excerpt = snippet && name.startsWith(snippet.slice(0, 80)) ? null : snippet}
      <a href={doc.path} class="transmission group flex gap-3">
        <Portrait src={doc.iconSrc} size={48} icon={doc.icon ?? SEARCH_TYPE_ICON[doc.type]} />
        <span class="min-w-0 flex-1">
          <span class="flex flex-wrap items-center gap-2">
            <span class="chip {typeTone(doc.type)}"><RubyText text={typeLabel(locale, doc.type)} /></span>
            <span class="min-w-0 text-sm font-medium text-foam-100 transition-colors group-hover:text-crimson-300" translate="no">{@render marked(name, doc.marks)}</span>
          </span>
          {#if excerpt}<span class="mt-1 line-clamp-4 text-xs leading-5 text-foam-400">{@render marked(excerpt, doc.marks)}</span>{/if}
        </span>
      </a>
    {/each}
  </div>
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <div role="status">
    <EmptyState icon="search" title={t(locale, 'search.noResults')} message={data.matches ? '' : t(locale, 'search.try')}>
      {#snippet action()}
        {#if data.matches}<a class="btn h-9 text-xs" href={`/search?q=${encodeURIComponent(data.filters.q)}`}>{tf(locale, 'search.inAllTypes', { n: data.matches })}</a>{/if}
      {/snippet}
    </EmptyState>
  </div>
{/if}

<style>
  .search-hit {
    border-radius: 2px;
    background: color-mix(in oklab, var(--color-brass-400) 30%, transparent);
    color: inherit;
  }
</style>
