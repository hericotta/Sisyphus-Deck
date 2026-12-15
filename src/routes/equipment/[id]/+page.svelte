<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { displayName, rarityLabel, rarityStyle, rarityLevelsLabel } from '#lib/format';
  import { formatAttributeType } from '#lib/attribute-registry';
  import DetailHeader from '#lib/components/DetailHeader.svelte';
  import { equipmentPositionLabel } from '#lib/enum-display';
  import { rarityLevels, suitEffects, suitName } from '#lib/equipment-display';
  import DetailBreadcrumb from '#lib/components/DetailBreadcrumb.svelte';
  import EntityPlaceholder from '#lib/components/EntityPlaceholder.svelte';
  import RarityStars from '#lib/components/RarityStars.svelte';
  import Icon from '#lib/components/Icon.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let setPieces: any[] = $derived(data.setPieces ?? []);
  let selectedId = $state<string | number | null>(null);
  let selected = $derived(setPieces.find((piece) => piece.id === selectedId) ?? data.equipment);
  let name = $derived(displayName(selected, locale));
  let suit = $derived(data.suit);
  let setName = $derived(suitName(suit, locale, t(locale, 'equipment.suit')));
  let setLevels = $derived(rarityLevels(setPieces));
  let effects = $derived(suitEffects(suit, locale));
  // Each piece exists once per quality tier: the tier picker narrows the six slots.
  let tierPieces = $derived(setPieces.filter((piece) => piece.star === selected.star));
  let tiers = $derived([...setLevels].sort((a, b) => b - a));

  function select(piece: any) {
    selectedId = piece.id;
    // Keep the URL shareable without a full navigation.
    if (typeof history !== 'undefined') history.replaceState(null, '', piece.path);
  }
  function selectTier(star: number) {
    const next = setPieces.find((piece) => piece.star === star && piece.position === selected.position) ?? setPieces.find((piece) => piece.star === star);
    if (next) select(next);
  }
  const stat = (type: number, value: number) => formatAttributeType(type, Math.round(value), locale);
</script>

<svelte:head><title>{setName} · {t(locale, 'equipment.title')}</title></svelte:head>

<DetailBreadcrumb
  items={[
    { label: t(locale, 'equipment.title'), href: '/equipment' },
    { label: setName },
    { label: name.text ?? t(locale, 'equipment.title') }
  ]}
/>

<section class="panel p-4 sm:p-5" data-equipment-set-detail={suit?.id ?? ''}>
  <div class="flex items-start gap-3 border-b border-hull-600/60 pb-4">
    <EntityPlaceholder category="equipment" compact className="h-14 w-14 shrink-0" />
    <DetailHeader
      className="min-w-0 flex-1"
      title={setName}
      chips={[
        ...(setLevels.length ? [{ label: rarityLevelsLabel(setLevels), tone: 'gold' as const }] : []),
        { label: `${setPieces.length} ${t(locale, 'equipment.pieces')}` }
      ]}
    />
  </div>

  <section class="mt-4">
    <h2 class="section-title mb-2">{t(locale, 'equipment.setEffects')}</h2>
    {#if effects.length}
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {#each effects as effect (effect.required)}
          <div class="rounded-lg border border-hull-600/70 bg-hull-900/40 p-3">
            <p class="mb-1 text-2xs font-semibold text-brass-300">
              {t(locale, effect.required === 2 ? 'equipment.suit2pc' : 'equipment.suit4pc')}
            </p>
            {#each effect.items as item, index (index)}
              <p class="text-xs leading-5 text-foam-400">{item.label}: <span class="text-foam-100">{item.value}</span></p>
            {/each}
          </div>
        {/each}
      </div>
    {:else}
      <p class="text-xs text-foam-500">{t(locale, 'common.noData')}</p>
    {/if}
  </section>

  <section class="mt-5">
    <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
      <h2 class="section-title">{t(locale, 'equipment.parts')}</h2>
      {#if tiers.length > 1}
        <div class="flex flex-wrap gap-1" role="tablist" aria-label={t(locale, 'equipment.quality')}>
          {#each tiers as star (star)}
            <button
              type="button"
              role="tab"
              aria-selected={star === selected.star}
              data-equip-tier={star}
              class="rounded-md border px-2.5 py-1 text-xs transition {star === selected.star ? 'border-crimson-400/70 bg-crimson-500/10' : 'border-hull-600/70 hover:border-hull-400'}"
              onclick={() => selectTier(star)}
            ><span class="chip-rarity-text" style={rarityStyle(star)}>{rarityLabel(star)}</span></button>
          {/each}
        </div>
      {/if}
    </div>
    <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6" role="listbox" aria-label={t(locale, 'equipment.parts')}>
      {#each tierPieces as piece (piece.id)}
        {@const pieceName = displayName(piece, locale)}
        <button
          type="button"
          role="option"
          aria-selected={piece.id === selected.id}
          data-equip-part={piece.id}
          class="flex min-h-11 w-full min-w-0 items-center gap-2 rounded-lg border p-2 text-left transition {piece.id === selected.id
            ? 'border-crimson-400/70 bg-crimson-500/10'
            : 'border-hull-600/70 bg-hull-900/40 hover:border-hull-400'}"
          onclick={() => select(piece)}
        >
          <EntityPlaceholder category="equipment" compact className="h-7 w-7 shrink-0" />
          <span class="min-w-0 flex-1">
            <span class="block text-2xs text-foam-500">{equipmentPositionLabel(locale, piece.position)}</span>
            <span class="mt-0.5 block truncate text-xs text-foam-200" title={pieceName.text ?? undefined}>{pieceName.text ?? t(locale, 'equipment.title')}</span>
          </span>
        </button>
      {/each}
    </div>

    <div class="mt-3 grid gap-4 rounded-lg border border-hull-600/70 bg-hull-900/40 p-3 sm:p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]" data-equip-selected>
      <div>
        <div class="flex flex-wrap items-center gap-2">
          <h3 class="min-w-0 break-words text-sm font-medium text-foam-100">{name.text ?? t(locale, 'equipment.title')}</h3>
          <RarityStars levels={[selected.star]} />
        </div>
        <div class="mt-2 flex flex-wrap gap-1.5">
          <span class="chip">{t(locale, 'equipment.position')}: {equipmentPositionLabel(locale, selected.position)}</span>
          <span class="chip">{t(locale, 'equipment.maxLevel')}: +{selected.maxLevel ?? '—'}</span>
          {#if selected.baseExp != null}<span class="chip">{t(locale, 'equipment.baseExp')}: {selected.baseExp}</span>{/if}
        </div>
        <a class="link mt-3 inline-flex items-center gap-1 text-xs" href="/equipment/system"><Icon name="info" size={12} />{t(locale, 'equipment.systemTitle')}</a>
      </div>
      {#if selected.mainStats?.length}
        <div>
          <h4 class="mb-1.5 text-xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'equipment.mainStats')}</h4>
          <ul class="divide-y divide-hull-700/60 text-sm">
            {#each selected.mainStats as main (main.type)}
              {@const from = stat(main.type, main.base)}
              <li class="flex items-center justify-between gap-3 py-1.5" data-equip-main={main.type}>
                <span class="text-foam-300">{from.known ? from.label : `${from.label} #${main.type}`}</span>
                <span class="tabular-nums text-foam-100">{from.value} <span class="text-foam-500">→</span> {stat(main.type, main.max).value}</span>
              </li>
            {/each}
          </ul>
          <p class="mt-2 text-2xs leading-4 text-foam-500">{tf(locale, 'equipment.mainStatsNote', { max: selected.maxLevel ?? '?' })}</p>
        </div>
      {/if}
    </div>
  </section>
</section>
