<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, formatNumber, formatPermilleAsPercent, rarityLabel, rarityStyle, rangeFill } from '#lib/format';
  import { attributeForField, attributeLabel } from '#lib/attribute-registry';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import SplashArt from '#lib/components/SplashArt.svelte';
  import RangeControl from '#lib/components/RangeControl.svelte';
  import StatList from '#lib/components/StatList.svelte';
  import StatTables, { attributeColumns } from '#lib/components/StatTables.svelte';
  import StatTable from '#lib/components/StatTable.svelte';
  import UpgradePlanner from '#lib/components/UpgradePlanner.svelte';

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

  // Level and breakthrough tables open from the Level panel, like on character pages.
  let levelColumns = $derived([
    { field: 'Level', label: t(locale, 'common.level') },
    ...attributeColumns(card.levels, locale)
  ]);
  let breakRows = $derived(
    card.breaks.map((row: any) => ({ ...row, text: display(row.starDesValue, locale).text ?? '—' }))
  );
  let breakColumns = $derived([
    { field: 'BreakLevel', label: '#' },
    { field: 'HeroLevelUpLimit', label: t(locale, 'tidemarks.heroLevelLimit') },
    ...attributeColumns(card.breaks, locale, ['HeroLevelUpLimit']),
    ...(breakRows.some((row: any) => row.text !== '—') ? [{ field: 'text', label: t(locale, 'common.description') }] : [])
  ]);
  let tableTabs = $derived([
    ...(card.levels.length ? [{ id: 'levels', label: t(locale, 'tidemarks.levels'), count: card.levels.length }] : []),
    ...(card.breaks.length ? [{ id: 'breaks', label: t(locale, 'tidemarks.breaks'), count: card.breaks.length }] : [])
  ]);

  // Base stats at the selected level.
  let baseStats = $derived([
    { label: t(locale, 'attr.hp'), value: formatNumber(selectedLevel?.AttrTypeHp, locale) },
    { label: t(locale, 'attr.atk'), value: formatNumber(selectedLevel?.AttrTypeAtt, locale) },
    { label: t(locale, 'attr.def'), value: formatNumber(selectedLevel?.AttrTypeDef, locale) }
  ]);

  // Percentage attributes are discovered from the Tidemark's own level rows -
  // never hardcoded to one attribute. Different Tidemarks carry HP%, ATK% or
  // CRIT% (some carry none), so the columns/labels follow the source data.
  function percentLabel(field: string): string {
    const def = attributeForField(field);
    return def ? attributeLabel(def, locale) : t(locale, 'attr.unknown');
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
    ...(card.exclusiveTalents?.length ? [{ id: 'talent', label: t(locale, 'tidemarks.talent') }] : []),
    { id: 'equip-effect', label: t(locale, 'tidemarks.equipEffect') },
    ...(card.upgrade?.levels?.length ? [{ id: 'planner', label: t(locale, 'planner.title') }] : []),
    ...(story.text ? [{ id: 'story', label: t(locale, 'tidemarks.story') }] : [])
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
    <span class="chip chip-rarity" style={rarityStyle(card.rareLevel)}>{rarityLabel(card.rareLevel)}</span>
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
      <div class="flex items-center gap-1.5">
        <span class="chip chip-ember tabular-nums">{level}</span>
        <StatTables tabs={tableTabs} label={t(locale, 'characters.statTables')} {locale}>
          {#snippet content(tab)}
            {#if tab === 'levels'}
              <StatTable rows={card.levels} columns={levelColumns} caption={t(locale, 'tidemarks.levels')} {locale} highlight={(row) => row.Level === level} />
            {:else}
              <StatTable rows={breakRows} columns={breakColumns} caption={t(locale, 'tidemarks.breaks')} {locale} />
            {/if}
          {/snippet}
        </StatTables>
      </div>
    </div>
    {#if card.levels.length}
      <input
        type="range"
        class="range mt-4"
        min={1}
        max={maxLevel}
        style:--fill={rangeFill(level, 1, maxLevel)}
        bind:value={level}
        aria-label={t(locale, 'common.level')}
      />
      <div class="range-scale mb-3 mt-1"><span>1</span><span>{maxLevel}</span></div>
      <StatList items={[...baseStats, ...levelPercentStats]} />
    {:else}
      <p class="mt-3 text-xs text-foam-500">{t(locale, 'characters.noLevels')}</p>
    {/if}
  {/snippet}

  {#if card.exclusiveTalents?.length}
    <section id="talent" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'tidemarks.talent')}</h2>
      <div class="space-y-2">
        {#each card.exclusiveTalents as talent (talent.id)}
          {@const desc = display(talent.description, locale).text ?? ''}
          {@const lines = desc.split('\n')}
          <div class="rounded-md border border-hull-600/60 bg-hull-900/50 p-3">
            <p class="text-sm font-semibold text-foam-50">{display(talent.name, locale).text ?? '—'}</p>
            {#if lines.length > 1}<p class="mt-1 text-xs italic text-foam-400">{lines[0]}</p>{/if}
            <p class="mt-1 whitespace-pre-line text-sm leading-6 text-foam-200">{lines.length > 1 ? lines.slice(1).join('\n') : desc}</p>
          </div>
        {/each}
      </div>
    </section>
  {/if}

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

  {#if card.upgrade?.levels?.length}
    <section id="planner" class="detail-section">
      <h2 class="section-title mb-3">{t(locale, 'planner.title')}</h2>
      {#key card.id}<UpgradePlanner upgrade={card.upgrade} {locale} kind="tidemark" />{/key}
    </section>
  {/if}

  {#if story.text}
  <section id="story" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'tidemarks.story')}</h2>
    <div class="panel-flat px-4 py-4 sm:px-6"><div class="story-body">{story.text}</div></div>
  </section>
  {/if}

  {#snippet aside()}
    {#if baseinfo.text}
      <section class="panel-flat p-4">
        <h3 class="mb-2 text-sm font-semibold text-foam-100">{t(locale, 'tidemarks.baseinfo')}</h3>
        <p class="whitespace-pre-line text-xs leading-6 text-foam-300">{baseinfo.text}</p>
      </section>
    {/if}
  {/snippet}
</EntityDetailLayout>
