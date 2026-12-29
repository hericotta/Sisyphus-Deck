<script lang="ts">
  import { withLang } from '#lib/link-language';
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, displayName, rarityLabel, rarityStyle, rarityLevelsLabel } from '#lib/format';
  import { formatAttributeType } from '#lib/attribute-registry';
  import { equipmentPositionLabel } from '#lib/enum-display';
  import { rarityLevels, suitEffects, suitName } from '#lib/equipment-display';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import RarityStrip from '#lib/components/RarityStrip.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import { page } from '$app/state';
  import JsonLd from '#lib/components/JsonLd.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { r2Src } from '#lib/assets';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let setPieces: any[] = $derived(data.setPieces ?? []);
  let suit = $derived(data.suit);
  let setName = $derived(suitName(suit, locale, t(locale, 'equipment.suit')));
  let setLevels = $derived(rarityLevels(setPieces));
  let effects = $derived(suitEffects(suit, locale));

  // Piece filters: position and rarity. The list page passes its own filters
  // in the query (?position=&rare=); a value the set lacks falls back to "all".
  let positions = $derived([...new Set(setPieces.map((piece) => piece.position).filter((v) => v != null))].sort((a, b) => a - b));
  let rarities = $derived([...setLevels].map(Number).sort((a, b) => b - a));
  const queryValue = (key: string, allowed: number[]) => {
    const value = Number(page.url.searchParams.get(key));
    return allowed.includes(value) ? String(value) : '';
  };
  // Writable deriveds: a click overrides them; opening another set resets them.
  let positionFilter = $derived(queryValue('position', positions));
  let rareFilter = $derived(queryValue('rare', rarities));
  let selectedId = $derived<string | number | null>(data.equipment?.id ?? null);
  let visiblePieces = $derived(
    setPieces
      .filter((piece) => (!positionFilter || String(piece.position) === positionFilter) && (!rareFilter || String(piece.star) === rareFilter))
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || (b.star ?? 0) - (a.star ?? 0))
  );
  // The detail panel shows a listed piece; with nothing listed it keeps the last one.
  let selected = $derived.by(() => {
    const base = setPieces.find((piece) => piece.id === selectedId) ?? data.equipment;
    if (!visiblePieces.length || visiblePieces.some((piece) => piece.id === base.id)) return base;
    return visiblePieces[0];
  });

  /** Address of a piece with the filters in use. */
  function pieceHref(piece: any) {
    const query = new URLSearchParams();
    if (positionFilter) query.set('position', positionFilter);
    if (rareFilter) query.set('rare', rareFilter);
    const qs = query.toString();
    return qs ? `${piece.path}?${qs}` : piece.path;
  }
  function select(piece: any) {
    selectedId = piece.id;
    // Keep the URL shareable without a full navigation.
    history.replaceState(history.state, '', withLang(pieceHref(piece), locale));
  }
  /** A plain click selects in place; a new tab or window opens the piece's own page. */
  function pick(event: MouseEvent, piece: any) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    select(piece);
  }
  /** After a filter change stay on the same piece, else the same position, else the first listed. */
  function setFilter(kind: 'position' | 'rare', value: string) {
    const previous = selected;
    if (kind === 'position') positionFilter = value;
    else rareFilter = value;
    const next =
      visiblePieces.find((piece) => piece.id === previous.id) ??
      visiblePieces.find((piece) => piece.position === previous.position) ??
      visiblePieces[0];
    select(next ?? previous);
  }
  let name = $derived(displayName(selected, locale));
  let description = $derived(display(selected.description, locale).text?.trim() || null);
  const stat = (type: number, value: number) => formatAttributeType(type, Math.round(value), locale);
</script>

<svelte:head><title>{name.text ? `${name.text} ${rarityLabel(selected.star, locale)} · ` : ''}{setName} · {t(locale, 'equipment.title')}</title></svelte:head>

<JsonLd
  data={{
    '@context': 'https://schema.org',
    '@type': 'Thing',
    name: setName,
    image: r2Src(suit?.iconSrc) ?? undefined,
    url: page.url.origin + page.url.pathname
  }}
/>

<div data-equipment-set-detail={suit?.id ?? ''}>
<EntityDetailLayout
  archetype="ledger"
  domain="crew"
  eyebrow={t(locale, 'equipment.title')}
  title={setName}
  backHref="/equipment"
  backLabel={t(locale, 'equipment.title')}
  thumb={suit?.iconSrc}
  thumbIcon="shield"
  place={data.place}
  {locale}
>
  {#snippet chips()}
    {#if setLevels.length}<span class="chip chip-gold"><RubyText text={rarityLevelsLabel(setLevels, locale)} /></span>{/if}
    <span class="chip">{setPieces.length} {t(locale, 'equipment.pieces')}</span>
  {/snippet}

<section class="panel p-4 sm:p-5">
  <section>
    <h2 class="section-title mb-2">{t(locale, 'equipment.setEffects')}</h2>
    {#if effects.length}
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {#each effects as effect (effect.required)}
          <div class="tile">
            <p class="mb-1 text-2xs font-semibold text-brass-300">
              <RubyText text={t(locale, effect.required === 2 ? 'equipment.suit2pc' : 'equipment.suit4pc')} />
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
    <div class="mb-2 flex flex-wrap items-baseline justify-between gap-2">
      <h2 class="section-title">{t(locale, 'equipment.parts')}</h2>
      <span class="text-2xs tabular-nums text-foam-500">{visiblePieces.length}/{setPieces.length}</span>
    </div>
    {#if setPieces.length > 1}
      <div class="mb-3 space-y-2" data-equip-filters>
        <fieldset class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <legend class="float-left mr-1 w-20 shrink-0 pt-1 text-2xs font-semibold uppercase tracking-wide text-foam-400">{t(locale, 'equipment.position')}</legend>
          <div class="chip-row">
            <label class="chip-option"><input type="radio" name="equip-position" value="" checked={positionFilter === ''} onchange={() => setFilter('position', '')} /><span>{t(locale, 'common.all')}</span></label>
            {#each positions as position (position)}
              <label class="chip-option"><input type="radio" name="equip-position" value={String(position)} checked={positionFilter === String(position)} onchange={() => setFilter('position', String(position))} /><span><RubyText text={equipmentPositionLabel(locale, position)} /></span></label>
            {/each}
          </div>
        </fieldset>
        <fieldset class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <legend class="float-left mr-1 w-20 shrink-0 pt-1 text-2xs font-semibold uppercase tracking-wide text-foam-400">{t(locale, 'equipment.rare')}</legend>
          <div class="chip-row">
            <label class="chip-option"><input type="radio" name="equip-rare" value="" checked={rareFilter === ''} onchange={() => setFilter('rare', '')} /><span>{t(locale, 'common.all')}</span></label>
            {#each rarities as star (star)}
              <label class="chip-option"><input type="radio" name="equip-rare" value={String(star)} checked={rareFilter === String(star)} onchange={() => setFilter('rare', String(star))} /><span class="chip-rarity-text" style={rarityStyle(star)}><RubyText text={rarityLabel(star, locale)} /></span></label>
            {/each}
          </div>
        </fieldset>
      </div>
    {/if}
    <!-- On phones the chosen piece stands above the list, where a tap shows its effect. -->
    <div class="flex flex-col gap-3">
    {#if visiblePieces.length}
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6" role="listbox" aria-label={t(locale, 'equipment.parts')} data-sveltekit-preload-data="false">
        {#each visiblePieces as piece (piece.id)}
          {@const pieceName = displayName(piece, locale)}
          <a
            href={pieceHref(piece)}
            role="option"
            aria-selected={piece.id === selected.id}
            data-equip-part={piece.id}
            class="relative flex min-h-11 w-full min-w-0 items-center gap-2 overflow-hidden rounded-lg border p-2 pb-2.5 text-left transition {piece.id === selected.id
              ? 'border-crimson-400/70 bg-crimson-500/10'
              : 'border-hull-600/70 bg-hull-900/40 hover:border-hull-400'}"
            onclick={(event) => pick(event, piece)}
            onkeydown={(event) => {
              // A link does not answer to Space by itself; an option should.
              if (event.key !== ' ') return;
              event.preventDefault();
              select(piece);
            }}
          >
            <Portrait src={piece.iconSrc} icon="shield" size={36} rarity={piece.star} />
            <span class="min-w-0 flex-1">
              <span class="block text-2xs text-foam-500"><RubyText text={equipmentPositionLabel(locale, piece.position)} /></span>
              <span class="mt-0.5 line-clamp-2 text-xs leading-4 text-foam-200" title={pieceName.text ?? undefined}>{pieceName.text ?? t(locale, 'equipment.title')}</span>
            </span>
            <RarityStrip levels={piece.star} thin />
          </a>
        {/each}
      </div>
    {:else}
      <p class="text-xs text-foam-500">{t(locale, 'common.noMatch')}</p>
    {/if}

    <div class="grid gap-4 rounded-lg border border-hull-600/70 bg-hull-900/40 p-3 max-md:order-first sm:p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]" data-equip-selected>
      <div>
        <div class="flex items-center gap-3">
          <Portrait src={selected.iconSrc} icon="shield" size={64} rarity={selected.star} />
          <div class="flex min-w-0 flex-wrap items-center gap-2">
            <h3 class="min-w-0 break-words text-sm font-medium text-foam-100">{name.text ?? t(locale, 'equipment.title')}</h3>
            <span class="chip chip-rarity" style={rarityStyle(selected.star)}><RubyText text={rarityLabel(selected.star, locale)} /></span>
          </div>
        </div>
        <div class="mt-2 flex flex-wrap gap-1.5">
          <span class="chip">{t(locale, 'equipment.position')}: <RubyText text={equipmentPositionLabel(locale, selected.position)} /></span>
          <span class="chip">{t(locale, 'equipment.maxLevel')}: +{selected.maxLevel ?? '—'}</span>
          {#if selected.baseExp != null}<span class="chip">{t(locale, 'equipment.baseExp')}: {selected.baseExp}</span>{/if}
        </div>
        <a class="link mt-3 inline-flex items-center gap-1 text-xs" href="/equipment/system"><Icon name="info" size={12} /><RubyText text={t(locale, 'equipment.systemTitle')} /></a>
        {#if description}<p class="mt-3 text-sm leading-6 text-foam-300" data-equip-description><RubyText text={description} /></p>{/if}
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
    </div>
  </section>
</section>
</EntityDetailLayout>
</div>
