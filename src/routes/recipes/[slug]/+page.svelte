<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName, formatNumber, rarityLabel, rarityStyle } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import { r2Src } from '#lib/assets';
  import ItemTiles from '#lib/components/ItemTiles.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { unlockText } from '#lib/recipe-text';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let recipe = $derived(data.recipe);
  let name = $derived(displayName(recipe, locale));
  let description = $derived(display(recipe.description, locale));
</script>

<!-- An item can be put together, taken apart and crafted: the group tells the three pages apart. -->
<svelte:head><title>{[name.text, display(recipe.group.name, locale).text, t(locale, 'recipes.title')].filter(Boolean).join(' · ')}</title></svelte:head>

<EntityDetailLayout
  archetype="ledger"
  domain="cargo"
  eyebrow={t(locale, 'recipes.title')}
  title={name.text ?? t(locale, 'recipes.title')}
  thumb={recipe.iconSrc}
  thumbIcon="flask"
  rarity={recipe.rareLevel}
  place={data.place}
  {locale}
>
  {#snippet chips()}
    <span class="chip chip-gold"><RubyText text={display(recipe.group.name, locale).text} /></span>
    {#if recipe.rareLevel !== null}<span class="chip chip-rarity" style={rarityStyle(recipe.rareLevel)}><RubyText text={rarityLabel(recipe.rareLevel, locale)} /></span>{/if}
  {/snippet}

  <section id="overview" class="detail-section panel p-4 sm:p-5">
    <h2 class="section-title mb-2">{t(locale, 'detail.tab.overview')}</h2>
    <p class="max-w-3xl text-sm leading-5 text-foam-300">
      {#if description.text}
        <RubyText text={description.text} />
      {:else}
        <span class="text-foam-500">{t(locale, 'common.noData')}</span>
      {/if}
    </p>

    {#if recipe.building}
      <p class="mt-3 flex items-center gap-2.5 text-sm text-foam-200">
        {#if r2Src(recipe.building.iconSrc)}<span class="glyph-plate h-10 w-10"><img src={r2Src(recipe.building.iconSrc)} alt="" width="32" height="32" loading="lazy" decoding="async" /></span>{/if}
        <span><span class="text-foam-500">{t(locale, 'recipes.madeAt')}:</span> <RubyText text={display(recipe.building.name, locale).text} /></span>
      </p>
    {/if}

    {#if recipe.unlock.length}
      <p class="mt-3 text-sm text-foam-200"><span class="text-foam-500">{t(locale, 'recipes.unlock')}:</span> <RubyText text={unlockText(recipe.unlock, locale)} /></p>
    {/if}

    {#if recipe.kind === 'recipe'}
      <dl class="mt-4 grid max-w-xl grid-cols-3 gap-2">
        <div class="readout"><dt class="readout-label">{t(locale, 'recipes.time')}</dt><dd class="readout-value text-base">{formatNumber(recipe.timeCost, locale)}</dd></div>
        <div class="readout"><dt class="readout-label">{t(locale, 'recipes.coin')}</dt><dd class="readout-value text-base">{formatNumber(recipe.coinCost, locale)}</dd></div>
        <div class="readout"><dt class="readout-label">{t(locale, 'recipes.exp')}</dt><dd class="readout-value text-base">{formatNumber(recipe.exp, locale)}</dd></div>
      </dl>
    {/if}
  </section>

  {#if recipe.costs.length}
    <section id="costs" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'recipes.costs')}</h2>
      <ItemTiles items={recipe.costs} {locale} />
    </section>
  {/if}

  {#if recipe.rewards.length}
    <section id="rewards" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'recipes.rewards')}</h2>
      <ItemTiles items={recipe.rewards} {locale} />
    </section>
  {/if}
</EntityDetailLayout>
