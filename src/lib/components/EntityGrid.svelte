<script lang="ts">
  import type { Snippet } from 'svelte';

  const columnPresets = {
    tiles: 'entity-tiles grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 3xl:grid-cols-5 4xl:grid-cols-6',
    /** Two short tiles side by side on phones, for long lists of names. */
    pairs: 'tile-pairs entity-tiles grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 3xl:grid-cols-5 4xl:grid-cols-6',
    /** The bag of the game on phones: small tiles, the picture over the name. */
    bag: 'tile-bag entity-tiles grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6 4xl:grid-cols-7',
    roster: 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 3xl:grid-cols-10 4xl:grid-cols-12'
  };

  let { children, columns = 'tiles' }: { children: Snippet; columns?: keyof typeof columnPresets } = $props();
</script>

<div class="grid gap-2 {columnPresets[columns]}">
  {@render children()}
</div>
