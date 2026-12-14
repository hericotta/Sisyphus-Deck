<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { displayName } from '#lib/format';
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
/>

<FilterBar
  {locale}
  collapsible
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/enemies"
>
  <label class="min-w-[200px] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'enemies.search')} />
  </label>
  <fieldset class="chip-group">
    <legend>{t(locale, 'enemies.rating')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="rating" value="" checked={!data.filters.rating} /><span>{t(locale, 'common.all')}</span></label>
      {#each data.facets.ratings as rating}<label class="chip-option"><input type="radio" name="rating" value={rating} checked={String(rating) === data.filters.rating} /><span>{rating}</span></label>{/each}
    </div>
  </fieldset>
  <fieldset class="chip-group">
    <legend>{t(locale, 'enemies.career')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="career" value="" checked={!data.filters.career} /><span>{t(locale, 'common.all')}</span></label>
      {#each data.facets.careers as career}<label class="chip-option"><input type="radio" name="career" value={career} checked={String(career) === data.filters.career} /><span>{career}</span></label>{/each}
    </div>
  </fieldset>
  <fieldset class="chip-group">
    <legend>{t(locale, 'common.sort')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="sort" value="id" checked={data.filters.sort === 'id'} /><span>{t(locale, 'enemies.sort.id')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="name" checked={data.filters.sort === 'name'} /><span>{t(locale, 'enemies.sort.name')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="rating" checked={data.filters.sort === 'rating'} /><span>{t(locale, 'enemies.sort.rating')}</span></label>
    </div>
  </fieldset>
</FilterBar>

{#if data.items.length}
  <EntityGrid>
    {#each data.items as enemy (enemy.id)}
      {@const name = displayName(enemy, locale)}
      <EntityCard
        href={enemy.path}
        title={name.text ?? t(locale, 'enemies.title')}
        subtitle={enemy.rating ? `${t(locale, 'enemies.rating')} ${enemy.rating}` : ''}
        imageAlt={name.text ?? ''}
        category="enemy"
      />
    {/each}
  </EntityGrid>
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="skull" title={t(locale, 'common.noMatch')} />
{/if}
