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
    { key: 'id', label: 'ID' },
    { key: 'name', label: t(locale, 'common.name') },
    { key: 'kind', label: t(locale, 'common.kind') },
    { key: 'rarity', label: t(locale, 'common.rarity') },
    { key: 'rewards', label: t(locale, 'recipes.rewards'), align: 'right' as const },
    { key: 'costs', label: t(locale, 'recipes.costs'), align: 'right' as const },
    { key: 'icon', label: 'Icon / ID' },
    { key: 'description', label: t(locale, 'common.description') }
  ]);
</script>

<svelte:head><title>{t(locale, 'recipes.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

{#snippet tabs()}
  <a href="/recipes" class="tab-link" aria-current={!composeTab ? 'page' : undefined}>{t(locale, 'recipes.tab.recipes')} · {data.totalRecipes}</a>
  <a href="/recipes?tab=compose" class="tab-link" aria-current={composeTab ? 'page' : undefined}>{t(locale, 'recipes.tab.compose')} · {data.totalCompose}</a>
{/snippet}

<PageHeader
  domain="cargo"
  microLabel={t(locale, 'domain.cargo.micro')}
  title={t(locale, 'recipes.title')}
  description={t(locale, 'recipes.desc')}
  count={data.totalAll}
  countLabel={t(locale, 'common.records')}
  {tabs}
>
  <a href="/database/Recipe" class="btn btn-ghost text-xs"><Icon name="table" size={13} /> Recipe</a>
  <a href="/database/ItemCompose" class="btn btn-ghost text-xs"><Icon name="table" size={13} /> ItemCompose</a>
</PageHeader>

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref={composeTab ? '/recipes?tab=compose' : '/recipes'}
>
  <input type="hidden" name="tab" value={data.filters.tab} />
  <label class="min-w-[220px] flex-1">
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'recipes.search')} />
  </label>
  {#if data.facets.rareLevels.length}
    <label>
      <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.rarity')}</span>
      <select class="select" name="rare">
        <option value="">{t(locale, 'common.all')}</option>
        {#each data.facets.rareLevels as rare}
          <option value={rare} selected={String(rare) === data.filters.rare}>{rarityLabel(rare)}</option>
        {/each}
      </select>
    </label>
  {/if}
  <label>
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.sort')}</span>
    <select class="select" name="sort">
      <option value="id" selected={data.filters.sort === 'id'}>ID</option>
      <option value="name" selected={data.filters.sort === 'name'}>{t(locale, 'common.name')}</option>
      <option value="rare" selected={data.filters.sort === 'rare'}>{t(locale, 'common.rarity')}</option>
      <option value="rewards" selected={data.filters.sort === 'rewards'}>{t(locale, 'recipes.rewards')}</option>
    </select>
  </label>
</FilterBar>

{#snippet cell(recipe: any, column: { key: string })}
  {#if column.key === 'id'}
    <span class="font-mono text-2xs text-foam-500">{recipe.id}</span>
  {:else if column.key === 'name'}
    {@const name = displayName(recipe, locale)}
    <a href={recipe.path} class="link font-medium">{name.text ?? recipe.comment ?? `#${recipe.id}`}</a>
    {#if name.fallback}<span class="ml-1 text-[9px] text-foam-500">ZH</span>{/if}
  {:else if column.key === 'kind'}
    <span class:chip-ember={recipe.kind === 'recipe'} class:chip-gold={recipe.kind === 'compose'} class="chip">
      {recipeKindLabel(locale, recipe.kind)}
    </span>
  {:else if column.key === 'rarity'}
    {recipe.rareLevel !== null ? `${recipe.rareLevel}★` : '—'}
  {:else if column.key === 'rewards'}
    <span class="tabular-nums">{recipe.rewards.length}</span>
  {:else if column.key === 'costs'}
    <span class="tabular-nums">{recipe.costs?.length ?? recipe.deduct?.length ?? 0}</span>
  {:else if column.key === 'icon'}
    <span class="font-mono text-2xs text-foam-500">{recipe.icon ?? recipe.itemId ?? '—'}</span>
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
      <span class="font-mono text-2xs text-foam-500">#{recipe.id}</span>
    </div>
    <p class="mt-1 truncate text-sm font-medium text-foam-100">{name.text ?? recipe.comment ?? `#${recipe.id}`}</p>
    <div class="mt-1 flex flex-wrap items-center gap-1.5 text-2xs text-foam-500">
      <span>{t(locale, 'recipes.rewards')} {recipe.rewards.length}</span>
      <span aria-hidden="true">·</span>
      <span>{t(locale, 'recipes.costs')} {recipe.costs?.length ?? recipe.deduct?.length ?? 0}</span>
      {#if recipe.rareLevel !== null}<span aria-hidden="true">·</span><span>{recipe.rareLevel}★</span>{/if}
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
  <Pagination page={data.page} totalPages={data.totalPages} from={data.from} to={data.to} total={data.total} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="flask" title={t(locale, 'common.noMatch')} />
{/if}
