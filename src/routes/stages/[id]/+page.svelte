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

  // Entries the data could not link to a game record are left out rather than shown as "unresolved".
  let monsters = $derived(stage.monsters.filter((preview: any) => preview.resolved));
  let drops = $derived(stage.drops.filter((drop: any) => drop.resolved));
  let tabs = $derived([
    { id: 'overview', label: t(locale, 'detail.tab.overview') },
    ...(monsters.length ? [{ id: 'monsters', label: t(locale, 'stage.monsters'), count: monsters.length }] : []),
    ...(drops.length ? [{ id: 'drops', label: t(locale, 'stage.drops'), count: drops.length }] : [])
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

  {#if monsters.length}
  <section id="monsters" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'stage.monsters')}</h2>
    <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {#each monsters as preview}
        {@const enemyName = display(preview.name, locale)}
        <a href={preview.path} class="panel-flat flex items-center gap-3 p-3 transition-colors hover:border-crimson-500/40">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-crimson-500/30 bg-crimson-500/5 text-crimson-300"><Icon name="skull" size={15} /></span>
          <p class="min-w-0 truncate text-sm text-foam-100">{enemyName.text ?? t(locale, 'enemies.title')}</p>
          <Icon name="arrow-right" size={13} className="ml-auto shrink-0 text-foam-500" />
        </a>
      {/each}
    </div>
  </section>
  {/if}

  {#if drops.length}
  <section id="drops" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'stage.drops')}</h2>
    <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {#each drops as drop}
        <a href={drop.path} class="panel-flat flex items-center gap-3 p-3 transition-colors hover:border-brass-500/40">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-brass-500/30 bg-brass-500/5 text-brass-300"><Icon name="gift" size={15} /></span>
          <div class="min-w-0">
            <p class="truncate text-sm text-foam-100">{textOf(drop.label, locale) ?? `${t(locale, 'stage.drops')} ${drop.id}`}</p>
            <p class="text-2xs text-foam-500">{t(locale, 'stage.drops')} {drop.id}</p>
          </div>
          <Icon name="arrow-right" size={13} className="ml-auto shrink-0 text-foam-500" />
        </a>
      {/each}
    </div>
  </section>
  {/if}
</EntityDetailLayout>
