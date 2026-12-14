<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, formatNumber, formatPermilleAsPercent, rarityLabel } from '#lib/format';
  import { attributeForField } from '#lib/attribute-registry';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Provenance from '#lib/components/Provenance.svelte';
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
  subtitle={`ID ${card.id}`}
  {locale}
  {tabs}
  split
>
  {#snippet media()}
    <SplashArt
      assets={card.assets}
      kind="tidemark"
      title={name.text ?? ''}
      {locale}
      rarity={card.rareLevel}
      className="aspect-[4/3] w-full sm:aspect-[16/10] lg:aspect-[4/3]"
      fit="contain"
      showBadge={false}
      loading="eager"
      allowModeToggle
    />
  {/snippet}

  {#snippet chips()}
    {#if name.fallback}<span class="chip chip-missing">{t(locale, 'common.original')}</span>{/if}
    <span class="chip chip-gold">{rarityLabel(card.rareLevel)}</span>
    <span class="text-xs text-foam-500">{t(locale, 'tidemarks.linkedCharacter')}:</span>
    {#if card.hero}
      <a href={card.hero.path} class="chip chip-ember hover:border-crimson-400">{heroName.text ?? t(locale, 'characters.title')}</a>
    {:else}
      <span class="chip chip-missing">{t(locale, 'tidemarks.noHero')}</span>
    {/if}
    <span class="chip">{formatNumber(card.counts.levels, locale)} {t(locale, 'common.levels')}</span>
    <span class="chip">{card.counts.talents} {t(locale, 'tidemarks.talents')}</span>
  {/snippet}

  <section class="panel p-4 sm:p-5">
    <p class="max-w-3xl text-sm leading-5 text-foam-300">
      {#if description.text}
        {description.text}
        {#if description.fallback}<span class="ml-1 text-[9px] text-foam-500">ZH</span>{/if}
      {:else}
        <span class="text-foam-500">{t(locale, 'common.noData')}</span>
      {/if}
    </p>
  </section>

  <section id="equip-effect" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'tidemarks.equipEffect')}</h2>
    <p class="mb-2 text-xs text-foam-500">{t(locale, 'tidemarks.equipEffectDesc')}</p>
    {#if card.equipDesc.length}
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-[240px_minmax(0,1fr)]">
        <RangeControl id="equip-tier" label={t(locale, 'tidemarks.equipEffect')} min={0} max={maxTier} bind:value={tier} />
        <div class="rounded-md border border-hull-600/60 bg-hull-900/50 p-3 text-sm leading-6 text-foam-200">
          {#if tierValue.text}
            {tierValue.text}
            {#if tierValue.fallback}<span class="ml-1 text-[9px] text-foam-500">ZH</span>{/if}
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
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-[240px_minmax(0,1fr)]">
        <RangeControl id="tide-level" label={t(locale, 'common.level')} min={1} max={maxLevel} bind:value={level} />
        <div class="rounded-md border border-hull-600/60 bg-hull-900/50 p-2.5">
          <StatList items={[...baseStats, ...levelPercentStats]} />
        </div>
      </div>
      <details class="mt-2 rounded-md border border-hull-600/60 bg-hull-950/40">
        <summary class="px-3 py-2 text-xs text-foam-300">{t(locale, 'characters.levelTableToggle')} · {card.levels.length}</summary>
        <div class="max-h-[24rem] overflow-auto border-t border-hull-600/50">
          <table class="data-table">
            <caption class="sr-only">{t(locale, 'tidemarks.levels')}</caption>
            <thead><tr><th>Lv</th><th>HP</th><th>ATK</th><th>DEF</th><th>HP‰</th></tr></thead>
            <tbody>
              {#each card.levels as row}
                <tr>
                  <td>{row.Level}</td>
                  <td>{formatNumber(row.AttrTypeHp, locale)}</td>
                  <td>{formatNumber(row.AttrTypeAtt, locale)}</td>
                  <td>{formatNumber(row.AttrTypeDef, locale)}</td>
                  <td>{formatNumber(row.AttrTypeHpPerMil, locale)}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </details>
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
          {#if breakDes.text}<p class="mb-2 text-xs leading-5 text-foam-300">{breakDes.text}{#if breakDes.fallback}<span class="ml-1 text-[9px] text-foam-500">ZH</span>{/if}</p>{/if}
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
    <Provenance entity={card} {locale} />
    {#if story.text}
      <details class="panel-flat p-3" open>
        <summary class="text-xs font-medium text-foam-300">{t(locale, 'tidemarks.story')}</summary>
        <div class="prose-data mt-2 max-h-[30rem] overflow-auto whitespace-pre-wrap text-xs leading-5 text-foam-300">{story.text}</div>
      </details>
    {/if}
    {#if baseinfo.text}
      <section class="panel-flat p-3">
        <h3 class="mb-1 font-mono text-2xs font-medium uppercase tracking-wider text-foam-400">{t(locale, 'tidemarks.baseinfo')}</h3>
        <p class="whitespace-pre-wrap text-xs leading-5 text-foam-400">{baseinfo.text}</p>
      </section>
    {/if}
  {/snippet}
</EntityDetailLayout>
