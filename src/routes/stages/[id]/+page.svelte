<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, formatNumber, textOf } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let stage = $derived(data.stage);
  let name = $derived(display(stage.name, locale));
  let description = $derived(display(stage.description, locale));

  let tabs = $derived([
    { id: 'overview', label: t(locale, 'detail.tab.overview') },
    { id: 'monsters', label: t(locale, 'stage.monsters'), count: stage.monsters.length },
    { id: 'drops', label: t(locale, 'stage.drops'), count: stage.drops.length }
  ]);
</script>

<svelte:head><title>{name.text ?? textOf(stage.stageIndexLabel, locale) ?? stage.stageIndex ?? t(locale, 'stage.title')} · {t(locale, 'stage.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="ledger"
  domain="voyage"
  eyebrow={t(locale, 'stage.title')}
  title={name.text ?? textOf(stage.stageIndexLabel, locale) ?? stage.stageIndex ?? t(locale, 'stage.title')}
  {locale}
  {tabs}
>
  {#snippet chips()}
    <span class="chip chip-gold">{textOf(stage.stageIndexLabel, locale) ?? stage.stageIndex ?? '—'}</span>
    {#if stage.chapter?.name}<span class="chip">{display(stage.chapter.name, locale).text}</span>{/if}
  {/snippet}

  <section id="overview" class="detail-section panel p-4 sm:p-5">
    <h2 class="section-title mb-2">{t(locale, 'detail.tab.overview')}</h2>
    <p class="max-w-3xl text-sm leading-5 text-foam-300">
      {#if description.text}
        {description.text}

      {:else}
        <span class="text-foam-500">{t(locale, 'common.noData')}</span>
      {/if}
    </p>
    <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
      <div class="readout"><p class="readout-label">{t(locale, 'stage.level')}</p><p class="readout-value text-base">{stage.commentLevel ?? '—'}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'stage.time')}</p><p class="readout-value text-base">{formatNumber(stage.maxTime, locale)}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'stage.consume')}</p><p class="readout-value text-base">{formatNumber(stage.consumeAmount, locale)}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'enemies.dropCoin')}</p><p class="readout-value text-base">{formatNumber(stage.dropCoin, locale)}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'stage.playerExp')}</p><p class="readout-value text-base">{formatNumber(stage.playerExp, locale)}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'stage.rebornTime')}</p><p class="readout-value text-base">{stage.rebornTime ?? '—'}</p></div>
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
                <p class="truncate text-sm text-foam-100">{enemyName.text ?? t(locale, 'enemies.title')}</p>
              </div>
            </a>
          {:else}
            <div class="panel-flat flex items-center gap-3 border-dashed p-3">
              <span class="grid h-9 w-9 place-items-center rounded-md border border-hull-600 bg-hull-800 text-foam-500"><Icon name="alert" size={15} /></span>
              <div class="min-w-0">
                <p class="text-sm text-foam-300">{t(locale, 'common.unresolved')}</p>
              </div>
            </div>
          {/if}
        {/each}
      </div>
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
                <p class="truncate text-sm text-foam-100">{t(locale, 'stage.drops')} {drop.id}</p>
                <p class="truncate text-2xs text-foam-500">{textOf(drop.label, locale) ?? '—'}</p>
              </div>
            </a>
          {:else}
            <div class="panel-flat border-dashed p-3">
              <p class="text-sm text-foam-300">{t(locale, 'common.unresolved')}</p>
            </div>
          {/if}
        {/each}
      </div>
    {:else}
      <p class="text-xs text-foam-500">{t(locale, 'common.noData')}</p>
    {/if}
  </section>
</EntityDetailLayout>
