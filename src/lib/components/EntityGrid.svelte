<script lang="ts">
  import type { Snippet } from 'svelte';

  const columnPresets = {
    tiles: 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4',
    roster: 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8'
  };

  let { children, columns = 'tiles' }: { children: Snippet; columns?: 'tiles' | 'roster' } = $props();
</script>

<div class="grid gap-2 {columnPresets[columns]}">
  {@render children()}
</div>
