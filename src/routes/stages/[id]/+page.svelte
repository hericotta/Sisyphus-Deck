<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, formatNumber, textOf } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import LinkTile from '#lib/components/LinkTile.svelte';
  import ScriptLinks from '#lib/components/ScriptLinks.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let stage = $derived(data.stage);
  let name = $derived(display(stage.name, locale));
  let description = $derived(display(stage.description, locale));
  let chapterLabel = $derived([display(stage.chapter?.number, locale).text, display(stage.chapter?.name, locale).text].filter(Boolean).join(' · '));

  // Entries the data could not link to a game record are left out rather than shown as "unresolved".
  let monsters = $derived(stage.monsters.filter((preview: any) => preview.resolved));
  let drops = $derived(stage.drops.filter((drop: any) => drop.resolved));
  let tabs = $derived([
    { id: 'overview', label: t(locale, 'detail.tab.overview') },
    ...(data.scripts.length ? [{ id: 'story', label: t(locale, 'detail.tab.story'), count: data.scripts.length }] : []),
    ...(monsters.length ? [{ id: 'monsters', label: t(locale, 'stage.monsters'), count: monsters.length }] : []),
    ...(drops.length ? [{ id: 'drops', label: t(locale, 'stage.drops'), count: drops.length }] : [])
  ]);
</script>

<svelte:head><title>{name.text ?? textOf(stage.stageIndexLabel, locale) ?? stage.stageIndex ?? t(locale, 'stage.title')} · {t(locale, 'stage.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="ledger"
  domain="voyage"
  eyebrow={t(locale, 'stage.title')}
  art={stage.chapter?.artSrc}
  title={name.text ?? textOf(stage.stageIndexLabel, locale) ?? stage.stageIndex ?? t(locale, 'stage.title')}
  {locale}
  {tabs}
>
  {#snippet chips()}
    <span class="chip chip-gold">{textOf(stage.stageIndexLabel, locale) ?? stage.stageIndex ?? '—'}</span>
    {#if chapterLabel}<a href={`/stages?chapter=${stage.chapter.id}`} class="chip hover:border-crimson-500/60">{chapterLabel}</a>{/if}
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

  {#if data.scripts.length}
  <section id="story" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'detail.tab.story')}</h2>
    <ScriptLinks scripts={data.scripts} {locale} className="sm:grid-cols-2" />
  </section>
  {/if}

  {#if monsters.length}
  <section id="monsters" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'stage.monsters')}</h2>
    <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {#each monsters as preview}
        <LinkTile href={preview.path} title={display(preview.name, locale).text ?? t(locale, 'enemies.title')} src={preview.iconSrc} icon="skull" />
      {/each}
    </div>
  </section>
  {/if}

  {#if drops.length}
  <section id="drops" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'stage.drops')}</h2>
    <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {#each drops as drop}
        <LinkTile href={drop.path} title={textOf(drop.label, locale) ?? `${t(locale, 'stage.drops')} ${drop.id}`} icon="gift" />
      {/each}
    </div>
  </section>
  {/if}
</EntityDetailLayout>
