<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, formatNumber } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import Provenance from '#lib/components/Provenance.svelte';
  import JsonBlock from '#lib/components/JsonBlock.svelte';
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
    { id: 'stages', label: t(locale, 'drops.stages'), count: drop.stages.length },
    { id: 'source', label: t(locale, 'detail.tab.source') }
  ]);
</script>

<svelte:head><title>{drop.comment ?? t(locale, 'drops.title')} · {t(locale, 'drops.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="ledger"
  domain="voyage"
  eyebrow={t(locale, 'drops.title')}
  title={drop.comment ?? t(locale, 'drops.title')}
  subtitle={`ID ${drop.id}`}
  {locale}
  {tabs}
>
  {#snippet chips()}
    <span class="chip chip-ember">ID {drop.id}</span>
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
              <span class="grid h-6 w-6 place-items-center rounded border border-hull-600 bg-hull-800 font-mono text-2xs text-foam-400">{index + 1}</span>
              <span class="font-mono text-xs text-foam-200">DropPool #{pool.id}</span>
              {#if pool.found}
                <span class="chip chip-jade">{t(locale, 'drops.found')}</span>
              {:else}
                <span class="chip chip-missing">{t(locale, 'drops.missing')}</span>
              {/if}
              <span class="text-xs text-foam-400">{pool.comment ?? '—'}</span>
              {#if pool.dropRate !== null}
                <span class="ml-auto text-2xs text-foam-500">{t(locale, 'drops.rawRate')}: <span class="font-mono text-foam-300">{formatNumber(pool.dropRate, locale)}</span></span>
              {/if}
            </header>

            {#if pool.found}
              {#if pool.rewards.length}
                <div class="overflow-x-auto">
                  <table class="data-table">
                    <caption class="sr-only">DropPool #{pool.id}</caption>
                    <thead><tr><th>{t(locale, 'drops.rewardType')}</th><th>{t(locale, 'drops.rewardId')}</th><th>{t(locale, 'drops.num')}</th><th>{t(locale, 'drops.weight')}</th><th>{t(locale, 'drops.candidates')}</th></tr></thead>
                    <tbody>
                      {#each pool.rewards as reward}
                        <tr>
                          <td class="font-mono text-2xs text-foam-500">{reward.type ?? '—'}</td>
                          <td class="font-mono text-2xs text-foam-300">{reward.id ?? '—'}</td>
                          <td>{reward.num ?? '—'}</td>
                          <td>{reward.weight ?? '—'}</td>
                          <td><CandidateLinks candidates={reward.candidates} {locale} /></td>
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
                <p class="mt-1 text-2xs text-foam-500">DropPoolIds contains the raw ID; no DropPool row was found by exact ID.</p>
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
              <p class="truncate text-sm text-foam-100">{stageName.text ?? `Stage #${stage.id}`}</p>
              <p class="text-2xs text-foam-500">{stage.stageIndex ?? '—'} · ID {stage.id}</p>
            </div>
            {#if stageName.fallback}<span class="ml-auto chip chip-missing">{t(locale, 'common.original')}</span>{/if}
          </a>
        {/each}
      </div>
    {:else}
      <p class="rounded-md border border-dashed border-hull-600 bg-hull-900/40 p-3 text-xs text-foam-500">{t(locale, 'drops.noStageRefs')}</p>
    {/if}
  </section>

  <section id="source" class="detail-section space-y-2">
    <JsonBlock value={drop.raw} {locale} label={`Drop #${drop.id} · raw JSON`} />
    {#each drop.pools as pool}
      {#if pool.raw}
        <JsonBlock value={pool.raw} {locale} label={`DropPool #${pool.id} · raw JSON`} />
      {/if}
    {/each}
  </section>

  {#snippet aside()}
    <Provenance entity={drop} {locale} />
    <section class="panel-flat p-3">
      <h3 class="mb-2 font-mono text-2xs font-semibold uppercase tracking-wider text-foam-500">{t(locale, 'common.notes')}</h3>
      <ul class="space-y-2 text-xs leading-5 text-foam-400">
        <li>{t(locale, 'drops.rawNote')}</li>
        <li>{t(locale, 'drops.candidateNote')}</li>
      </ul>
    </section>
  {/snippet}
</EntityDetailLayout>
