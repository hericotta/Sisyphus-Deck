<script lang="ts">
  import { cardSrc } from '#lib/assets';
  import { rarityStyle } from '#lib/format';
  import Icon from './Icon.svelte';

  // Square portrait of the game itself (crew, Tidemark or monster head) from
  // R2 (or the head of a story figure, /cards/cast/), with the rarity colour along its foot. Decorative unless `label` is set.
  let {
    src = null,
    label = '',
    size = 40,
    rarity = null,
    icon = 'users',
    round = false,
    className = ''
  }: {
    src?: string | null;
    label?: string;
    /** Edge length in CSS pixels. */
    size?: number;
    rarity?: number | null;
    /** Icon shown when there is no portrait. */
    icon?: string;
    round?: boolean;
    className?: string;
  } = $props();

  let image = $derived(cardSrc(src));
</script>

<span
  class="portrait {round ? 'portrait-round' : ''} {rarity ? 'portrait-rarity' : ''} {className}"
  style="--size:{size / 16}rem;{rarity ? rarityStyle(rarity) : ''}"
  role={label ? 'img' : undefined}
  aria-label={label || undefined}
  aria-hidden={label ? undefined : 'true'}
>
  {#if image}
    <img src={image} alt="" width={size} height={size} loading="lazy" decoding="async" />
  {:else}
    <Icon name={icon} size={Math.round(size * 0.4)} />
  {/if}
</span>
