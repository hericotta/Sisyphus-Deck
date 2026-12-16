<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName, formatNumber, rarityLabel, rarityStyle } from '#lib/format';
  import { equipmentPositionLabel } from '#lib/enum-display';
  import { suitEffects } from '#lib/equipment-display';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import EntityPlaceholder from '#lib/components/EntityPlaceholder.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import RarityStrip from '#lib/components/RarityStrip.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import EquipmentTabs from '#lib/components/EquipmentTabs.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
</script>

<svelte:head><title>{t(locale, 'equipment.title')} · {t(locale, 'site.title')}</title></svelte:head>

{#snippet tabs()}<EquipmentTabs {locale} current="sets" />{/snippet}
<PageHeader
  domain="crew"
  microLabel={t(locale, 'domain.crew.micro')}
  title={t(locale, 'equipment.title')}
  description={t(locale, 'equipment.desc')}
  {tabs}
/>

<FilterBar
  {locale}
  collapsible
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/equipment"
>
  <label class="min-w-[200px] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'equipment.search')} />
  </label>
  <fieldset class="chip-group">
    <legend>{t(locale, 'equipment.position')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="position" value="" checked={!data.filters.position} /><span>{t(locale, 'common.all')}</span></label>
      {#each data.facets.positions as position}
        <label class="chip-option"><input type="radio" name="position" value={position} checked={String(position) === data.filters.position} /><span>{equipmentPositionLabel(locale, position)}</span></label>
      {/each}
    </div>
  </fieldset>
  <fieldset class="chip-group">
    <legend>{t(locale, 'equipment.rare')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="rare" value="" checked={!data.filters.rare} /><span>{t(locale, 'common.all')}</span></label>
      {#each data.facets.rares as rare}
        <label class="chip-option"><input type="radio" name="rare" value={rare} checked={String(rare) === data.filters.rare} /><span class="chip-rarity-text" style={rarityStyle(rare)}>{rarityLabel(rare)}</span></label>
      {/each}
    </div>
  </fieldset>
  <fieldset class="chip-group">
    <legend>{t(locale, 'common.sort')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="sort" value="rare" checked={data.filters.sort === 'rare'} /><span>{t(locale, 'equipment.sort.rare')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="id" checked={data.filters.sort === 'id'} /><span>{t(locale, 'equipment.sort.id')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="name" checked={data.filters.sort === 'name'} /><span>{t(locale, 'equipment.sort.name')}</span></label>
    </div>
  </fieldset>
</FilterBar>

{#if data.items.length}
  <div class="space-y-3">
    {#each data.items as set (set.id)}
      {@const effects = suitEffects(set.suit, locale)}
      <article class="panel relative overflow-hidden p-4" data-equipment-set={set.id}>
        <div class="flex flex-wrap items-start gap-3">
          <EntityPlaceholder category="equipment" compact className="h-12 w-12 shrink-0" />
          <div class="min-w-0 flex-1">
            <h2 class="flex min-w-0 flex-wrap items-center gap-2 text-[15px] font-semibold text-foam-100">
              <span class="min-w-0 break-words">{display(set.name, locale).text ?? t(locale, 'equipment.suit')}</span>
            </h2>
            <p class="mt-0.5 text-[11px] text-foam-500">{set.allPieceCount} {t(locale, 'equipment.pieces')}</p>
          </div>
          <a href={set.path} class="btn btn-ghost h-8 text-[11px]">{t(locale, 'common.details')}<Icon name="arrow-right" size={12} /></a>
        </div>

        {#if effects.length}
          <div class="mt-3 grid gap-2 sm:grid-cols-2">
            {#each effects as effect}
              <div class="rounded-lg border border-hull-600/70 bg-hull-900/40 p-3">
                <p class="mb-1 text-2xs font-semibold text-brass-300">{t(locale, effect.required === 2 ? 'equipment.suit2pc' : 'equipment.suit4pc')}</p>
                {#each effect.items as item}
                  <p class="text-[11px] leading-5 text-foam-400">{item.label}: <span class="text-foam-100">{item.value}</span></p>
                {/each}
              </div>
            {/each}
          </div>
        {:else}
          <p class="mt-3 text-[11px] text-foam-500">{t(locale, 'common.noData')}</p>
        {/if}

        <div class="mt-3 flex flex-wrap gap-1.5">
          {#each set.pieces as piece}
            {@const pieceName = displayName(piece, locale)}
            <a
              href={piece.path}
              data-equip-piece
              class="chip relative inline-flex items-center gap-1.5 overflow-hidden hover:border-brass-500/50 hover:text-foam-100"
              title={`${pieceName.text ?? ''} · ${equipmentPositionLabel(locale, piece.position)}`}
            >
              <span class="text-2xs text-foam-500">{equipmentPositionLabel(locale, piece.position)}</span>
              <span class="max-w-40 truncate">{pieceName.text ?? t(locale, 'equipment.title')}</span>
              <RarityStrip levels={piece.star} thin />
            </a>
          {/each}
        </div>
        <RarityStrip levels={set.rarityLevels} />
      </article>
    {/each}
  </div>
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="sword" title={t(locale, 'common.noMatch')} />
{/if}
