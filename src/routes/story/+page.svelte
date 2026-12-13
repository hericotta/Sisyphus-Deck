<script lang="ts">
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import { display, storyKindLabel, translationSourceLabel } from '#lib/format';
  import { buildQuery } from '#lib/pagination';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import StatCard from '#lib/components/StatCard.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);

  function tabHref(kind: string | null): string {
    return `${page.url.pathname}${buildQuery(page.url, { kind, page: null })}`;
  }
</script>

<svelte:head><title>{t(locale, 'story.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

{#snippet tabs()}
  <a href={tabHref(null)} class="tab-link" aria-current={!data.filters.kind ? 'page' : undefined}>
    {t(locale, 'common.all')} <span class="font-mono text-2xs text-foam-500">{data.totalAll}</span>
  </a>
  {#each data.kinds as kind}
    <a href={tabHref(kind.value)} class="tab-link" aria-current={data.filters.kind === kind.value ? 'page' : undefined}>
      {storyKindLabel(locale, kind.value)} <span class="font-mono text-2xs text-foam-500">{kind.count}</span>
    </a>
  {/each}
{/snippet}

<PageHeader
  domain="comms"
  microLabel={t(locale, 'domain.comms.micro')}
  title={t(locale, 'story.title')}
  description={t(locale, 'story.desc')}
  count={data.totalAll}
  countLabel={t(locale, 'common.records')}
  {tabs}
>
  <a href="/database/AvgConfig" class="btn btn-ghost text-xs"><Icon name="table" size={13} /> AvgConfig</a>
  <a href="/database/CrewTopic" class="btn btn-ghost text-xs"><Icon name="table" size={13} /> CrewTopic</a>
</PageHeader>

<div class="mb-3 grid gap-2 sm:grid-cols-3">
  <StatCard label={t(locale, 'story.lines')} value={data.totalLines} icon="scroll" tone="jade" />
  <StatCard label={t(locale, 'story.kind')} value={data.kinds.length} icon="layers" tone="gold" />
  <StatCard label={t(locale, 'common.showing')} value={data.total} icon="list" />
</div>

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/story"
>
  <label class="min-w-[220px] flex-1">
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'story.search')} />
  </label>
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'story.kind')}</span>
    <select class="select" name="kind">
      <option value="">{t(locale, 'common.all')}</option>
      {#each data.kinds as kind}
        <option value={kind.value} selected={kind.value === data.filters.kind}>{storyKindLabel(locale, kind.value)} ({kind.count})</option>
      {/each}
    </select>
  </label>
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.sort')}</span>
    <select class="select" name="sort">
      <option value="id" selected={data.filters.sort === 'id'}>ID</option>
      <option value="title" selected={data.filters.sort === 'title'}>{t(locale, 'common.name')}</option>
      <option value="kind" selected={data.filters.sort === 'kind'}>{t(locale, 'story.kind')}</option>
    </select>
  </label>
</FilterBar>

{#if data.items.length}
  <div class="space-y-2">
    {#each data.items as entry (entry.path)}
      {@const title = display(entry.titleValue, locale)}
      {@const body = display(entry.textValue, locale)}
      {@const translated = Boolean(entry.titleValue?.vi || entry.textValue?.vi || entry.lines.some((line: any) => line.textValue?.vi))}
      <a href={entry.path} class="transmission group block">
        <div class="flex flex-wrap items-center gap-2">
          <span class="chip chip-ember">{storyKindLabel(locale, entry.kind)}</span>
          <span class="font-mono text-2xs text-foam-500" translate="no">ID {entry.id}</span>
          {#if entry.subtitle}<span class="text-2xs text-foam-500">{entry.subtitle}</span>{/if}
          {#if entry.heroes.length}
            <span class="text-2xs text-foam-500">· {entry.heroes.map((hero: any) => display(hero.name, locale).text ?? hero.id).join(', ')}</span>
          {/if}
          <span
            class="ml-auto text-[9px] {translated ? 'text-tide-400' : 'text-foam-500'}"
            title={translationSourceLabel(locale, entry.titleValue?.viSource ?? entry.textValue?.viSource)}
          >
            {translated ? 'VI' : t(locale, 'common.missingVi')}
          </span>
        </div>
        <p class="mt-1.5 line-clamp-2 text-sm font-medium text-foam-100 transition-colors group-hover:text-brass-300">
          {title.text || `Story #${entry.id}`}
          {#if title.fallback}<span class="ml-1 chip chip-missing px-1 py-0 text-[9px]">{t(locale, 'common.original')}</span>{/if}
        </p>
        {#if body.text}
          <p class="mt-1 line-clamp-2 whitespace-pre-wrap text-xs leading-5 text-foam-400">
            {body.text}
            {#if body.fallback}<span class="ml-1 chip chip-missing px-1 py-0 text-[9px]">{t(locale, 'common.original')}</span>{/if}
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
  <Pagination page={data.page} totalPages={data.totalPages} from={data.from} to={data.to} total={data.total} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="scroll" title={t(locale, 'common.noMatch')} message={t(locale, 'search.try')} />
{/if}
