<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, formatNumber, textOf } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import CandidateLinks from '#lib/components/CandidateLinks.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import DetailBreadcrumb from '#lib/components/DetailBreadcrumb.svelte';
  import DetailHeader from '#lib/components/DetailHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let drop = $derived(data.drop);

  let tabs = $derived([
    { id: 'pools', label: t(locale, 'drops.pools'), count: drop.pools.length },
    { id: 'stages', label: t(locale, 'drops.stages'), count: drop.stages.length }
  ]);
</script>

<svelte:head><title>{textOf(drop.label, locale) ?? t(locale, 'drops.title')} · {t(locale, 'drops.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="ledger"
  domain="voyage"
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
                <span class="ml-auto text-2xs text-foam-500">{t(locale, 'drops.rate')}: <span class="text-foam-300">{formatNumber(pool.dropRate, locale)}</span></span>
              {/if}
            </header>

            {#if pool.found}
              {#if pool.rewards.length}
                <div class="overflow-x-auto">
                  <table class="data-table">
                    <caption class="sr-only">{t(locale, 'drops.pools')} {index + 1}</caption>
                    <thead><tr><th>{t(locale, 'drops.rewards')}</th><th>{t(locale, 'drops.num')}</th><th>{t(locale, 'drops.weight')}</th></tr></thead>
                    <tbody>
                      {#each pool.rewards as reward}
                        <tr>
                          <td>{#if reward.candidates?.length}<CandidateLinks candidates={reward.candidates} {locale} />{:else}<span class="text-foam-500">{t(locale, 'common.unknown')}</span>{/if}</td>
                          <td>{reward.num ?? '—'}</td>
                          <td>{reward.weight ?? '—'}</td>
                        </tr>
                      {/each}
                    </tbody>
                  </table>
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
          {@const stageName = display(stage.name, locale)}
          <a href={stage.path} class="panel-flat flex items-center gap-3 p-3 transition-colors hover:border-brass-500/40">
            <span class="grid h-9 w-9 place-items-center rounded-md border border-hull-600 bg-hull-800 text-brass-300"><Icon name="map" size={15} /></span>
            <div class="min-w-0">
              <p class="truncate text-sm text-foam-100">{stageName.text ?? t(locale, 'stage.title')}</p>
              {#if stage.stageIndex}<p class="text-2xs text-foam-500">{stage.stageIndex}</p>{/if}
            </div>
          </a>
        {/each}
      </div>
    {:else}
      <p class="rounded-md border border-dashed border-hull-600 bg-hull-900/40 p-3 text-xs text-foam-500">{t(locale, 'drops.noStageRefs')}</p>
    {/if}
  </section>


</EntityDetailLayout>
