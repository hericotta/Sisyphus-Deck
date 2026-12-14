<script lang="ts">
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import { typeLabel, typeTone } from '#lib/format';
  import { localizeEnumTokens, localizeSearchSubtitle } from '#lib/enum-display';
  import { buildQuery } from '#lib/pagination';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);

</script>

<svelte:head><title>{t(locale, 'search.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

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
  <label class="min-w-[240px] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'search.placeholder')} autocomplete="off" />
  </label>
  <fieldset class="chip-group">
    <legend>{t(locale, 'search.filterType')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="type" value="" checked={!data.filters.type} /><span>{t(locale, 'search.allTypes')}</span></label>
      {#each data.types as type}
        <label class="chip-option"><input type="radio" name="type" value={type.value} checked={type.value === data.filters.type} /><span>{typeLabel(locale, type.value)}</span></label>
      {/each}
    </div>
  </fieldset>
</FilterBar>


{#if !data.filters.q}
  <EmptyState icon="search" title={t(locale, 'search.noQuery')} message={t(locale, 'search.try')} />
{:else if data.items.length}
  <p class="mb-2 text-xs text-foam-400" aria-live="polite">
    {t(locale, 'search.resultsFor')} <span class="text-foam-200">“{data.filters.q}”</span>
    {#if data.truncated}<span class="ml-2 text-brass-400">{t(locale, 'search.limitNotice')}</span>{/if}
  </p>
  <div class="space-y-2">
    {#each data.items as doc}
      {@const docTitle = locale === 'en' ? (doc.titleEn || doc.title) : locale === 'vi' ? (doc.titleVi || doc.title) : doc.title}
      <a href={doc.path} class="transmission group block">
        <div class="flex flex-wrap items-center gap-2">
          <span class="chip {typeTone(doc.type)}">{typeLabel(locale, doc.type)}</span>
          <span class="text-2xs text-foam-500">{localizeSearchSubtitle(locale, doc.subtitle)}</span>
        </div>
        <div class="mt-1.5 flex flex-wrap items-baseline gap-2">
          <p class="text-sm font-medium text-foam-100 transition-colors group-hover:text-brass-300" translate="no">{docTitle ?? typeLabel(locale, doc.type)}</p>
        </div>
        <p class="mt-1 line-clamp-2 text-xs leading-5 text-foam-400">{localizeEnumTokens(locale, doc.text)}</p>
      </a>
    {/each}
  </div>
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="search" title={t(locale, 'search.noResults')} message={t(locale, 'search.try')} />
{/if}
