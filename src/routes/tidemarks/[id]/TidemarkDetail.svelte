<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, rarityLabel, rarityStyle } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import LinkTile from '#lib/components/LinkTile.svelte';
  import SplashArt from '#lib/components/SplashArt.svelte';
  import RangeControl from '#lib/components/RangeControl.svelte';
  import LevelStats from '#lib/components/LevelStats.svelte';
  import { attributeColumns, attributeStats } from '#lib/components/StatTables.svelte';
  import StatTable from '#lib/components/StatTable.svelte';
  import UpgradePlanner from '#lib/components/UpgradePlanner.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let card = $derived(data.card);
  let name = $derived(display(card.name, locale));
  let description = $derived(display(card.description, locale));
  let story = $derived(display(card.story, locale));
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

  let maxTier = $derived(Math.max(0, card.equipDesc.length - 1));
  let tier = $state(0);
  let selectedTier = $derived(card.equipDesc.find((row: any) => row.tier === tier) ?? card.equipDesc[0] ?? null);
  let tierValue = $derived(display(selectedTier?.value, locale));

  let tabs = $derived([
    ...(card.exclusiveTalents?.length ? [{ id: 'talent', label: t(locale, 'tidemarks.talent') }] : []),
    ...(card.levels.length ? [{ id: 'equip-effect', label: t(locale, 'tidemarks.equipEffect') }] : []),
    ...(card.upgrade?.levels?.length ? [{ id: 'planner', label: t(locale, 'planner.title') }] : []),
    ...(story.text ? [{ id: 'story', label: t(locale, 'tidemarks.story') }] : [])
  ]);
</script>

<svelte:head><title>{name.text ?? t(locale, 'tidemarks.title')} · {t(locale, 'tidemarks.title')}</title></svelte:head>

{#snippet equipEffect()}
  <section id="equip-effect" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'tidemarks.equipEffect')}</h2>
    <p class="mb-2 text-xs text-foam-500"><RubyText text={t(locale, 'tidemarks.equipEffectDesc')} /></p>
    {#if card.equipDesc.length}
      <p class="text-sm leading-6 text-foam-200">
        {#if tierValue.text}
          <RubyText text={tierValue.text} />
        {:else}
          <span class="text-foam-500">{t(locale, 'tidemarks.noDesc')}</span>
        {/if}
      </p>
      <div class="mt-2 max-w-xs">
        <RangeControl id="equip-tier" label={t(locale, 'tidemarks.tier')} min={0} max={maxTier} bind:value={tier} />
      </div>
    {:else}
      <EmptyState icon="cards" title={t(locale, 'tidemarks.noDesc')} />
    {/if}
  </section>
{/snippet}

<EntityDetailLayout
  archetype="collectible"
  domain="crew"
  eyebrow={t(locale, 'tidemarks.title')}
  title={name.text ?? t(locale, 'tidemarks.title')}
  {locale}
  {tabs}
  near={data.near}
  place={data.place}
  ghost="Tidemark"
>
  {#snippet media()}
    <SplashArt
      assets={card.assets}
      kind="tidemark"
      title={name.text ?? ''}
      {locale}
      fit="contain"
      width={card.assets.subStaticSize?.w}
      height={card.assets.subStaticSize?.h}
      showBadge={false}
      loading="eager"
      allowModeToggle
    />
  {/snippet}

  {#snippet chips()}
    <span class="chip chip-rarity" style={rarityStyle(card.rareLevel)}><RubyText text={rarityLabel(card.rareLevel, locale)} /></span>
    {#if card.hero}
      <span class="text-xs text-foam-500">{t(locale, 'tidemarks.linkedCharacter')}:</span>
      <a href={card.hero.path} class="chip chip-ember hover:border-crimson-400"><RubyText text={heroName.text ?? t(locale, 'characters.title')} /></a>
    {/if}
  {/snippet}

  {#snippet heroBody()}
    <p class="rounded-lg border border-hull-600/50 bg-hull-900/70 p-4 text-sm leading-6 text-foam-200 backdrop-blur-sm">
      {#if description.text}
        <RubyText text={description.text} />
      {:else}
        <span class="text-foam-500">{t(locale, 'common.noData')}</span>
      {/if}
    </p>
  {/snippet}

  {#snippet heroSide()}
    {#if card.levels.length}
      <LevelStats bind:level max={maxLevel} items={attributeStats(card.levels, selectedLevel, locale)} tabs={tableTabs} {locale}>
        {#snippet table(tab)}
          {#if tab === 'levels'}
            <StatTable rows={card.levels} columns={levelColumns} caption={t(locale, 'tidemarks.levels')} {locale} highlight={(row) => row.Level === level} />
          {:else}
            <StatTable rows={breakRows} columns={breakColumns} caption={t(locale, 'tidemarks.breaks')} {locale} />
          {/if}
        {/snippet}
      </LevelStats>
    {:else}
      <!-- No stats yet: the effect stands in their place. -->
      {@render equipEffect()}
      <p class="mt-4 border-t border-hull-600/50 pt-3 text-xs text-foam-500">{t(locale, 'characters.noLevels')}</p>
    {/if}
    {#if card.outfit}
      <div class="mt-3">
        <LinkTile href={card.outfit.path} title={t(locale, 'tidemarks.outfit')} subtitle={t(locale, 'tidemarks.outfitWhen')} src={card.outfit.imageSrc} icon="users" size={52} />
      </div>
    {/if}
  {/snippet}

  {#if card.exclusiveTalents?.length}
    <section id="talent" class="detail-section">
      <h2 class="section-title mb-2"><RubyText text={t(locale, 'tidemarks.talent')} /></h2>
      <div class="space-y-2">
        {#each card.exclusiveTalents as talent (talent.id)}
          {@const desc = display(talent.description, locale).text ?? ''}
          {@const lines = desc.split('\n')}
          <div class="rounded-md border border-hull-600/60 bg-hull-900/50 p-3">
            <p class="text-sm font-semibold text-foam-50"><RubyText text={display(talent.name, locale).text ?? '—'} /></p>
            {#if lines.length > 1}<p class="mt-1 text-xs italic text-foam-400"><RubyText text={lines[0]} /></p>{/if}
            <p class="mt-1 whitespace-pre-line text-sm leading-6 text-foam-200"><RubyText text={lines.length > 1 ? lines.slice(1).join('\n') : desc} /></p>
          </div>
        {/each}
      </div>
    </section>
  {/if}

  {#if card.levels.length}{@render equipEffect()}{/if}

  {#if card.upgrade?.levels?.length}
    <section id="planner" class="detail-section">
      <h2 class="section-title mb-3">{t(locale, 'planner.title')}</h2>
      {#key card.id}<UpgradePlanner upgrade={card.upgrade} id={card.id} {locale} kind="tidemark" />{/key}
    </section>
  {/if}

  {#if story.text}
  <section id="story" class="detail-section">
    <h2 class="section-title mb-2"><RubyText text={t(locale, 'tidemarks.story')} /></h2>
    <div class="panel-flat px-4 py-4 sm:px-6"><div class="story-body"><RubyText text={story.text} /></div></div>
  </section>
  {/if}
</EntityDetailLayout>
