<script lang="ts">
  import { t, tf, type Locale, type TranslationKey } from '#lib/i18n';
  import { display, displayName, formatNumber } from '#lib/format';
  import { enemyTierLabel } from '#lib/enum-display';
  import ItemTiles from '#lib/components/ItemTiles.svelte';
  import LinkTile from '#lib/components/LinkTile.svelte';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import LevelStats from '#lib/components/LevelStats.svelte';
  import { attributeColumns, attributeStats } from '#lib/components/StatTables.svelte';
  import RoleIcon from '#lib/components/RoleIcon.svelte';
  import StatTable from '#lib/components/StatTable.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let enemy = $derived(data.enemy);
  let name = $derived(displayName(enemy, locale));
  let description = $derived(display(enemy.description, locale));
  let maxLevel = $derived(enemy.levels.at(-1)?.level ?? 1);
  let level = $state(1);
  let levelRow = $derived(enemy.levels.find((row: any) => row.level === level) ?? enemy.levels[0]);
  let levelColumns = $derived([{ field: 'level', label: t(locale, 'common.level') }, ...attributeColumns(enemy.levels, locale)]);

  // The unit table counts in thousandths of a metre and in hundredths of a percent.
  const metres = (value: number) => formatNumber(value / 1000, locale);
  let facts = $derived([
    { label: t(locale, 'enemies.searchRadius'), value: `${metres(enemy.unit.searchRadius)} m` },
    { label: t(locale, 'enemies.moveSpeed'), value: `${metres(enemy.unit.moveSpeed)} m/s` },
    { label: t(locale, 'enemies.physResist'), value: `${formatNumber(enemy.unit.physResist / 100, locale)}%` },
    { label: t(locale, 'enemies.magicResist'), value: `${formatNumber(enemy.unit.magicResist / 100, locale)}%` },
    ...enemy.cooldowns.map((entry: any, index: number) => ({
      label: entry.slot === 'attack' ? t(locale, 'enemies.attackCooldown') : tf(locale, 'enemies.skillCooldown', { 0: index }),
      value: `${formatNumber(Math.round(entry.seconds * 10) / 10, locale)}s`
    }))
  ]);

  let tabs = $derived(
    [
      { id: 'overview', label: t(locale, 'detail.tab.overview'), show: true },
      { id: 'skills', label: t(locale, 'detail.tab.skills'), count: enemy.skills.length, show: enemy.skills.length },
      { id: 'stages', label: t(locale, 'detail.tab.stages'), count: enemy.stages.length, show: enemy.stages.length },
      { id: 'drops', label: t(locale, 'drops.title'), count: enemy.drops.length, show: enemy.drops.length },
      { id: 'versions', label: t(locale, 'enemies.versions'), count: enemy.versions.length, show: enemy.versions.length }
    ].filter((tab) => tab.show)
  );
  const modeLabel = (mode: string | null) => (mode ? t(locale, `enemies.version.${mode}` as TranslationKey) : '');
</script>

<svelte:head><title>{name.text ?? t(locale, 'enemies.title')} · {t(locale, 'enemies.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="dossier"
  domain="voyage"
  eyebrow={t(locale, 'enemies.title')}
  title={name.text ?? t(locale, 'enemies.title')}
  thumb={enemy.iconSrc}
  thumbIcon="skull"
  {locale}
  {tabs}
  near={data.near}
  place={data.place}
>
  {#snippet chips()}
    {#if enemy.rating}<span class="chip {enemy.rating === 3 ? 'chip-ember' : enemy.rating === 2 ? 'chip-gold' : ''}"><RubyText text={enemyTierLabel(locale, enemy.rating)} /></span>{/if}
    {#if enemy.role}<span class="chip"><RoleIcon role={enemy.role.key} size={14} className="mr-1" /><RubyText text={display(enemy.role.name, locale).text} /></span>{/if}
    {#if enemy.mode}<span class="chip chip-jade"><RubyText text={modeLabel(enemy.mode)} /></span>{/if}
  {/snippet}

  <section id="overview" class="detail-section grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
    <div class="panel p-4 sm:p-5">
      <h2 class="section-title mb-2">{t(locale, 'detail.tab.overview')}</h2>
      {#if description.text}<p class="text-sm leading-6 text-foam-300"><RubyText text={description.text} /></p>{/if}
      <dl class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {#each facts as fact (fact.label)}
          <div class="readout"><dt class="readout-label"><RubyText text={fact.label} /></dt><dd class="readout-value text-base"><RubyText text={fact.value} /></dd></div>
        {/each}
      </dl>
    </div>
    <div class="panel p-4 sm:p-5">
      <LevelStats
        bind:level
        max={maxLevel}
        items={attributeStats(enemy.levels, levelRow, locale)}
        tabs={[{ id: 'levels', label: t(locale, 'enemies.levels'), count: enemy.levels.length }]}
        {locale}
      >
        {#snippet table()}
          <StatTable rows={enemy.levels} columns={levelColumns} caption={t(locale, 'enemies.levels')} {locale} highlight={(row) => row.level === level} />
        {/snippet}
      </LevelStats>
    </div>
  </section>

  {#if enemy.skills.length}
    <section id="skills" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'enemies.skills')}</h2>
      <div class="grid grid-cols-1 gap-2 lg:grid-cols-2">
        {#each enemy.skills as skill (skill.id)}
          <div class="panel-flat p-3">
            <h3 class="text-sm font-semibold text-foam-50"><RubyText text={display(skill.name, locale).text ?? '—'} /></h3>
            <p class="mt-1 text-xs leading-5 text-foam-300"><RubyText text={display(skill.description, locale).text ?? t(locale, 'common.noData')} /></p>
          </div>
        {/each}
      </div>
    </section>
  {/if}

  {#if enemy.stages.length}
    <section id="stages" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'enemies.stages')}</h2>
      <div class="panel divide-y divide-hull-700/50 p-0">
        {#each data.chapters as chapter (chapter.id)}
          <div class="gap-4 p-3 sm:grid sm:grid-cols-[13rem_minmax(0,1fr)] sm:px-4">
            <h3 class="mb-2 text-sm text-foam-300 sm:mb-0">
              {#if chapter.number}<span class="block text-2xs text-foam-500"><RubyText text={display(chapter.number, locale).text} /></span>{/if}<RubyText text={display(chapter.name, locale).text} />
            </h3>
            <div class="flex flex-wrap gap-2">
              {#each chapter.stages as stage (stage.id)}
                <a href={stage.path} class="chip self-start hover:border-crimson-400">
                  {#if chapter.plain && stage.stageIndex}<span class="tabular-nums text-foam-500">{stage.stageIndex}</span>{/if}
                  <RubyText text={display(stage.name, locale).text ?? t(locale, 'stage.title')} />
                </a>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    </section>
  {/if}

  {#if enemy.drops.length}
    <section id="drops" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'drops.title')}</h2>
      <ItemTiles items={enemy.drops} {locale} />
    </section>
  {/if}

  {#if enemy.versions.length}
    <section id="versions" class="detail-section">
      <h2 class="section-title mb-1">{t(locale, 'enemies.versions')}</h2>
      <p class="mb-2 text-xs leading-5 text-foam-500">{t(locale, 'enemies.versionsDesc')}</p>
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
        {#each enemy.versions as version (version.id)}
          <LinkTile
            href={version.path}
            title={displayName(version, locale).text ?? t(locale, 'enemies.title')}
            subtitle={[enemyTierLabel(locale, version.rating), modeLabel(version.mode)].filter(Boolean).join(' · ')}
            src={version.iconSrc}
            icon="skull"
          />
        {/each}
      </div>
    </section>
  {/if}
</EntityDetailLayout>
