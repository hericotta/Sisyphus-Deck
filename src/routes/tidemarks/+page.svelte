<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, rarityLabel, rarityStyle } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import EntityCard from '#lib/components/EntityCard.svelte';
  import EntityGrid from '#lib/components/EntityGrid.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
</script>

<svelte:head><title>{t(locale, 'tidemarks.title')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader
  domain="crew"
  microLabel={t(locale, 'domain.crew.micro')}
  title={t(locale, 'tidemarks.title')}
  description={t(locale, 'tidemarks.desc')}
/>

<FilterBar
  {locale}
  collapsible
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/tidemarks"
>
  <label class="min-w-[220px] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'tidemarks.search')} />
  </label>
  <fieldset class="chip-group">
    <legend>{t(locale, 'tidemarks.rare')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="rare" value="" checked={!data.filters.rare} /><span>{t(locale, 'common.all')}</span></label>
      {#each data.facets.rares as rare}
        <label class="chip-option"><input type="radio" name="rare" value={rare} checked={String(rare) === data.filters.rare} /><span class="chip-rarity-text" style={rarityStyle(rare)}>{rarityLabel(rare)}</span></label>
      {/each}
    </div>
  </fieldset>
  <fieldset class="chip-group">
    <legend>{t(locale, 'tidemarks.linkedCharacter')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="hero" value="" checked={!data.filters.hero} /><span>{t(locale, 'common.all')}</span></label>
      {#each data.facets.heroes as hero}
        <label class="chip-option"><input type="radio" name="hero" value={hero.id} checked={String(hero.id) === data.filters.hero} /><span>{display(hero.name, locale).text ?? t(locale, 'characters.title')}</span></label>
      {/each}
    </div>
  </fieldset>
  <fieldset class="chip-group">
    <legend>{t(locale, 'common.sort')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="sort" value="rare" checked={data.filters.sort === 'rare'} /><span>{t(locale, 'tidemarks.rare')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="id" checked={data.filters.sort === 'id'} /><span>{t(locale, 'characters.sort.id')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="name" checked={data.filters.sort === 'name'} /><span>{t(locale, 'common.name')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="hero" checked={data.filters.sort === 'hero'} /><span>{t(locale, 'tidemarks.linkedCharacter')}</span></label>
    </div>
  </fieldset>
</FilterBar>

{#if data.items.length}
  <EntityGrid columns="roster" density="compact">
    {#each data.items as card, index (card.id)}
      {@const name = display(card.name, locale)}
      {@const description = display(card.description, locale)}
      <EntityCard
        href={card.path}
        title={name.text ?? t(locale, 'tidemarks.title')}
        summary={description.text ?? t(locale, 'common.noData')}
        imageSrc={card.assets?.subCardSrc ?? card.assets?.subStaticSrc ?? card.assets?.subAnimatedSrc ?? null}
        imageAlt={name.text ?? ''}
        category="tidemark"
        variant="roster"
        rarity={card.rareLevel}
        eager={index < 3}
        badge={rarityLabel(card.rareLevel)}
      />
    {/each}
  </EntityGrid>
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="layers" title={t(locale, 'common.noMatch')} message={t(locale, 'search.try')} />
{/if}

{#if data.upcoming?.length}
  <section class="mt-8" aria-labelledby="upcoming-title" data-upcoming-list>
    <h2 id="upcoming-title" class="section-title mb-1">{t(locale, 'upcoming.title')}</h2>
    <p class="mb-3 text-xs text-foam-500">{t(locale, 'upcoming.desc')}</p>
    <EntityGrid columns="roster" density="compact">
      {#each data.upcoming as entry (entry.id)}
        {@const entryName = display(entry.name, locale).text ?? `#${entry.id}`}
        <EntityCard
          href={entry.path}
          title={entryName}
          summary={t(locale, 'upcoming.badge')}
          imageSrc={entry.src}
          imageAlt={entryName}
          category="tidemark"
          variant="roster"
          badge={t(locale, 'upcoming.badge')}
        />
      {/each}
    </EntityGrid>
  </section>
{/if}
