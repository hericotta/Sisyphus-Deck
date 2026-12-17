<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName, formatNumber, rarityLabel, rarityStyle, recipeKindLabel } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import ItemIcon from '#lib/components/ItemIcon.svelte';
  import { r2Src } from '#lib/assets';
  import CandidateLinks from '#lib/components/CandidateLinks.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let recipe = $derived(data.recipe);
  let name = $derived(displayName(recipe, locale));
  let description = $derived(display(recipe.description, locale));
  let costs = $derived(recipe.costs ?? recipe.deduct ?? []);

  let tabs = $derived([
    { id: 'overview', label: t(locale, 'detail.tab.overview') },
    { id: 'costs', label: t(locale, 'recipes.costs'), count: costs.length },
    { id: 'rewards', label: t(locale, 'recipes.rewards'), count: recipe.rewards.length }
  ]);
</script>

<svelte:head><title>{name.text ?? recipe.comment ?? t(locale, 'recipes.title')} · {t(locale, 'recipes.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="ledger"
  domain="cargo"
  eyebrow={t(locale, 'recipes.title')}
  title={name.text ?? recipe.comment ?? t(locale, 'recipes.title')}
  {locale}
  {tabs}
>
  {#snippet chips()}
    <span class="chip chip-gold">{recipeKindLabel(locale, recipe.kind)}</span>
    {#if recipe.rareLevel !== null}<span class="chip chip-rarity" style={rarityStyle(recipe.rareLevel)}>{rarityLabel(recipe.rareLevel)}</span>{/if}
  {/snippet}

  <section id="overview" class="detail-section panel p-4 sm:p-5">
    <h2 class="section-title mb-2">{t(locale, 'detail.tab.overview')}</h2>
    <div class="flex items-start gap-4">
      {#if r2Src(recipe.iconSrc)}
        <ItemIcon src={recipe.iconSrc} className="h-20 w-20 shrink-0" />
      {/if}
      <p class="min-w-0 max-w-3xl flex-1 text-sm leading-5 text-foam-300">
        {#if description.text}
          {description.text}
        {:else}
          <span class="text-foam-500">{t(locale, 'common.noData')}</span>
        {/if}
      </p>
    </div>

    <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {#if recipe.kind === 'recipe'}
                <div class="readout"><p class="readout-label">{t(locale, 'recipes.time')}</p><p class="readout-value text-base">{formatNumber(recipe.timeCost, locale)}</p></div>
        <div class="readout"><p class="readout-label">{t(locale, 'recipes.coin')}</p><p class="readout-value text-base">{formatNumber(recipe.coinCost, locale)}</p></div>
        <div class="readout"><p class="readout-label">{t(locale, 'recipes.exp')}</p><p class="readout-value text-base">{formatNumber(recipe.exp, locale)}</p></div>
      {:else}
        <div class="readout"><p class="readout-label">{t(locale, 'recipes.category')}</p><p class="readout-value text-base">{recipe.category ?? '—'}</p></div>
        <div class="readout"><p class="readout-label">{t(locale, 'recipes.mode')}</p><p class="readout-value text-base">{recipe.mode ?? '—'}</p></div>
      {/if}
    </div>

    {#if recipe.targetCandidates?.length}
      <div class="mt-4">
        <h3 class="mb-2 text-sm font-semibold text-foam-200">{t(locale, 'recipes.item')}</h3>
        <CandidateLinks candidates={recipe.targetCandidates} {locale} />
      </div>
    {/if}
  </section>

  <section id="costs" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'recipes.costs')}</h2>
    {#if costs.length}
      <div class="table-wrap">
        <table class="data-table">
          <caption class="sr-only">{t(locale, 'recipes.costs')}</caption>
          <thead><tr><th>{t(locale, 'common.name')}</th><th>{t(locale, 'drops.num')}</th></tr></thead>
          <tbody>
            {#each costs as cost}
              <tr>
                <td>{#if cost.candidates?.length}<CandidateLinks candidates={cost.candidates} {locale} />{:else}<span class="text-foam-500">{t(locale, 'common.unknown')}</span>{/if}</td>
                <td>{cost.num ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <EmptyState icon="package" title={t(locale, 'recipes.noCosts')} />
    {/if}
  </section>

  <section id="rewards" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'recipes.rewards')}</h2>
    {#if recipe.rewards.length}
      <div class="table-wrap">
        <table class="data-table">
          <caption class="sr-only">{t(locale, 'recipes.rewards')}</caption>
          <thead><tr><th>{t(locale, 'common.name')}</th><th>{t(locale, 'drops.num')}</th></tr></thead>
          <tbody>
            {#each recipe.rewards as reward}
              <tr>
                <td>{#if reward.candidates?.length}<CandidateLinks candidates={reward.candidates} {locale} />{:else}<span class="text-foam-500">{t(locale, 'common.unknown')}</span>{/if}</td>
                <td>{reward.num ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <EmptyState icon="package" title={t(locale, 'common.noData')} />
    {/if}
  </section>

</EntityDetailLayout>
