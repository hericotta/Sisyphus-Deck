<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { displayName, secondaryDisplay } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import EntityCard from '#lib/components/EntityCard.svelte';
  import EntityGrid from '#lib/components/EntityGrid.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
</script>

<svelte:head><title>{t(locale, 'enemies.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader
  domain="voyage"
  microLabel={t(locale, 'domain.voyage.micro')}
  title={t(locale, 'enemies.title')}
  description={t(locale, 'enemies.desc')}
  count={data.totalAll}
  countLabel={t(locale, 'common.records')}
/>

<FilterBar
  {locale}
  collapsible
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/enemies"
>
  <label class="min-w-[200px] flex-1">
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'enemies.search')} />
  </label>
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'enemies.rating')}</span>
    <select class="select" name="rating">
      <option value="">{t(locale, 'common.all')}</option>
      {#each data.facets.ratings as rating}<option value={rating} selected={String(rating) === data.filters.rating}>{rating}</option>{/each}
    </select>
  </label>
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'enemies.career')}</span>
    <select class="select" name="career">
      <option value="">{t(locale, 'common.all')}</option>
      {#each data.facets.careers as career}<option value={career} selected={String(career) === data.filters.career}>{career}</option>{/each}
    </select>
  </label>
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.sort')}</span>
    <select class="select" name="sort">
      <option value="id" selected={data.filters.sort === 'id'}>{t(locale, 'enemies.sort.id')}</option>
      <option value="name" selected={data.filters.sort === 'name'}>{t(locale, 'enemies.sort.name')}</option>
      <option value="rating" selected={data.filters.sort === 'rating'}>{t(locale, 'enemies.sort.rating')}</option>
    </select>
  </label>
</FilterBar>

{#if data.items.length}
  <EntityGrid>
    {#each data.items as enemy (enemy.id)}
      {@const name = displayName(enemy, locale)}
      {@const secondary = secondaryDisplay(enemy.name, locale, name.text)}
      <EntityCard
        href={enemy.path}
        title={name.text ?? t(locale, 'enemies.title')}
        subtitle={[enemy.rating, enemy.career].filter(Boolean).join(' · ') || t(locale, 'common.noData')}
        imageAlt={name.text ?? ''}
        category="enemy"
        badge={enemy.rating ? String(enemy.rating) : ''}
        secondaryLabel={secondary?.text ?? ''}
        lang={secondary?.lang}
        meta={[
          { label: `${enemy.counts.skills} ${t(locale, 'enemies.skills')}`, tone: 'ember' },
          { label: `${enemy.counts.levels} ${t(locale, 'enemies.levels')}` },
          { label: `${enemy.counts.stages} ${t(locale, 'enemies.stages')}`, tone: 'gold' }
        ]}
      />
    {/each}
  </EntityGrid>
  <Pagination page={data.page} totalPages={data.totalPages} from={data.from} to={data.to} total={data.total} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="skull" title={t(locale, 'common.noMatch')} />
{/if}
