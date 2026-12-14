<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName, rarityLabel, recipeKindLabel } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import DataTable from '#lib/components/DataTable.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let composeTab = $derived(data.filters.tab === 'compose');
  let columns = $derived([
    { key: 'name', label: t(locale, 'common.name') },
    { key: 'kind', label: t(locale, 'common.kind') },
    { key: 'rarity', label: t(locale, 'common.rarity') },
    { key: 'description', label: t(locale, 'common.description') }
  ]);
</script>

<svelte:head><title>{t(locale, 'recipes.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

{#snippet tabs()}
  <a href="/recipes" class="tab-link" aria-current={!composeTab ? 'page' : undefined}>{t(locale, 'recipes.tab.recipes')}</a>
  <a href="/recipes?tab=compose" class="tab-link" aria-current={composeTab ? 'page' : undefined}>{t(locale, 'recipes.tab.compose')}</a>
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
  resetHref={composeTab ? '/recipes?tab=compose' : '/recipes'}
>
  <input type="hidden" name="tab" value={data.filters.tab} />
  <label class="min-w-[220px] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'recipes.search')} />
  </label>
  {#if data.facets.rareLevels.length}
    <label>
      <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.rarity')}</span>
      <select class="select" name="rare">
        <option value="">{t(locale, 'common.all')}</option>
        {#each data.facets.rareLevels as rare}
          <option value={rare} selected={String(rare) === data.filters.rare}>{rarityLabel(rare)}</option>
        {/each}
      </select>
    </label>
  {/if}
  <label>
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.sort')}</span>
    <select class="select" name="sort">
      <option value="id" selected={data.filters.sort === 'id'}>{t(locale, 'common.defaultOrder')}</option>
      <option value="name" selected={data.filters.sort === 'name'}>{t(locale, 'common.name')}</option>
      <option value="rare" selected={data.filters.sort === 'rare'}>{t(locale, 'common.rarity')}</option>
      <option value="rewards" selected={data.filters.sort === 'rewards'}>{t(locale, 'recipes.rewards')}</option>
    </select>
  </label>
</FilterBar>

{#snippet cell(recipe: any, column: { key: string })}
  {#if column.key === 'name'}
    {@const name = displayName(recipe, locale)}
    <a href={recipe.path} class="link font-medium">{name.text ?? recipe.comment ?? t(locale, 'recipes.title')}</a>

  {:else if column.key === 'kind'}
    <span class:chip-ember={recipe.kind === 'recipe'} class:chip-gold={recipe.kind === 'compose'} class="chip">
      {recipeKindLabel(locale, recipe.kind)}
    </span>
  {:else if column.key === 'rarity'}
    {recipe.rareLevel !== null ? `${recipe.rareLevel}★` : '—'}
  {:else}
    {@const description = display(recipe.description, locale)}
    <span class="block max-w-[360px] truncate text-2xs text-foam-500">{description.text ?? recipe.comment ?? '—'}</span>
  {/if}
{/snippet}

{#snippet mobileRow(recipe: any)}
  {@const name = displayName(recipe, locale)}
  {@const description = display(recipe.description, locale)}
  <a href={recipe.path} class="panel-flat block p-3">
    <div class="flex items-center justify-between gap-2">
      <span class="chip {recipe.kind === 'recipe' ? 'chip-ember' : 'chip-gold'}">{recipeKindLabel(locale, recipe.kind)}</span>
    </div>
    <p class="mt-1 truncate text-sm font-medium text-foam-100">{name.text ?? recipe.comment ?? t(locale, 'recipes.title')}</p>
    <div class="mt-1 flex flex-wrap items-center gap-1.5 text-2xs text-foam-500">
      {#if recipe.rareLevel !== null}<span>{recipe.rareLevel}★</span>{/if}
    </div>
    {#if description.text}<p class="mt-1 line-clamp-2 text-xs leading-4 text-foam-400">{description.text}</p>{/if}
  </a>
{/snippet}

{#if data.items.length}
  <DataTable
    columns={columns}
    rows={data.items}
    rowKey={(recipe: any) => String(recipe.id)}
    cell={cell}
    mobile={mobileRow}
    caption={t(locale, 'recipes.title')}
  />
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="flask" title={t(locale, 'common.noMatch')} />
{/if}
