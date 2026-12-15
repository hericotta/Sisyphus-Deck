<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName, formatNumber, textOf } from '#lib/format';
  import Icon from '#lib/components/Icon.svelte';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import StatTables, { attributeColumns } from '#lib/components/StatTables.svelte';
  import StatTable from '#lib/components/StatTable.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let enemy = $derived(data.enemy);
  let name = $derived(displayName(enemy, locale));
  let description = $derived(display(enemy.description, locale));
  let maxLevel = $derived(enemy.levels.length ? enemy.levels[enemy.levels.length - 1] : null);
  // Per-level tables open in a dialog; the section only shows the top level.
  let levelColumns = $derived([
    { field: 'Level', label: t(locale, 'common.level') },
    ...attributeColumns(enemy.levels, locale),
    { field: 'DropCoin', label: t(locale, 'enemies.dropCoin') }
  ]);
  let growthColumns = $derived([
    { field: 'level', label: t(locale, 'common.level') },
    ...attributeColumns(enemy.growth, locale, ['level'])
  ]);
  let tableTabs = $derived([
    ...(enemy.levels.length ? [{ id: 'levels', label: t(locale, 'enemies.levels'), count: enemy.levels.length }] : []),
    ...(enemy.growth.length ? [{ id: 'growth', label: t(locale, 'enemies.growth'), count: enemy.growth.length }] : [])
  ]);

  let tabs = $derived([
    { id: 'overview', label: t(locale, 'detail.tab.overview') },
    { id: 'combat', label: t(locale, 'detail.tab.combat') },
    { id: 'skills', label: t(locale, 'detail.tab.skills'), count: enemy.skills.length },
    ...(tableTabs.length ? [{ id: 'levels', label: t(locale, 'detail.tab.levels') }] : []),
    { id: 'stages', label: t(locale, 'detail.tab.stages'), count: enemy.stages.length },
    { id: 'drops', label: t(locale, 'detail.tab.drops'), count: enemy.drops.length }
  ]);
</script>

<svelte:head><title>{name.text ?? t(locale, 'enemies.title')} · {t(locale, 'enemies.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="dossier"
  domain="voyage"
  eyebrow={t(locale, 'enemies.title')}
  title={name.text ?? t(locale, 'enemies.title')}
  {locale}
  {tabs}
>
  <section id="overview" class="detail-section panel p-4 sm:p-5">
    <h2 class="section-title mb-2">{t(locale, 'detail.tab.overview')}</h2>
    <p class="text-sm leading-5 text-foam-300">
      {#if description.text}
        {description.text}

      {:else}
        <span class="text-foam-500">{t(locale, 'common.noData')}</span>
      {/if}
    </p>
    <div class="mt-4 grid grid-cols-3 gap-2 sm:max-w-xl">
      <div class="readout"><p class="readout-label">{t(locale, 'attr.hp')}</p><p class="readout-value text-base">{formatNumber(enemy.hpRate, locale)}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'attr.atk')}</p><p class="readout-value text-base">{formatNumber(enemy.atkRate, locale)}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'attr.def')}</p><p class="readout-value text-base">{formatNumber(enemy.defRate, locale)}</p></div>
    </div>
  </section>

  <section id="combat" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'enemies.combat')}</h2>
    <p class="mb-2 text-xs leading-5 text-foam-500">{t(locale, 'enemies.combatDesc')}</p>
    {#if enemy.unit}
      <div class="rounded-md border border-hull-600/60 bg-hull-950/40 p-3">
        <dl class="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <div class="readout"><dt class="readout-label">{t(locale, 'enemies.searchRadius')}</dt><dd class="readout-value text-base">{formatNumber(enemy.unit.searchRadius, locale)}</dd></div>
          <div class="readout"><dt class="readout-label">{t(locale, 'enemies.moveSpeed')}</dt><dd class="readout-value text-base">{formatNumber(enemy.unit.moveSpeed, locale)}</dd></div>
          <div class="readout"><dt class="readout-label">{t(locale, 'enemies.physResist')}</dt><dd class="readout-value text-base">{formatNumber(enemy.unit.physResist, locale)}</dd></div>
          <div class="readout"><dt class="readout-label">{t(locale, 'enemies.magicResist')}</dt><dd class="readout-value text-base">{formatNumber(enemy.unit.magicResist, locale)}</dd></div>
        </dl>
      </div>
    {:else}
      <EmptyState icon="skull" title={t(locale, 'enemies.noUnit')} />
    {/if}


    {#if enemy.combatSkills.length}
      <div class="table-wrap mt-2">
        <table class="data-table">
          <caption class="sr-only">{t(locale, 'enemies.combatSkills')}</caption>
          <thead><tr><th>{t(locale, 'common.name')}</th><th>{t(locale, 'enemies.cooldown')}</th><th>{t(locale, 'enemies.initCooldown')}</th></tr></thead>
          <tbody>
            {#each enemy.combatSkills as skill}
              <tr>
                <td>
                  {#if skill.resolved}
                    <span class="text-foam-100">{display(skill.name, locale).text ?? t(locale, 'skills.title')}</span>
                  {:else}
                    <span class="text-foam-500">{t(locale, 'enemies.unresolvedSkill')}</span>
                  {/if}
                </td>
                <td>{skill.cd ?? '—'}</td>
                <td>{skill.initCd ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </section>

  <section id="skills" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'enemies.skills')}</h2>
    {#if enemy.skills.length}
      <div class="table-wrap">
        <table class="data-table">
          <caption class="sr-only">{t(locale, 'enemies.skills')}</caption>
          <thead><tr><th>{t(locale, 'common.name')}</th><th>{t(locale, 'common.description')}</th></tr></thead>
          <tbody>
            {#each enemy.skills as skill}
              {@const skillName = display(skill.name, locale)}
              {@const skillDesc = display(skill.description, locale)}
              <tr>
                <td>{skillName.text ?? '—'}</td>
                <td class="max-w-[520px] text-xs text-foam-400">{skillDesc.text ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <EmptyState icon="sparkles" />
    {/if}
  </section>

  {#if tableTabs.length}
  <section id="levels" class="detail-section">
    <div class="mb-2 flex items-center justify-between gap-2">
      <h2 class="section-title">{t(locale, 'enemies.levels')}</h2>
      <StatTables tabs={tableTabs} label={t(locale, 'enemies.allLevels')} {locale}>
        {#snippet content(tab)}
          {#if tab === 'levels'}
            <StatTable rows={enemy.levels} columns={levelColumns} caption={t(locale, 'enemies.levels')} {locale} />
          {:else}
            <StatTable rows={enemy.growth} columns={growthColumns} caption={t(locale, 'enemies.growth')} {locale} />
          {/if}
        {/snippet}
      </StatTables>
    </div>
    {#if maxLevel}
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div class="readout"><p class="readout-label">{t(locale, 'common.maxLevel')}</p><p class="readout-value text-base">{maxLevel.Level}</p></div>
        <div class="readout"><p class="readout-label">{t(locale, 'attr.hp')}</p><p class="readout-value text-base">{formatNumber(maxLevel.AttrTypeHp, locale)}</p></div>
        <div class="readout"><p class="readout-label">{t(locale, 'attr.atk')}</p><p class="readout-value text-base">{formatNumber(maxLevel.AttrTypeAtt, locale)}</p></div>
        <div class="readout"><p class="readout-label">{t(locale, 'attr.def')}</p><p class="readout-value text-base">{formatNumber(maxLevel.AttrTypeDef, locale)}</p></div>
      </div>
    {:else}
      <p class="text-xs text-foam-500">{t(locale, 'enemies.growthDesc')}</p>
    {/if}
  </section>
  {/if}

  <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
    <section id="stages" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'enemies.stages')}</h2>
      {#if enemy.stages.length}
        <div class="table-wrap">
          <table class="data-table">
            <caption class="sr-only">{t(locale, 'enemies.stages')}</caption>
            <thead><tr><th>{t(locale, 'stage.index')}</th><th>{t(locale, 'common.name')}</th><th>{t(locale, 'stage.drops')}</th></tr></thead>
            <tbody>
              {#each enemy.stages as stage}
                {@const stageName = display(stage.name, locale)}
                <tr>
                  <td>{stage.stageIndex ?? '—'}</td>
                  <td><a href={stage.path} class="link">{stageName.text ?? t(locale, 'stage.title')}</a></td>
                  <td>{#if stage.dropId}<a href={`/drops/${stage.dropId}`} class="link text-xs">{t(locale, 'common.view')}</a>{:else}—{/if}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else}
        <EmptyState icon="map" title={t(locale, 'enemies.noStages')} />
      {/if}
    </section>

    <section id="drops" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'enemies.drops')}</h2>
      {#if enemy.drops.length}
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {#each enemy.drops as drop (drop.id)}
            <a href={drop.path} class="panel-flat flex items-center gap-3 p-3 transition-colors hover:border-brass-500/40">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-brass-500/30 bg-brass-500/5 text-brass-300"><Icon name="gift" size={15} /></span>
              <div class="min-w-0">
                <p class="truncate text-sm text-foam-100">{textOf(drop.label, locale) ?? `${t(locale, 'stage.drops')} ${drop.id}`}</p>
                <p class="text-2xs text-foam-500">{drop.pools} {t(locale, 'drops.pools').toLowerCase()}</p>
              </div>
              <Icon name="arrow-right" size={13} className="ml-auto shrink-0 text-foam-500" />
            </a>
          {/each}
        </div>
      {:else}
        <EmptyState icon="gift" />
      {/if}
    </section>
  </div>


</EntityDetailLayout>
