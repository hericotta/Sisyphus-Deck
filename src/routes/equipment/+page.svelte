<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { suitEffects } from '#lib/equipment-display';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import EquipmentTabs from '#lib/components/EquipmentTabs.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import RarityStrip from '#lib/components/RarityStrip.svelte';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);

</script>

<svelte:head><title>{t(locale, 'equipment.title')} · {t(locale, 'site.title')}</title></svelte:head>

{#snippet tabs()}<EquipmentTabs {locale} />{/snippet}
<PageHeader
  domain="crew"
  microLabel={t(locale, 'domain.crew.micro')}
  title={t(locale, 'equipment.title')}
  description={t(locale, 'equipment.desc')}
  {tabs}
/>

{#if data.items.length}
  <div class="space-y-3">
    {#each data.items as set (set.id)}
      {@const effects = suitEffects(set.suit, locale)}
      <article class="panel map-card p-4" data-equipment-set={set.id}>
        <ContourLines />
        <div class="flex flex-wrap items-start gap-3">
          <Portrait src={set.suit?.iconSrc} icon="shield" size={48} />
          <div class="min-w-0 flex-1 basis-24">
            <h2 class="flex min-w-0 flex-wrap items-center gap-2 text-[0.9375rem] font-semibold text-foam-100">
              <a href={set.path} class="tap-room min-w-0 break-words hover:text-crimson-300"><RubyText text={display(set.name, locale).text ?? t(locale, 'equipment.suit')} /></a>
            </h2>
            <p class="mt-0.5 text-[0.6875rem] text-foam-500">{set.allPieceCount} {t(locale, 'equipment.pieces')}</p>
          </div>
          <a href={set.path} class="btn btn-ghost h-8 text-[0.6875rem]">{t(locale, 'common.details')}<Icon name="arrow-right" size={12} /></a>
        </div>

        {#if effects.length}
          <div class="mt-3 grid gap-2 sm:grid-cols-2">
            {#each effects as effect}
              <div class="tile flex items-start gap-2.5">
                <p class="tag-lead"><RubyText text={t(locale, effect.required === 2 ? 'equipment.suit2pc' : 'equipment.suit4pc')} /></p>
                <span class="chevrons leading-5" aria-hidden="true"></span>
                <div class="min-w-0">
                  {#each effect.items as item}
                    <p class="text-xs leading-5 text-foam-400">{item.label}: <span class="font-semibold text-foam-100">{item.value}</span></p>
                  {/each}
                </div>
              </div>
            {/each}
          </div>
        {:else}
          <p class="mt-3 text-[0.6875rem] text-foam-500">{t(locale, 'common.noData')}</p>
        {/if}

        <RarityStrip levels={set.rarityLevels} />
      </article>
    {/each}
  </div>
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="shield" title={t(locale, 'common.noMatch')} />
{/if}
