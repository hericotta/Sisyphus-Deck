<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, formatNumber } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import Provenance from '#lib/components/Provenance.svelte';
  import JsonBlock from '#lib/components/JsonBlock.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';


  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let stage = $derived(data.stage);
  let name = $derived(display(stage.name, locale));
  let description = $derived(display(stage.description, locale));
  let unlockFields = $derived(
    stage.unlock.length ? ([...new Set(stage.unlock.flatMap((row: any) => Object.keys(row)))] as string[]) : []
  );

  let tabs = $derived([
    { id: 'overview', label: t(locale, 'detail.tab.overview') },
    { id: 'monsters', label: t(locale, 'stage.monsters'), count: stage.monsters.length },
    { id: 'drops', label: t(locale, 'stage.drops'), count: stage.drops.length },
    { id: 'unlock', label: t(locale, 'stage.unlock'), count: stage.unlock.length },
    { id: 'source', label: t(locale, 'detail.tab.source') }
  ]);
</script>

<svelte:head><title>{name.text ?? stage.stageIndex ?? `Stage #${stage.id}`} · {t(locale, 'stage.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="ledger"
  domain="voyage"
  eyebrow={t(locale, 'stage.title')}
  title={name.text ?? `Stage #${stage.id}`}
  subtitle={`ID ${stage.id}`}
  {locale}
  {tabs}
>
  {#snippet chips()}
    {#if name.fallback}<span class="chip chip-missing">{t(locale, 'common.original')}</span>{/if}
    <span class="chip chip-gold">{stage.stageIndex ?? '—'}</span>
    {#if stage.chapter}<span class="chip">{t(locale, 'stage.chapter')} {stage.chapter.id}</span>{/if}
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
      <div class="readout"><p class="readout-label">{t(locale, 'stage.type')}</p><p class="readout-value text-base">{stage.stageType ?? '—'}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'stage.hard')}</p><p class="readout-value text-base">{stage.stageHard ?? '—'}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'stage.level')}</p><p class="readout-value text-base">{stage.commentLevel ?? '—'}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'stage.time')}</p><p class="readout-value text-base">{formatNumber(stage.maxTime, locale)}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'stage.consume')}</p><p class="readout-value text-base">{stage.consumeType ?? '—'} × {stage.consumeAmount ?? '—'}</p></div>
      <div class="readout"><p class="readout-label">DropCoin</p><p class="readout-value text-base">{formatNumber(stage.dropCoin, locale)}</p></div>
      <div class="readout"><p class="readout-label">PlayerEXP</p><p class="readout-value text-base">{formatNumber(stage.playerExp, locale)}</p></div>
      <div class="readout"><p class="readout-label">RebornTime</p><p class="readout-value text-base">{stage.rebornTime ?? '—'}</p></div>
    </div>
  </section>

  <section id="monsters" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'stage.monsters')}</h2>
    {#if stage.monsters.length}
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {#each stage.monsters as preview}
          {#if preview.resolved}
            {@const enemyName = display(preview.name, locale)}
            <a href={preview.path} class="panel-flat flex items-center gap-3 p-3 transition-colors hover:border-crimson-500/40">
              <span class="grid h-9 w-9 place-items-center rounded-md border border-crimson-500/30 bg-crimson-500/5 text-crimson-300"><Icon name="skull" size={15} /></span>
              <div class="min-w-0">
                <p class="truncate text-sm text-foam-100">{enemyName.text ?? `Monster #${preview.id}`}</p>
                <p class="text-2xs text-foam-500">Monster #{preview.id}</p>
              </div>
            </a>
          {:else}
            <div class="panel-flat flex items-center gap-3 border-dashed p-3">
              <span class="grid h-9 w-9 place-items-center rounded-md border border-hull-600 bg-hull-800 text-foam-500"><Icon name="alert" size={15} /></span>
              <div class="min-w-0">
                <p class="text-sm text-foam-300">{t(locale, 'common.unresolved')}</p>
                <p class="font-mono text-2xs text-foam-500">MonsterPreview: {preview.rawId}</p>
              </div>
            </div>
          {/if}
        {/each}
      </div>
      {#if stage.counts.unresolvedMonsters}
        <p class="mt-2 text-xs text-brass-400">
          {t(locale, 'stage.unresolved')}: {stage.monsters.filter((monster: any) => !monster.resolved).map((monster: any) => monster.rawId).join(', ')}
        </p>
      {/if}
    {:else}
      <EmptyState icon="skull" title={t(locale, 'stage.noMonsters')} />
    {/if}
  </section>

  <section id="drops" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'stage.drops')}</h2>
    {#if stage.drops.length}
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {#each stage.drops as drop}
          {#if drop.resolved}
            <a href={drop.path} class="panel-flat flex items-center gap-3 p-3 transition-colors hover:border-brass-500/40">
              <span class="grid h-9 w-9 place-items-center rounded-md border border-brass-500/30 bg-brass-500/5 text-brass-300"><Icon name="gift" size={15} /></span>
              <div class="min-w-0">
                <p class="truncate text-sm text-foam-100">Drop #{drop.id}</p>
                <p class="truncate text-2xs text-foam-500">{drop.comment ?? '—'}</p>
              </div>
            </a>
          {:else}
            <div class="panel-flat border-dashed p-3">
              <p class="text-sm text-foam-300">Drop #{drop.id} · {t(locale, 'common.unresolved')}</p>
            </div>
          {/if}
        {/each}
      </div>
    {:else}
      <p class="text-xs text-foam-500">{t(locale, 'common.noData')}</p>
    {/if}
  </section>

  <section id="unlock" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'stage.unlock')}</h2>
    {#if stage.unlock.length}
      <div class="table-wrap">
        <table class="data-table">
          <caption class="sr-only">{t(locale, 'stage.unlock')}</caption>
          <thead>
            <tr>
              {#each unlockFields as field}<th>{field}</th>{/each}
            </tr>
          </thead>
          <tbody>
            {#each stage.unlock as unlock}
              <tr>
                {#each unlockFields as field}
                  <td class="font-mono text-2xs text-foam-300">{unlock[field] ?? '—'}</td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <p class="text-xs text-foam-500">{t(locale, 'common.noData')}</p>
    {/if}
  </section>

  <section id="source" class="detail-section">
    <JsonBlock value={stage.raw} {locale} label={`Stage #${stage.id} · raw JSON`} />
  </section>

  {#snippet aside()}
    <Provenance entity={stage} {locale} />
    <section class="panel-flat p-3">
      <h3 class="mb-2 font-mono text-2xs font-semibold uppercase tracking-wider text-foam-500">{t(locale, 'stage.chapter')}</h3>
      <p class="text-xs text-foam-200">{stage.chapter ? `#${stage.chapter.id} · ${stage.chapter.label ?? '—'}` : '—'}</p>
      {#if stage.chapter?.cg}<p class="mt-1 font-mono text-2xs text-foam-500">ChapterCG {stage.chapter.cg}</p>{/if}
    </section>
    <section class="panel-flat p-3">
      <h3 class="mb-2 font-mono text-2xs font-semibold uppercase tracking-wider text-foam-500">Prefab / Icon</h3>
      <p class="break-all font-mono text-2xs text-foam-400">{stage.prefab ?? '—'}</p>
      <p class="mt-1 break-all font-mono text-2xs text-foam-500">{stage.icon ?? '—'}</p>
    </section>
    {#if stage.avgIds.length}
      <section class="panel-flat p-3">
        <h3 class="mb-2 font-mono text-2xs font-semibold uppercase tracking-wider text-foam-500">{t(locale, 'stage.storyFiles')}</h3>
        <div class="flex flex-wrap gap-1">
          {#each stage.avgIds as avg}<span class="chip font-mono">{avg}</span>{/each}
        </div>
      </section>
    {/if}
    {#if stage.notes.length}
      <section class="panel-flat border-brass-500/30 p-3">
        <h3 class="mb-2 font-mono text-2xs font-semibold uppercase tracking-wider text-brass-300">{t(locale, 'common.notes')}</h3>
        {#each stage.notes as note}<p class="text-xs leading-5 text-foam-400">{note}</p>{/each}
      </section>
    {/if}
  {/snippet}
</EntityDetailLayout>
