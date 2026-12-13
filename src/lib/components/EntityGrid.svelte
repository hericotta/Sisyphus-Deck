<script lang="ts">
  import type { Snippet } from 'svelte';

  const columnPresets: Record<string, string> = {
    cards: 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4',
    wide: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
    compact: 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6'
  };

  let {
    children,
    columns = 'cards',
    density = 'comfortable',
    className = ''
  }: {
    children: Snippet;
    columns?: string;
    density?: 'comfortable' | 'compact';
    className?: string;
  } = $props();

  let columnClass = $derived(columnPresets[columns] ?? columns);
</script>

<div class="grid {density === 'compact' ? 'gap-2' : 'gap-3'} {columnClass} {className}">
  {@render children()}
</div>
