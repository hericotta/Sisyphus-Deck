<script lang="ts">
  /** Card of a character or Tidemark in a list: 3:4 art, name over a rarity-tinted foot. */
  import { cardSrc, cardSrcset as cardSrcsetOf } from '#lib/assets';
  import EntityPlaceholder from './EntityPlaceholder.svelte';
  import Icon from './Icon.svelte';
  import RarityStrip from './RarityStrip.svelte';

  type Badge = { key: string; label: string } | null;

  let {
    href,
    title,
    imageSrc = null,
    category,
    rarity = null,
    role = null,
    formation = null,
    eager = false
  }: {
    href: string;
    title: string;
    imageSrc?: string | null;
    category: 'character' | 'tidemark';
    rarity?: number | null;
    /** Corner badges: combat role (top right) and formation row (bottom right). */
    role?: Badge;
    formation?: Badge;
    /** Above the fold: load at once and at high priority (LCP candidate). */
    eager?: boolean;
  } = $props();

  const roleIcon: Record<string, string> = { attack: 'sword', defense: 'shield', support: 'heart' };
  // Formation rows as three columns, front on the right (the enemy side).
  const formationColumn: Record<string, number> = { back: 0, middle: 1, front: 2 };

  let broken = $state(false);
  let resolvedSrc = $derived(broken ? null : cardSrc(imageSrc));
  // Card WebPs (scripts/assets/card-thumbs.py) put the face box at 36% of the width, 42% down.
  let isCardCrop = $derived(category === 'character' && /\/cards\//.test(resolvedSrc ?? ''));
  let cardSrcset = $derived(cardSrcsetOf(resolvedSrc));
  // 3 columns on phones up to 8 on 2xl screens; the bust tile is ~6% wider.
  const ROSTER_SIZES = '(min-width: 1536px) 13vw, (min-width: 1280px) 15vw, (min-width: 768px) 19vw, (min-width: 640px) 24vw, 34vw';
  let rarityLevel = $derived(rarity ? Math.min(Math.max(Number(rarity) || 1, 1), 6) : null);
</script>

<a
  {href}
  class="roster-card group"
  style={rarityLevel ? `--rarity: var(--color-rarity-${rarityLevel})` : undefined}
  {title}
>
  <span class="roster-card-media">
    {#if resolvedSrc}
      <img
        src={resolvedSrc}
        srcset={cardSrcset}
        sizes={cardSrcset ? ROSTER_SIZES : undefined}
        alt={title}
        width={480}
        height={640}
        loading={eager ? 'eager' : 'lazy'}
        fetchpriority={eager ? 'high' : undefined}
        decoding="async"
        class={isCardCrop ? 'roster-card-art roster-card-bust' : 'h-full w-full object-cover object-top'}
        onerror={() => (broken = true)}
      />
    {:else}
      <EntityPlaceholder {category} label={title} className="h-full w-full rounded-none border-0" />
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
  </span>
  <RarityStrip levels={rarityLevel} />
</a>
