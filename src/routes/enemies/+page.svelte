<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName } from '#lib/format';
  import { enemyTierLabel } from '#lib/enum-display';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import NoMatch from '#lib/components/NoMatch.svelte';
  import LinkTile from '#lib/components/LinkTile.svelte';
  import EntityGrid from '#lib/components/EntityGrid.svelte';
  import RoleIcon from '#lib/components/RoleIcon.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
</script>

<svelte:head><title>{t(locale, 'enemies.title')} · {t(locale, 'site.title')}</title></svelte:head>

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
  <label class="min-w-[min(12.5rem,100%)] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'enemies.search')} />
  </label>
  <fieldset class="chip-group">
    <legend>{t(locale, 'enemies.rating')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="rating" value="" checked={!data.filters.rating} /><span>{t(locale, 'common.all')}</span></label>
      {#each data.facets.ratings as rating}<label class="chip-option"><input type="radio" name="rating" value={rating} checked={String(rating) === data.filters.rating} /><span><RubyText text={enemyTierLabel(locale, rating)} /></span></label>{/each}
    </div>
  </fieldset>
  <fieldset class="chip-group">
    <legend>{t(locale, 'characters.role')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="role" value="" checked={!data.filters.role} /><span>{t(locale, 'common.all')}</span></label>
      {#each data.facets.roles as role (role.key)}<label class="chip-option"><input type="radio" name="role" value={role.key} checked={role.key === data.filters.role} /><span><RoleIcon role={role.key} className="mr-1.5" /><RubyText text={display(role.name, locale).text} /></span></label>{/each}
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
  <EntityGrid columns="pairs">
    {#each data.items as enemy (enemy.id)}
      <LinkTile
        href={enemy.path}
        title={displayName(enemy, locale).text ?? t(locale, 'enemies.title')}
        subtitle={[enemyTierLabel(locale, enemy.rating), display(enemy.role, locale).text].filter(Boolean).join(' · ')}
        src={enemy.iconSrc}
        icon="monster"
        size={52}
      />
    {/each}
  </EntityGrid>
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <NoMatch {locale} icon="monster" query={data.filters.q} resetHref="/enemies" />
{/if}

{#if data.upcoming.length}
  <section class="mt-8" aria-labelledby="upcoming-title" data-upcoming-list>
    <h2 id="upcoming-title" class="section-title mb-1">{t(locale, 'upcoming.title')}</h2>
    <p class="mb-3 text-xs text-foam-500"><RubyText text={t(locale, 'upcoming.descEnemy')} /></p>
    <EntityGrid columns="pairs">
      {#each data.upcoming as enemy (enemy.id)}
        <LinkTile href={enemy.path} title={displayName(enemy, locale).text ?? `#${enemy.id}`} summary={display(enemy.description, locale).text ?? ''} icon="monster" size={52} />
      {/each}
    </EntityGrid>
  </section>
{/if}
