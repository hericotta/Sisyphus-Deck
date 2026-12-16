<script lang="ts">
  import EntityPlaceholder from './EntityPlaceholder.svelte';
  import type { EntityCategory } from '#lib/entity-display';
  import Icon from './Icon.svelte';
  import { cardSrc, cardSrcset as cardSrcsetOf } from '#lib/assets';

  type MetaItem = { label: string; tone?: 'default' | 'ember' | 'gold' | 'jade' | 'missing' };
  /** Face centre (fx, fy) and waist line (wy) of the source art, in source pixels (scripts/assets/card-thumbs.py). */
  type ImageFrame = { animated?: boolean; w: number; h: number; cx: number; cy: number; s: number };

  let {
    href,
    title,
    subtitle = '',
    summary = '',
    imageSrc = null,
    imageAlt = '',
    category = 'item',
    badge = '',
    meta = [],
    variant = 'dossier',
    rarity = null,
    imageFrame = null,
    role = null,
    formation = null,
    eager = false
  }: {
    href: string;
    title: string;
    subtitle?: string;
    summary?: string;
    imageSrc?: string | null;
    imageAlt?: string;
    category?: EntityCategory;
    badge?: string;
    meta?: MetaItem[];
    variant?: 'portrait' | 'dossier' | 'compact' | 'roster';
    rarity?: number | null;
    imageFrame?: ImageFrame | null;
    /** Roster corner badges: combat role (top right) and formation row (bottom right). */
    role?: { key: string; label: string } | null;
    formation?: { key: string; label: string } | null;
    /** Above-the-fold tile: load at once and at high priority (LCP candidate). */
    eager?: boolean;
  } = $props();

  const roleIcon: Record<string, string> = { attack: 'sword', defense: 'shield', support: 'heart' };
  // Formation rows as three columns, front on the right (the enemy side).
  const formationColumn: Record<string, number> = { back: 0, middle: 1, front: 2 };

  // Portrait crop like the card WebPs (scripts/assets/card-thumbs.py): the face box
  // (centre cx, cy and width s, in source pixels) is 36% of the card width, centred
  // across and 42% down the 3:4 box.
  // Roster tiles frame a bust like the HSR list portraits: face box 38% of the
  // tile width, centred 32% down, the body fading out towards the foot.
  const BUST_W = 0.38;
  const BUST_Y = 32;
  let frameStyle = $derived.by(() => {
    const f = imageFrame;
    if (!f || !(f.s > 0)) return null;
    const k = BUST_W / f.s; // card widths per source pixel
    const width = f.w * k * 100;
    const left = 50 - f.cx * k * 100;
    const top = BUST_Y - f.cy * k * 0.75 * 100;
    return `position:absolute;max-width:none;width:${width.toFixed(2)}%;height:auto;left:${left.toFixed(2)}%;top:${top.toFixed(2)}%`;
  });

  /** Show the first frame of an animated image as a still (canvas copy). */
  function freeze(node: HTMLImageElement, enabled: boolean) {
    if (!enabled) return;
    let canvas: HTMLCanvasElement | null = null;
    node.style.opacity = '0';
    const draw = () => {
      if (!node.naturalWidth) return;
      canvas = document.createElement('canvas');
      canvas.width = node.naturalWidth;
      canvas.height = node.naturalHeight;
      canvas.getContext('2d')?.drawImage(node, 0, 0);
      canvas.className = node.className;
      canvas.setAttribute('style', node.getAttribute('style') ?? '');
      canvas.style.opacity = '';
      canvas.setAttribute('aria-hidden', 'true');
      node.after(canvas);
    };
    if (node.complete) draw();
    else node.addEventListener('load', draw, { once: true });
    return {
      destroy() {
        canvas?.remove();
      }
    };
  }

  let broken = $state(false);
  let resolvedSrc = $derived(broken ? null : cardSrc(imageSrc));
  let showImage = $derived(Boolean(resolvedSrc));
  // Card WebPs (scripts/assets/card-thumbs.py) put the face box at 36% of the width, 42% down.
  let isCardCrop = $derived(category === 'character' && /\/cards\//.test(resolvedSrc ?? ''));
  // 300w copies of the 600w card WebPs (scripts/assets/card-sizes.py) for responsive tiles.
  let cardSrcset = $derived(cardSrcsetOf(resolvedSrc));
  // Roster grid: 3 columns on phones up to 8 on 2xl screens; the bust tile is ~6% wider.
  const ROSTER_SIZES = '(min-width: 1536px) 13vw, (min-width: 1280px) 15vw, (min-width: 768px) 19vw, (min-width: 640px) 24vw, 34vw';
  let rarityLevel = $derived(rarity !== null && rarity !== undefined ? Math.min(Math.max(Number(rarity) || 1, 1), 6) : null);
  let mediaAspect = $derived(
    variant === 'portrait' ? 'aspect-[3/4]' : variant === 'compact' ? 'aspect-[4/3]' : 'aspect-square'
  );

  function toneClass(tone: MetaItem['tone']): string {
    if (tone === 'ember') return 'chip-ember';
    if (tone === 'gold') return 'chip-gold';
    if (tone === 'jade') return 'chip-jade';
    if (tone === 'missing') return 'chip-missing';
    return '';
  }
</script>

{#if variant === 'roster'}
  <!-- Dense roster tile: art-first 3:4 card, name over a rarity-tinted foot. -->
  <a
    {href}
    class="roster-card group"
    style={rarityLevel ? `--rarity: var(--color-rarity-${rarityLevel})` : undefined}
    title={title}
  >
    <span class="roster-card-media">
      {#if showImage}
        {#if frameStyle}
          <img
            src={resolvedSrc ?? ''}
            alt={imageAlt || title}
            loading="lazy"
            decoding="async"
            class="roster-card-art"
            style={frameStyle}
            use:freeze={Boolean(imageFrame?.animated)}
            onerror={() => (broken = true)}
          />
        {:else}
          <img
            src={resolvedSrc ?? ''}
            srcset={cardSrcset}
            sizes={cardSrcset ? ROSTER_SIZES : undefined}
            alt={imageAlt || title}
            width={480}
            height={640}
            loading={eager ? 'eager' : 'lazy'}
            fetchpriority={eager ? 'high' : undefined}
            decoding="async"
            class={isCardCrop ? 'roster-card-art roster-card-bust' : 'h-full w-full object-cover object-top'}
            onerror={() => (broken = true)}
          />
        {/if}
      {:else}
        <EntityPlaceholder {category} label={title} className="h-full w-full rounded-none border-0" />
      {/if}
      {#if !rarityLevel && badge}
        <span class="roster-card-rarity">{badge}</span>
      {/if}
      {#if role}
        <span class="roster-card-badge top-1.5" title={role.label} aria-label={role.label} role="img">
          <Icon name={roleIcon[role.key] ?? 'circle'} size={14} strokeWidth={2} />
        </span>
      {/if}
      {#if formation && formation.key in formationColumn}
        <span class="roster-card-badge bottom-1.5" title={formation.label} aria-label={formation.label} role="img">
          <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
            {#each [0, 1, 2] as col (col)}
              <rect x={1 + col * 4.5} y="2" width="3" height="10" rx="1" fill="currentColor" opacity={col === formationColumn[formation.key] ? 1 : 0.28} />
            {/each}
          </svg>
        </span>
      {/if}
    </span>
    <span class="roster-card-foot">
      <span class="block truncate text-[13px] font-semibold leading-5 text-foam-100 transition-colors group-hover:text-crimson-300" translate="no">{title}</span>
      {#if subtitle}
        <span class="block truncate text-2xs leading-4 text-foam-500">{subtitle}</span>
      {/if}
      {#if rarityLevel}
        <span class="roster-card-stars" aria-label={`${rarityLevel}★`}>{'★'.repeat(rarityLevel)}</span>
      {/if}
    </span>
  </a>
{:else}
<a
  {href}
  class="zr-card group flex min-w-0 flex-col focus-visible:ring-2 focus-visible:ring-crimson-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-hull-950"
>
  {#if showImage}
  <div class="zr-card-media relative {mediaAspect} overflow-hidden border-b border-hull-600/50 bg-hull-950/75">
    <img
      src={resolvedSrc ?? ''}
      alt={imageAlt || title}
      width={600}
      height={600}
      loading="lazy"
      decoding="async"
      class="relative h-full w-full object-contain object-center p-2"
      onerror={() => (broken = true)}
    />
    {#if rarityLevel}
      <span class="absolute inset-x-0 top-0 z-10 h-0.5" style={`background: var(--color-rarity-${rarityLevel})`}></span>
      <span class="card-gem" style={`border-color: color-mix(in oklab, var(--color-rarity-${rarityLevel}) 55%, transparent); color: var(--color-rarity-${rarityLevel})`}>
        {rarityLevel}★
      </span>
    {:else if badge}
      <span class="absolute left-2 top-2 chip chip-gold border-hull-950/70 bg-hull-950/85 px-1.5 py-0 text-2xs">
        {badge}
      </span>
    {/if}
  </div>
  {:else if rarityLevel}
    <span class="h-0.5 w-full" style={`background: var(--color-rarity-${rarityLevel})`}></span>
  {/if}

  <div class="flex min-h-0 flex-1 flex-col {variant === 'compact' ? 'p-2.5' : 'p-3'}">
    {#if !showImage && (badge || rarityLevel)}
      <span class="mb-1 flex gap-1">
        {#if rarityLevel}<span class="chip px-1.5 py-0 text-2xs" style={`color: var(--color-rarity-${rarityLevel})`}>{rarityLevel}★</span>{/if}
        {#if badge}<span class="chip chip-gold px-1.5 py-0 text-2xs">{badge}</span>{/if}
      </span>
    {/if}
    <h3
      class="zr-card-title truncate {variant === 'compact' ? 'text-xs' : 'text-sm'} font-semibold"
      translate="no"
    >{title}</h3>
    {#if subtitle}
      <p class="mt-0.5 truncate text-2xs text-foam-500">{subtitle}</p>
    {/if}
    {#if summary}
      <p class="mt-1.5 line-clamp-2 text-xs leading-4 text-foam-400">{summary}</p>
    {/if}
    {#if meta.length}
      <div class="mt-auto flex flex-wrap gap-1 {variant === 'compact' ? 'pt-1' : 'pt-2.5'}">
        {#each meta as item}
          <span class="chip {toneClass(item.tone)} px-1.5 py-0 text-2xs">{item.label}</span>
        {/each}
      </div>
    {/if}
  </div>
</a>
{/if}
