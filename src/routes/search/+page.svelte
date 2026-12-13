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

  function typeHref(value: string | null): string {
    return `/search${buildQuery(page.url, { type: value, page: null })}`;
  }
</script>

<svelte:head><title>{t(locale, 'search.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader
  domain="codex"
  microLabel={t(locale, 'domain.codex.micro')}
  title={t(locale, 'search.title')}
  description={t(locale, 'search.desc')}
  count={data.filters.q ? data.total : data.totalIndex}
  countLabel={data.filters.q ? t(locale, 'search.results') : t(locale, 'common.records')}
/>

<FilterBar
  {locale}
  submitLabel={t(locale, 'search.submit')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/search"
  action="/search"
>
  <label class="min-w-[240px] flex-1">
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'search.placeholder')} autocomplete="off" />
  </label>
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'search.filterType')}</span>
    <select class="select" name="type">
      <option value="">{t(locale, 'search.allTypes')}</option>
      {#each data.types as type}
        <option value={type.value} selected={type.value === data.filters.type}>{typeLabel(locale, type.value)} ({type.count})</option>
      {/each}
    </select>
  </label>
</FilterBar>

<nav
  class="sticky top-[var(--topbar-height)] z-10 -mx-1 mb-3 flex gap-1 overflow-x-auto border-b border-hull-600/40 bg-hull-950/85 px-1 py-2 backdrop-blur-md [scrollbar-width:none] lg:top-[var(--topbar-height-lg)] [&::-webkit-scrollbar]:hidden"
  aria-label={t(locale, 'search.filterType')}
>
  <a
    href={typeHref(null)}
    class="chip shrink-0 {!data.filters.type ? 'chip-gold' : ''}"
    aria-current={!data.filters.type ? 'true' : undefined}
  >{t(locale, 'search.allTypes')}</a>
  {#each data.types as type}
    <a
      href={typeHref(type.value)}
      class="chip shrink-0 {typeTone(type.value)}"
      aria-current={type.value === data.filters.type ? 'true' : undefined}
    >
      {typeLabel(locale, type.value)}
      <span class="font-mono text-[9px] opacity-70">{type.count}</span>
    </a>
  {/each}
</nav>

{#if !data.filters.q}
  <EmptyState icon="search" title={t(locale, 'search.noQuery')} message={t(locale, 'search.try')} />
{:else if data.items.length}
  <p class="mb-2 font-mono text-2xs uppercase tracking-wider text-foam-500" aria-live="polite">
    <span class="text-foam-200">“{data.filters.q}”</span>
    <span aria-hidden="true">·</span>
    {data.total} {t(locale, 'search.results')}
    <span aria-hidden="true">·</span>
    {t(locale, 'common.showing')} {data.from}–{data.to}
    {#if data.truncated}<span class="ml-2 text-brass-400">{t(locale, 'search.limitNotice')}</span>{/if}
  </p>
  <div class="space-y-2">
    {#each data.items as doc}
      {@const docTitle = locale === 'en' ? (doc.titleEn || doc.title) : locale === 'vi' ? (doc.titleVi || doc.title) : doc.title}
      <a href={doc.path} class="transmission group block">
        <div class="flex flex-wrap items-center gap-2">
          <span class="chip {typeTone(doc.type)}">{typeLabel(locale, doc.type)}</span>
          <span class="font-mono text-2xs text-foam-500">{localizeSearchSubtitle(locale, doc.subtitle)}</span>
          <span class="ml-auto font-mono text-2xs text-foam-500" translate="no">{doc.key}</span>
        </div>
        <div class="mt-1.5 flex flex-wrap items-baseline gap-2">
          <p class="text-sm font-medium text-foam-100 transition-colors group-hover:text-brass-300" translate="no">{docTitle ?? doc.key}</p>
          {#if doc.titleVi && doc.titleVi !== docTitle}<span lang="vi" class="text-xs text-tide-400">{doc.titleVi}</span>{/if}
          {#if doc.titleEn && doc.titleEn !== docTitle && doc.titleEn !== doc.titleVi}<span lang="en" class="text-xs text-brass-300">{doc.titleEn}</span>{/if}
        </div>
        <p class="mt-1 line-clamp-2 text-xs leading-5 text-foam-400">{localizeEnumTokens(locale, doc.text)}</p>
      </a>
    {/each}
  </div>
  <Pagination page={data.page} totalPages={data.totalPages} from={data.from} to={data.to} total={data.total} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="search" title={t(locale, 'search.noResults')} message={t(locale, 'search.try')} />
{/if}
