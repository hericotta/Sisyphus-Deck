<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName, formatNumber } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import Provenance from '#lib/components/Provenance.svelte';
  import JsonBlock from '#lib/components/JsonBlock.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import RangeControl from '#lib/components/RangeControl.svelte';
  import StatChips from '#lib/components/StatChips.svelte';
  import { enemyCareerLabel, enemyElementLabel } from '#lib/enum-display';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let enemy = $derived(data.enemy);
  let name = $derived(displayName(enemy, locale));
  let description = $derived(display(enemy.description, locale));
  let maxLevel = $derived(enemy.levels.length ? enemy.levels[enemy.levels.length - 1] : null);
  let maxGrowth = $derived(Math.max(1, enemy.growth.length));
  let growthLevel = $state(1);
  let selectedGrowth = $derived(enemy.growth.find((row: any) => row.level === growthLevel) ?? enemy.growth[0] ?? null);

  let tabs = $derived([
    { id: 'overview', label: t(locale, 'detail.tab.overview') },
    { id: 'combat', label: t(locale, 'detail.tab.combat') },
    { id: 'skills', label: t(locale, 'detail.tab.skills'), count: enemy.skills.length },
    { id: 'growth', label: t(locale, 'detail.tab.growth'), count: enemy.growth.length },
    { id: 'levels', label: t(locale, 'detail.tab.levels'), count: enemy.levels.length },
    { id: 'stages', label: t(locale, 'detail.tab.stages'), count: enemy.stages.length },
    { id: 'drops', label: t(locale, 'detail.tab.drops'), count: enemy.drops.length }
  ]);
</script>

<svelte:head><title>{name.text ?? t(locale, 'enemies.title')} · {t(locale, 'enemies.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="dossier"
  domain="voyage"
  eyebrow={t(locale, 'enemies.title')}
  title={name.text ?? `Monster #${enemy.id}`}
  subtitle={`ID ${enemy.id}`}
  {locale}
  {tabs}
>
  {#snippet chips()}
    {#if name.fallback}<span class="chip chip-missing">{t(locale, 'common.original')}</span>{/if}
    <span class="chip chip-ember">Rating {enemy.rating ?? '—'}</span>
    <span class="chip">Career {enemy.career ?? '—'}</span>
    {#if enemy.dataName}<span class="chip font-mono">{enemy.dataName}</span>{/if}
  {/snippet}

  <section id="overview" class="detail-section panel p-4 sm:p-5">
    <h2 class="section-title mb-2">{t(locale, 'detail.tab.overview')}</h2>
    <p class="text-sm leading-5 text-foam-300">
      {#if description.text}
        {description.text}
        {#if description.fallback}<span class="ml-1 text-[9px] text-foam-500">ZH</span>{/if}
      {:else}
        <span class="text-foam-500">{t(locale, 'common.noData')}</span>
      {/if}
    </p>
    <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      <div class="readout"><p class="readout-label">{t(locale, 'attr.hp')}</p><p class="readout-value text-base">{formatNumber(enemy.hpRate, locale)}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'attr.atk')}</p><p class="readout-value text-base">{formatNumber(enemy.atkRate, locale)}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'attr.def')}</p><p class="readout-value text-base">{formatNumber(enemy.defRate, locale)}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'enemies.unit')}</p><p class="readout-value text-base">{enemy.unitId ?? '—'}</p></div>
    </div>
  </section>

  <section id="combat" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'enemies.combat')}</h2>
    <p class="mb-2 text-xs leading-5 text-foam-500">{t(locale, 'enemies.combatDesc')}</p>
    {#if enemy.unit}
      <div class="rounded-md border border-hull-600/60 bg-hull-950/40 p-3">
        <div class="mb-2 flex flex-wrap items-center gap-2 text-xs">
          <span class="chip chip-jade">{t(locale, 'enemies.unit')} #{enemy.unit.id}</span>
          {#if enemy.unit.dataName}<span class="chip font-mono">{enemy.unit.dataName}</span>{/if}
          {#if enemy.unit.comment}<span class="text-2xs text-foam-500">{enemy.unit.comment}</span>{/if}
        </div>
        <dl class="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <div class="readout"><dt class="readout-label">{t(locale, 'enemies.damageType')}</dt><dd class="readout-value text-base">{enemy.unit.damageType ?? '—'}</dd></div>
          <div class="readout"><dt class="readout-label">{t(locale, 'enemies.occupation')}</dt><dd class="readout-value text-base">{enemy.unit.occupation ?? '—'}</dd></div>
          <div class="readout"><dt class="readout-label">{t(locale, 'enemies.position')}</dt><dd class="readout-value text-base">{enemy.unit.position ?? '—'}</dd></div>
          <div class="readout"><dt class="readout-label">{t(locale, 'enemies.rank')}</dt><dd class="readout-value text-base">{enemy.unit.rank ?? '—'}</dd></div>
          <div class="readout"><dt class="readout-label">{t(locale, 'enemies.searchRadius')}</dt><dd class="readout-value text-base">{formatNumber(enemy.unit.searchRadius, locale)}</dd></div>
          <div class="readout"><dt class="readout-label">{t(locale, 'enemies.moveSpeed')}</dt><dd class="readout-value text-base">{formatNumber(enemy.unit.moveSpeed, locale)}</dd></div>
          <div class="readout"><dt class="readout-label">{t(locale, 'enemies.physResist')}</dt><dd class="readout-value text-base">{formatNumber(enemy.unit.physResist, locale)}</dd></div>
          <div class="readout"><dt class="readout-label">{t(locale, 'enemies.magicResist')}</dt><dd class="readout-value text-base">{formatNumber(enemy.unit.magicResist, locale)}</dd></div>
        </dl>
      </div>
    {:else}
      <EmptyState icon="skull" title={t(locale, 'enemies.noUnit')} />
    {/if}

    <div class="mt-3 flex flex-wrap gap-1.5 text-2xs">
      <span class="chip chip-ember">{t(locale, 'enemies.strongElement')}: {enemyElementLabel(locale, enemy.strongElement)}</span>
      <span class="chip chip-missing">{t(locale, 'enemies.weakElement')}: {enemyElementLabel(locale, enemy.weakElement)}</span>
      <span class="chip">{t(locale, 'enemies.growth')}: curve {enemy.growthCurve ?? '—'}</span>
    </div>

    {#if enemy.combatSkills.length}
      <div class="table-wrap mt-2">
        <table class="data-table">
          <caption class="sr-only">{t(locale, 'enemies.combatSkills')}</caption>
          <thead><tr><th>ID</th><th>DataName</th><th>CD</th><th>InitCD</th><th>{t(locale, 'common.status')}</th></tr></thead>
          <tbody>
            {#each enemy.combatSkills as skill}
              <tr>
                <td class="font-mono text-2xs text-foam-500">{skill.id}</td>
                <td class="font-mono text-2xs text-foam-300">{skill.dataName ?? '—'}</td>
                <td>{skill.cd ?? '—'}</td>
                <td>{skill.initCd ?? '—'}</td>
                <td>
                  {#if skill.resolved}
                    <a href={skill.path} class="chip chip-jade hover:border-tide-400">Skill #{skill.id}</a>
                  {:else}
                    <span class="chip chip-missing">{t(locale, 'enemies.unresolvedSkill')} #{skill.id}</span>
                  {/if}
                </td>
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
          <thead><tr><th>ID</th><th>{t(locale, 'common.name')}</th><th>{t(locale, 'common.description')}</th><th>Icon</th></tr></thead>
          <tbody>
            {#each enemy.skills as skill}
              {@const skillName = display(skill.name, locale)}
              {@const skillDesc = display(skill.description, locale)}
              <tr>
                <td class="font-mono text-2xs text-foam-500">{skill.id}</td>
                <td>{skillName.text ?? '—'}{#if skillName.fallback}<span class="ml-1 text-[9px] text-foam-500">ZH</span>{/if}</td>
                <td class="max-w-[520px] text-xs text-foam-400">{skillDesc.text ?? '—'}</td>
                <td class="font-mono text-2xs text-foam-500">{skill.icon ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <EmptyState icon="sparkles" />
    {/if}
  </section>

  <section id="growth" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'enemies.growth')}</h2>
    <p class="mb-2 text-xs text-foam-500">{t(locale, 'enemies.growthDesc')}</p>
    {#if enemy.growth.length}
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-[240px_minmax(0,1fr)]">
        <RangeControl
          id="enemy-growth"
          label={t(locale, 'common.level')}
          min={enemy.growthRange?.min ?? 1}
          max={enemy.growthRange?.max ?? maxGrowth}
          bind:value={growthLevel}
          hint={`Curve ${enemy.growthCurve}`}
        />
        <div class="rounded-md border border-hull-600/60 bg-hull-900/50 p-2.5">
          <StatChips value={selectedGrowth} {locale} columns={3} />
        </div>
      </div>
    {:else}
      <EmptyState icon="activity" title={t(locale, 'enemies.noGrowth')} />
    {/if}
  </section>

  <section id="levels" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'enemies.levels')}</h2>
    {#if maxLevel}
      <div class="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div class="readout"><p class="readout-label">Max Lv</p><p class="readout-value text-base">{maxLevel.Level}</p></div>
        <div class="readout"><p class="readout-label">AttrHp</p><p class="readout-value text-base">{formatNumber(maxLevel.AttrTypeHp, locale)}</p></div>
        <div class="readout"><p class="readout-label">AttrAtt</p><p class="readout-value text-base">{formatNumber(maxLevel.AttrTypeAtt, locale)}</p></div>
        <div class="readout"><p class="readout-label">AttrDef</p><p class="readout-value text-base">{formatNumber(maxLevel.AttrTypeDef, locale)}</p></div>
      </div>
      <details class="rounded-md border border-hull-600/60 bg-hull-950/40">
        <summary class="px-3 py-2 text-xs text-foam-300">{enemy.levels.length} levels</summary>
        <div class="max-h-[22rem] overflow-auto border-t border-hull-600/50">
          <table class="data-table">
            <caption class="sr-only">{t(locale, 'enemies.levels')}</caption>
            <thead><tr><th>Lv</th><th>ID</th><th>AttrHp</th><th>Att</th><th>Def</th><th>DropCoin</th><th>DropGoods1</th></tr></thead>
            <tbody>
              {#each enemy.levels as level}
                <tr>
                  <td>{level.Level}</td><td class="font-mono text-2xs text-foam-500">{level.ID}</td>
                  <td>{formatNumber(level.AttrTypeHp, locale)}</td><td>{formatNumber(level.AttrTypeAtt, locale)}</td><td>{formatNumber(level.AttrTypeDef, locale)}</td>
                  <td>{formatNumber(level.DropCoin, locale)}</td><td>{formatNumber(level.DropGoods1, locale)}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </details>
    {:else}
      <EmptyState icon="activity" />
    {/if}
  </section>

  <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
    <section id="stages" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'enemies.stages')}</h2>
      {#if enemy.stages.length}
        <div class="table-wrap">
          <table class="data-table">
            <caption class="sr-only">{t(locale, 'enemies.stages')}</caption>
            <thead><tr><th>ID</th><th>Index</th><th>{t(locale, 'common.name')}</th><th>Drop</th></tr></thead>
            <tbody>
              {#each enemy.stages as stage}
                {@const stageName = display(stage.name, locale)}
                <tr>
                  <td class="font-mono text-2xs text-foam-500">{stage.id}</td>
                  <td>{stage.stageIndex ?? '—'}</td>
                  <td><a href={stage.path} class="link">{stageName.text ?? `Stage #${stage.id}`}</a></td>
                  <td>{#if stage.dropId}<a href={`/drops/${stage.dropId}`} class="link text-xs">#{stage.dropId}</a>{:else}—{/if}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else}
        <EmptyState icon="map" title={t(locale, 'enemies.noStages')} message={enemy.notes[0]} />
      {/if}
    </section>

    <section id="drops" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'enemies.drops')}</h2>
      {#if enemy.drops.length}
        <div class="table-wrap">
          <table class="data-table">
            <caption class="sr-only">{t(locale, 'enemies.drops')}</caption>
            <thead><tr><th>ID</th><th>{t(locale, 'drops.pools')}</th><th>Comment</th></tr></thead>
            <tbody>
              {#each enemy.drops as drop}
                <tr>
                  <td><a href={drop.path} class="link">#{drop.id}</a></td>
                  <td>{drop.pools}</td>
                  <td class="text-xs text-foam-400">{drop.comment ?? '—'}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <p class="mt-1 text-2xs text-foam-500">Derived from Stage.DropID for stages whose MonsterPreview references this monster ID.</p>
      {:else}
        <EmptyState icon="gift" />
      {/if}
    </section>
  </div>

  <section id="source" class="detail-section">
    <JsonBlock value={enemy.raw} {locale} label={`Monster #${enemy.id} · raw JSON`} />
  </section>

  {#snippet aside()}
    <Provenance entity={enemy} {locale} />
    {#if enemy.icon}
      <section class="panel-flat p-3">
        <h3 class="mb-2 font-mono text-2xs font-semibold uppercase tracking-wider text-foam-500">Icon reference</h3>
        <p class="break-all font-mono text-2xs text-foam-300">{enemy.icon}</p>
        <p class="mt-1 text-2xs text-foam-500">{t(locale, 'admin.mediaPlaceholder')}</p>
      </section>
    {/if}
  {/snippet}
</EntityDetailLayout>
