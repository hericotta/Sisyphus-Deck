<script lang="ts">
  import { r2Src } from '#lib/assets';
  import type { EntityCategory } from '#lib/entity-display';
  import EntityPlaceholder from './EntityPlaceholder.svelte';

  // Game icon from R2 (icons/…) in the placeholder's frame; the category
  // placeholder when the item has no icon on R2.
  let {
    src = null,
    category = 'item',
    label = '',
    compact = false,
    className = ''
  }: {
    src?: string | null;
    category?: EntityCategory;
    label?: string;
    compact?: boolean;
    className?: string;
  } = $props();

  let icon = $derived(r2Src(src));
</script>

{#if icon}
  <div
    class="item-icon relative aspect-square overflow-hidden rounded-lg border border-ink-700/80 bg-ink-950 {compact ? 'p-0.5' : 'p-1'} {className}"
    role={label ? 'img' : undefined}
    aria-label={label || undefined}
  >
    <img src={icon} alt="" width="128" height="128" loading="lazy" decoding="async" class="h-full w-full object-contain" />
  </div>
{:else}
  <EntityPlaceholder {category} {label} {compact} {className} />
{/if}
