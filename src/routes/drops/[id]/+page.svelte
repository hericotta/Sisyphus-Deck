<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, formatNumber, textOf } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import LinkTile from '#lib/components/LinkTile.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let drop = $derived(data.drop);

  const percent = (ratio: number) => `${formatNumber(Math.round(ratio * 1000) / 10, locale)}%`;

  let tabs = $derived([
    { id: 'pools', label: t(locale, 'drops.pools'), count: drop.pools.length },
    { id: 'stages', label: t(locale, 'drops.stages'), count: drop.stages.length }
  ]);
</script>

<svelte:head><title>{textOf(drop.label, locale) ?? t(locale, 'drops.title')} · {t(locale, 'drops.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="ledger"
  domain="cargo"
  eyebrow={t(locale, 'drops.title')}
  title={textOf(drop.label, locale) ?? t(locale, 'drops.title')}
  {locale}
  {tabs}
>
  {#snippet chips()}
    <span class="chip">{drop.counts.pools} {t(locale, 'drops.pools')}</span>
    <span class="chip chip-jade">{drop.counts.rewards} {t(locale, 'drops.rewards')}</span>
  {/snippet}

  <section id="pools" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'drops.pools')}</h2>
    {#if drop.pools.length}
      <div class="space-y-3">
        {#each drop.pools as pool, index (pool.id)}
          <article class="panel-flat overflow-hidden">
            <header class="flex flex-wrap items-center gap-2 border-b border-hull-600/50 px-3 py-2.5">
              <span class="grid h-6 w-6 place-items-center rounded border border-hull-600 bg-hull-800 tabular-nums text-2xs text-foam-400">{index + 1}</span>
              <span class="text-xs text-foam-400">{textOf(pool.label, locale) ?? '—'}</span>
              {#if pool.dropRate !== null}
                <span class="ml-auto text-2xs text-foam-500">{t(locale, 'drops.rate')}: <span class="text-foam-300">{percent(pool.dropRate / 1000)}</span></span>
              {/if}
            </header>

            {#if pool.found}
              {#if pool.rewards.length}
                {@const total = pool.rewards.reduce((sum: number, reward: any) => sum + (reward.weight ?? 0), 0)}
                <div class="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2 xl:grid-cols-3">
                  {#each pool.rewards as reward, i (i)}
                    <LinkTile
                      href={reward.path}
                      title={display(reward.name, locale).text ?? t(locale, 'common.unknown')}
                      subtitle={pool.rewards.length > 1 && total ? `${t(locale, 'drops.chance')} ${percent(reward.weight / total)}` : ''}
                      src={reward.iconSrc}
                      rarity={reward.rareLevel}
                      icon="package"
                      amount={`×${formatNumber(reward.num, locale)}`}
                    />
                  {/each}
                </div>
              {:else}
                <div class="p-3 text-xs text-foam-500">{t(locale, 'common.noData')}</div>
              {/if}
            {:else}
              <div class="p-3">
                <p class="text-xs text-foam-400">{t(locale, 'drops.poolMissing')}</p>
              </div>
            {/if}
          </article>
        {/each}
      </div>
    {:else}
      <EmptyState icon="gift" title={t(locale, 'drops.noPools')} />
    {/if}
  </section>

  <section id="stages" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'drops.stages')}</h2>
    {#if drop.stages.length}
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {#each drop.stages as stage (stage.id)}
          <LinkTile href={stage.path} title={display(stage.name, locale).text ?? t(locale, 'stage.title')} subtitle={stage.stageIndex ?? ''} icon="map" />
        {/each}
      </div>
    {:else}
      <p class="rounded-md border border-dashed border-hull-600 bg-hull-900/40 p-3 text-xs text-foam-500">{t(locale, 'drops.noStageRefs')}</p>
    {/if}
  </section>
</EntityDetailLayout>
