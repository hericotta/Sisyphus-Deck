<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName, formatNumber, rarityLabel, recipeKindLabel } from '#lib/format';
  import { lifeSkillTypeLabel } from '#lib/enum-display';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import Provenance from '#lib/components/Provenance.svelte';
  import JsonBlock from '#lib/components/JsonBlock.svelte';
  import CandidateLinks from '#lib/components/CandidateLinks.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let recipe = $derived(data.recipe);
  let name = $derived(displayName(recipe, locale));
  let description = $derived(display(recipe.description, locale));
  let costs = $derived(recipe.costs ?? recipe.deduct ?? []);
  let unlockFields = $derived(
    recipe.unlock?.length ? ([...new Set(recipe.unlock.flatMap((row: any) => Object.keys(row)))] as string[]) : []
  );

  let tabs = $derived([
    { id: 'overview', label: t(locale, 'detail.tab.overview') },
    { id: 'costs', label: t(locale, 'recipes.costs'), count: costs.length },
    { id: 'rewards', label: t(locale, 'recipes.rewards'), count: recipe.rewards.length },
    { id: 'unlock', label: t(locale, 'recipes.unlock'), count: recipe.unlock?.length ?? 0 },
    { id: 'source', label: t(locale, 'detail.tab.source') }
  ]);
</script>

<svelte:head><title>{name.text ?? recipe.comment ?? `Recipe #${recipe.id}`} · {t(locale, 'recipes.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="ledger"
  domain="cargo"
  eyebrow={t(locale, 'recipes.title')}
  title={name.text ?? recipe.comment ?? `Recipe #${recipe.id}`}
  subtitle={`ID ${recipe.id}`}
  {locale}
  {tabs}
>
  {#snippet chips()}
    {#if name.fallback}<span class="chip chip-missing">{t(locale, 'common.original')}</span>{/if}
    <span class="chip chip-gold">{recipeKindLabel(locale, recipe.kind)}</span>
    {#if recipe.rareLevel !== null}<span class="chip">{rarityLabel(recipe.rareLevel)}</span>{/if}
    {#if recipe.icon}<span class="chip font-mono">{recipe.icon}</span>{/if}
  {/snippet}

  <section id="overview" class="detail-section panel p-4 sm:p-5">
    <h2 class="section-title mb-2">{t(locale, 'detail.tab.overview')}</h2>
    <p class="max-w-3xl text-sm leading-5 text-foam-300">
      {#if description.text}
        {description.text}
        {#if description.fallback}<span class="ml-1 text-[9px] text-foam-500">ZH</span>{/if}
      {:else}
        <span class="text-foam-500">{t(locale, 'common.noData')}</span>
      {/if}
    </p>

    <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {#if recipe.kind === 'recipe'}
        <div class="readout"><p class="readout-label">{t(locale, 'common.rarity')}</p><p class="readout-value text-base">{recipe.rareLevel ?? '—'}</p></div>
        <div class="readout"><p class="readout-label">{t(locale, 'recipes.lifeSkill')}</p><p class="readout-value text-base">{lifeSkillTypeLabel(locale, recipe.lifeSkillType)}</p></div>
        <div class="readout"><p class="readout-label">{t(locale, 'recipes.building')}</p><p class="readout-value text-base">{recipe.building ?? '—'}</p></div>
        <div class="readout"><p class="readout-label">{t(locale, 'recipes.time')}</p><p class="readout-value text-base">{formatNumber(recipe.timeCost, locale)}</p></div>
        <div class="readout"><p class="readout-label">{t(locale, 'recipes.coin')}</p><p class="readout-value text-base">{formatNumber(recipe.coinCost, locale)}</p></div>
        <div class="readout"><p class="readout-label">{t(locale, 'recipes.exp')}</p><p class="readout-value text-base">{formatNumber(recipe.exp, locale)}</p></div>
      {:else}
        <div class="readout"><p class="readout-label">{t(locale, 'recipes.category')}</p><p class="readout-value text-base">{recipe.category ?? '—'}</p></div>
        <div class="readout"><p class="readout-label">{t(locale, 'recipes.mode')}</p><p class="readout-value text-base">{recipe.mode ?? '—'}</p></div>
        <div class="readout"><p class="readout-label">{t(locale, 'recipes.item')}</p><p class="readout-value text-base">{recipe.itemId ?? '—'}</p></div>
        <div class="readout"><p class="readout-label">ItemCompose ID</p><p class="readout-value text-base">{recipe.id}</p></div>
      {/if}
    </div>

    {#if recipe.targetCandidates?.length}
      <div class="mt-4">
        <h3 class="mb-2 font-mono text-2xs font-semibold uppercase tracking-wider text-foam-500">{t(locale, 'recipes.item')}</h3>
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
          <thead><tr><th>{t(locale, 'common.type')}</th><th>ID</th><th>{t(locale, 'drops.num')}</th><th>{t(locale, 'items.candidateMatches')}</th></tr></thead>
          <tbody>
            {#each costs as cost}
              <tr>
                <td class="font-mono text-2xs text-foam-500">{cost.type ?? '—'}</td>
                <td class="font-mono text-2xs text-foam-300">{cost.id ?? '—'}</td>
                <td>{cost.num ?? '—'}</td>
                <td><CandidateLinks candidates={cost.candidates} {locale} /></td>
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
          <thead><tr><th>{t(locale, 'common.type')}</th><th>ID</th><th>{t(locale, 'drops.num')}</th><th>{t(locale, 'items.candidateMatches')}</th></tr></thead>
          <tbody>
            {#each recipe.rewards as reward}
              <tr>
                <td class="font-mono text-2xs text-foam-500">{reward.type ?? '—'}</td>
                <td class="font-mono text-2xs text-foam-300">{reward.id ?? '—'}</td>
                <td>{reward.num ?? '—'}</td>
                <td><CandidateLinks candidates={reward.candidates} {locale} /></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <EmptyState icon="package" title={t(locale, 'common.noData')} />
    {/if}
  </section>

  <section id="unlock" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'recipes.unlock')}</h2>
    {#if recipe.unlock?.length}
      <div class="table-wrap">
        <table class="data-table">
          <caption class="sr-only">{t(locale, 'recipes.unlock')}</caption>
          <thead>
            <tr>
              {#each unlockFields as field}<th>{field}</th>{/each}
            </tr>
          </thead>
          <tbody>
            {#each recipe.unlock as unlock}
              <tr>
                {#each unlockFields as field}
                  <td class="font-mono text-2xs text-foam-300">{unlock[field] ?? '—'}</td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p class="mt-2 text-2xs text-foam-500">{t(locale, 'recipes.unlockNote')}</p>
    {:else}
      <p class="text-xs text-foam-500">{t(locale, 'common.noData')}</p>
    {/if}
  </section>

  <section id="source" class="detail-section">
    <JsonBlock value={recipe.raw} {locale} label={`${recipe.kind} #${recipe.id} · raw JSON`} />
  </section>

  {#snippet aside()}
    <Provenance entity={recipe} {locale} />
    <section class="panel-flat p-3">
      <h3 class="mb-2 font-mono text-2xs font-semibold uppercase tracking-wider text-foam-500">{t(locale, 'common.notes')}</h3>
      <ul class="space-y-2 text-xs leading-5 text-foam-400">
        <li>{t(locale, 'recipes.rewardList')}: {recipe.rewards.length} · {t(locale, 'recipes.deductList')}: {costs.length}</li>
        <li>{t(locale, 'common.candidate')} links are ID/name matches, not confirmed material relationships.</li>
        <li>{t(locale, 'common.originalKey')}: <span class="font-mono">{recipe.name?.key ?? '—'}</span></li>
      </ul>
    </section>
  {/snippet}
</EntityDetailLayout>
