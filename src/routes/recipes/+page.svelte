<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName, rarityLabel, rarityStyle, recipeKindLabel } from '#lib/format';
  import RarityStrip from '#lib/components/RarityStrip.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import DataTable from '#lib/components/DataTable.svelte';
  import { r2Src } from '#lib/assets';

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

<svelte:head><title>{t(locale, 'recipes.title')} · {t(locale, 'site.title')}</title></svelte:head>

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
    <fieldset class="chip-group">
      <legend>{t(locale, 'common.rarity')}</legend>
      <div class="chip-row">
        <label class="chip-option"><input type="radio" name="rare" value="" checked={!data.filters.rare} /><span>{t(locale, 'common.all')}</span></label>
        {#each data.facets.rareLevels as rare}
          <label class="chip-option"><input type="radio" name="rare" value={rare} checked={String(rare) === data.filters.rare} /><span class="chip-rarity-text" style={rarityStyle(rare)}>{rarityLabel(rare)}</span></label>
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
      <label class="chip-option"><input type="radio" name="sort" value="rewards" checked={data.filters.sort === 'rewards'} /><span>{t(locale, 'recipes.rewards')}</span></label>
    </div>
  </fieldset>
</FilterBar>

{#snippet cell(recipe: any, column: { key: string })}
  {#if column.key === 'name'}
    {@const name = displayName(recipe, locale)}
    <a href={recipe.path} class="link inline-flex items-center gap-2 font-medium">
      {#if r2Src(recipe.iconSrc)}<img src={r2Src(recipe.iconSrc)} alt="" loading="lazy" decoding="async" class="h-7 w-7 shrink-0 object-contain" />{/if}
      <span>{name.text ?? recipe.comment ?? t(locale, 'recipes.title')}</span>
    </a>

  {:else if column.key === 'kind'}
    <span class:chip-ember={recipe.kind === 'recipe'} class:chip-gold={recipe.kind === 'compose'} class="chip">
      {recipeKindLabel(locale, recipe.kind)}
    </span>
  {:else if column.key === 'rarity'}
    {#if recipe.rareLevel !== null}<span class="chip-rarity-text" style={rarityStyle(recipe.rareLevel)}>{rarityLabel(recipe.rareLevel)}</span>{:else}—{/if}
  {:else}
    {@const description = display(recipe.description, locale)}
    <span class="block max-w-[360px] truncate text-2xs text-foam-500">{description.text ?? recipe.comment ?? '—'}</span>
  {/if}
{/snippet}

{#snippet mobileRow(recipe: any)}
  {@const name = displayName(recipe, locale)}
  {@const description = display(recipe.description, locale)}
  <a href={recipe.path} class="panel-flat relative block overflow-hidden p-3">
    <div class="flex items-center justify-between gap-2">
      <span class="chip {recipe.kind === 'recipe' ? 'chip-ember' : 'chip-gold'}">{recipeKindLabel(locale, recipe.kind)}</span>
    </div>
    <p class="mt-1 flex min-w-0 items-center gap-2 text-sm font-medium text-foam-100">
      {#if r2Src(recipe.iconSrc)}<img src={r2Src(recipe.iconSrc)} alt="" loading="lazy" decoding="async" class="h-7 w-7 shrink-0 object-contain" />{/if}
      <span class="truncate">{name.text ?? recipe.comment ?? t(locale, 'recipes.title')}</span>
    </p>
    {#if description.text}<p class="mt-1 line-clamp-2 text-xs leading-4 text-foam-400">{description.text}</p>{/if}
    <RarityStrip levels={recipe.rareLevel} />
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
