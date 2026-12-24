<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, rarityLabel, rarityStyle } from '#lib/format';
  import { unlockText } from '#lib/recipe-text';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import NoMatch from '#lib/components/NoMatch.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import EntityGrid from '#lib/components/EntityGrid.svelte';
  import LinkTile from '#lib/components/LinkTile.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  // Synthesis and dismantling turn items into other items; the rest are made from skill levels.
  let flows = $derived(data.filters.group === 'synthesis' || data.filters.group === 'dismantle');
  const amounts = (rows: any[]) => rows.map((row) => `${row.num}× ${display(row.name, locale).text ?? '—'}`).join(', ');
  // The title already names one side: the product when making, the input when dismantling.
  const flowText = (recipe: any) => (data.filters.group === 'dismantle' ? `→ ${amounts(recipe.rewards)}` : amounts(recipe.costs));
</script>

<svelte:head><title>{t(locale, 'recipes.title')} · {t(locale, 'site.title')}</title></svelte:head>

{#snippet tabs()}
  {#each data.groups as group (group.key)}
    <a href={`/recipes?tab=${group.key}`} class="tab-link" aria-current={data.filters.group === group.key ? 'page' : undefined}>
      <RubyText text={display(group.name, locale).text} /> <span class="tabular-nums">{group.count}</span>
    </a>
  {/each}
{/snippet}

<PageHeader
  domain="cargo"
  microLabel={t(locale, 'domain.cargo.micro')}
  title={t(locale, 'recipes.title')}
  description={t(locale, 'recipes.desc')}
  {tabs}
>
</PageHeader>

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref={`/recipes?tab=${data.filters.group}`}
>
  <input type="hidden" name="tab" value={data.filters.group} />
  <label class="min-w-[min(13.75rem,100%)] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'recipes.search')} />
  </label>
  {#if data.facets.rareLevels.length}
    <fieldset class="chip-group">
      <legend>{t(locale, 'common.rarity')}</legend>
      <div class="chip-row">
        <label class="chip-option"><input type="radio" name="rare" value="" checked={!data.filters.rare} /><span>{t(locale, 'common.all')}</span></label>
        {#each data.facets.rareLevels as rare}
          <label class="chip-option"><input type="radio" name="rare" value={rare} checked={String(rare) === data.filters.rare} /><span class="chip-rarity-text" style={rarityStyle(rare)}><RubyText text={rarityLabel(rare, locale)} /></span></label>
        {/each}
      </div>
    </fieldset>
  {/if}
  <fieldset class="chip-group">
    <legend>{t(locale, 'common.sort')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="sort" value="id" checked={data.filters.sort === 'id'} /><span>{t(locale, 'common.defaultOrder')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="name" checked={data.filters.sort === 'name'} /><span>{t(locale, 'common.name')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="rare" checked={data.filters.sort === 'rare'} /><span>{t(locale, 'common.rarity')}</span></label>
    </div>
  </fieldset>
</FilterBar>

{#if data.items.length}
  <h2 class="sr-only">{t(locale, 'recipes.title')}</h2>
  <EntityGrid>
    {#each data.items as recipe (recipe.path)}
      <LinkTile
        href={recipe.path}
        title={display(recipe.name, locale).text ?? t(locale, 'recipes.title')}
        subtitle={flows ? flowText(recipe) : unlockText(recipe.unlock, locale)}
        src={recipe.iconSrc}
        rarity={recipe.rareLevel}
        icon="flask"
      />
    {/each}
  </EntityGrid>
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <NoMatch {locale} icon="flask" query={data.filters.q} resetHref={`/recipes?tab=${data.filters.group}`} />
{/if}
