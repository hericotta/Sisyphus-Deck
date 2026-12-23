<script lang="ts">
  import type { Snippet } from 'svelte';

  const columnPresets = {
    tiles: 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4',
    /** Two short tiles side by side on phones, for long lists of names. */
    pairs: 'tile-pairs grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4',
    roster: 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8'
  };

  let { children, columns = 'tiles' }: { children: Snippet; columns?: keyof typeof columnPresets } = $props();
</script>

<div class="grid gap-2 {columnPresets[columns]}">
  {@render children()}
</div>
