<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, formatNumber, formatPermilleAsPercent, rarityLabel } from '#lib/format';
  import { attributeForField } from '#lib/attribute-registry';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import SplashArt from '#lib/components/SplashArt.svelte';
  import RangeControl from '#lib/components/RangeControl.svelte';
  import StatList from '#lib/components/StatList.svelte';
  import StatChips from '#lib/components/StatChips.svelte';
  import TidemarkTalent from '#lib/components/TidemarkTalent.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let card = $derived(data.card);
  let name = $derived(display(card.name, locale));
  let description = $derived(display(card.description, locale));
  let story = $derived(display(card.story, locale));
  let baseinfo = $derived(display(card.baseinfo, locale));
  let heroName = $derived(display(card.hero?.name, locale));

  let maxLevel = $derived(Math.max(1, card.levels.length));
  let level = $state(1);
  let selectedLevel = $derived(card.levels.find((row: any) => row.Level === level) ?? card.levels[0] ?? null);

  let maxBreak = $derived(Math.max(0, card.breaks.length - 1));
  let breakLevel = $state(0);
  let selectedBreak = $derived(card.breaks.find((row: any) => row.BreakLevel === breakLevel) ?? card.breaks[0] ?? null);
  let breakDes = $derived(display(selectedBreak?.starDesValue, locale));

  // Base stats at the selected level.
  let baseStats = $derived([
    { label: 'HP', value: formatNumber(selectedLevel?.AttrTypeHp, locale) },
    { label: 'ATK', value: formatNumber(selectedLevel?.AttrTypeAtt, locale) },
    { label: 'DEF', value: formatNumber(selectedLevel?.AttrTypeDef, locale) }
  ]);

  // Percentage attributes are discovered from the Tidemark's own level rows -
  // never hardcoded to one attribute. Different Tidemarks carry HP%, ATK% or
  // CRIT% (some carry none), so the columns/labels follow the source data.
  function percentLabel(field: string): string {
    const def = attributeForField(field);
    return def ? t(locale, def.key) : t(locale, 'attr.unknown');
  }
  let percentFields = $derived(
    card.levels.length
      ? Object.keys(card.levels[0]).filter(
          (field) => /^AttrType.*Mil$/.test(field) && card.levels.some((row: any) => Number(row[field]) !== 0)
        )
      : []
  );
  let levelPercentStats = $derived(
    percentFields
      .map((field) => ({ field, label: percentLabel(field), raw: Number(selectedLevel?.[field]) || 0 }))
      .filter((entry) => entry.raw !== 0)
      .map((entry) => ({ label: entry.label, value: formatPermilleAsPercent(entry.raw, locale) }))
  );

  let maxTier = $derived(Math.max(0, card.equipDesc.length - 1));
  let tier = $state(0);
  let selectedTier = $derived(card.equipDesc.find((row: any) => row.tier === tier) ?? card.equipDesc[0] ?? null);
  let tierValue = $derived(display(selectedTier?.value, locale));

  let tabs = $derived([
    { id: 'equip-effect', label: t(locale, 'tidemarks.equipEffect') },
    { id: 'levels', label: t(locale, 'tidemarks.levels'), count: card.levels.length },
    { id: 'breaks', label: t(locale, 'tidemarks.breaks'), count: card.breaks.length },
    { id: 'talents', label: t(locale, 'tidemarks.talents'), count: card.talents.length }
  ]);
</script>

<svelte:head><title>{name.text ?? t(locale, 'tidemarks.title')} · {t(locale, 'tidemarks.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="collectible"
  domain="crew"
  eyebrow={t(locale, 'tidemarks.title')}
  title={name.text ?? t(locale, 'tidemarks.title')}
  {locale}
  {tabs}
>
  {#snippet media()}
    <SplashArt
      assets={card.assets}
      kind="tidemark"
      title={name.text ?? ''}
      {locale}
      fit="contain"
      showBadge={false}
      loading="eager"
      allowModeToggle
    />
  {/snippet}

  {#snippet chips()}
    <span class="chip chip-gold">{rarityLabel(card.rareLevel)}</span>
    {#if card.hero}
      <span class="text-xs text-foam-500">{t(locale, 'tidemarks.linkedCharacter')}:</span>
      <a href={card.hero.path} class="chip chip-ember hover:border-crimson-400">{heroName.text ?? t(locale, 'characters.title')}</a>
    {/if}
  {/snippet}

  {#snippet heroBody()}
    <p class="rounded-lg border border-hull-600/50 bg-hull-900/70 p-4 text-sm leading-6 text-foam-200 backdrop-blur-sm">
      {#if description.text}
        {description.text}
      {:else}
        <span class="text-foam-500">{t(locale, 'common.noData')}</span>
      {/if}
    </p>
  {/snippet}

  {#snippet heroSide()}
    <div class="flex items-center justify-between gap-2 border-b border-hull-600/50 pb-2">
      <h2 class="font-display text-lg text-foam-100">{t(locale, 'common.level')}</h2>
      <span class="chip chip-ember tabular-nums">{level}</span>
    </div>
    {#if card.levels.length}
      <input
        type="range"
        class="mt-4 h-6 w-full cursor-pointer accent-crimson-500"
        min={1}
        max={maxLevel}
        bind:value={level}
        aria-label={t(locale, 'common.level')}
      />
      <div class="mb-3 flex justify-between text-[10px] tabular-nums text-foam-500"><span>1</span><span>{maxLevel}</span></div>
      <StatList items={[...baseStats, ...levelPercentStats]} />
    {:else}
      <p class="mt-3 text-xs text-foam-500">{t(locale, 'characters.noLevels')}</p>
    {/if}
  {/snippet}

  <section id="equip-effect" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'tidemarks.equipEffect')}</h2>
    <p class="mb-2 text-xs text-foam-500">{t(locale, 'tidemarks.equipEffectDesc')}</p>
    {#if card.equipDesc.length}
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-[240px_minmax(0,1fr)]">
        <RangeControl id="equip-tier" label={t(locale, 'tidemarks.equipEffect')} min={0} max={maxTier} bind:value={tier} />
        <div class="rounded-md border border-hull-600/60 bg-hull-900/50 p-3 text-sm leading-6 text-foam-200">
          {#if tierValue.text}
            {tierValue.text}

          {:else}
            <span class="text-foam-500">{t(locale, 'tidemarks.noDesc')}</span>
          {/if}
        </div>
      </div>
    {:else}
      <EmptyState icon="layers" title={t(locale, 'tidemarks.noDesc')} />
    {/if}
  </section>

  <section id="levels" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'tidemarks.levels')}</h2>
    {#if card.levels.length}
      <div class="max-h-[24rem] overflow-auto rounded-lg border border-hull-600/70">
          <table class="data-table">
            <caption class="sr-only">{t(locale, 'tidemarks.levels')}</caption>
            <thead class="sticky top-0"><tr><th>{t(locale, 'common.level')}</th><th>HP</th><th>ATK</th><th>DEF</th></tr></thead>
            <tbody>
              {#each card.levels as row}
                <tr class={row.Level === level ? 'bg-crimson-500/10' : ''}>
                  <td>{row.Level}</td>
                  <td>{formatNumber(row.AttrTypeHp, locale)}</td>
                  <td>{formatNumber(row.AttrTypeAtt, locale)}</td>
                  <td>{formatNumber(row.AttrTypeDef, locale)}</td>
                </tr>
              {/each}
            </tbody>
          </table>
      </div>
    {:else}
      <EmptyState icon="activity" title={t(locale, 'characters.noLevels')} />
    {/if}
  </section>

  <section id="breaks" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'tidemarks.breaks')}</h2>
    {#if card.breaks.length}
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-[240px_minmax(0,1fr)]">
        <RangeControl id="tide-break" label={t(locale, 'tidemarks.breakLevel')} min={0} max={maxBreak} bind:value={breakLevel} />
        <div class="rounded-md border border-hull-600/60 bg-hull-900/50 p-2.5">
          <p class="mb-1 text-xs text-foam-400">{t(locale, 'tidemarks.heroLevelLimit')}: <b class="text-foam-100">{selectedBreak?.HeroLevelUpLimit ?? '—'}</b></p>
          {#if breakDes.text}<p class="mb-2 text-xs leading-5 text-foam-300">{breakDes.text}</p>{/if}
          <StatChips value={selectedBreak} {locale} columns={3} skip={["HeroLevelUpLimit", "DeductList", "StarDes"]} />
        </div>
      </div>
    {:else}
      <EmptyState icon="activity" />
    {/if}
  </section>

  <section id="talents" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'tidemarks.talents')}</h2>
    {#if card.talents.length}
      <div class="space-y-2">
        {#each card.talents as talent}
          <TidemarkTalent {talent} {locale} />
        {/each}
      </div>
    {:else}
      <EmptyState icon="sparkles" title={t(locale, 'tidemarks.noTalents')} />
    {/if}
  </section>

  {#snippet aside()}
    {#if story.text}
      <details class="panel-flat p-3" open>
        <summary class="text-xs font-medium text-foam-300">{t(locale, 'tidemarks.story')}</summary>
        <div class="prose-data mt-2 max-h-[30rem] overflow-auto whitespace-pre-wrap text-xs leading-5 text-foam-300">{story.text}</div>
      </details>
    {/if}
    {#if baseinfo.text}
      <section class="panel-flat p-3">
        <h3 class="mb-1 text-sm font-semibold text-foam-200">{t(locale, 'tidemarks.baseinfo')}</h3>
        <p class="whitespace-pre-wrap text-xs leading-5 text-foam-400">{baseinfo.text}</p>
      </section>
    {/if}
  {/snippet}
</EntityDetailLayout>
