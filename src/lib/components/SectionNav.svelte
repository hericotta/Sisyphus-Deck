<script lang="ts">
  /**
   * Sticky in-page jump bar for long pages. Highlights the section in view, so a
   * page can grow to many sections without users losing their place.
   * Each target element needs the matching id and the `anchor-target` class.
   */
  import { onMount } from 'svelte';

  type Item = { id: string; label: string; count?: number | null };
  let { items, label }: { items: Item[]; label: string } = $props();
  let active = $state<string | null>(null);
  let bar: HTMLElement | undefined = $state();

  onMount(() => {
    const seen = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) seen.set(entry.target.id, entry.isIntersecting);
        const first = items.find((item) => seen.get(item.id));
        if (first) active = first.id;
      },
      { rootMargin: '-120px 0px -55% 0px' }
    );
    for (const item of items) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  });

  // Keep the active chip visible when the bar scrolls horizontally (mobile).
  $effect(() => {
    if (!active || !bar) return;
    bar.querySelector<HTMLElement>(`[data-target="${active}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
</script>

{#if items.length > 1}
  <nav class="section-nav" aria-label={label}>
    <ul bind:this={bar} class="flex gap-1.5 overflow-x-auto py-2 [scrollbar-width:none]">
      {#each items as item (item.id)}
        <li class="shrink-0">
          <a
            href={`#${item.id}`}
            data-target={item.id}
            aria-current={active === item.id ? 'location' : undefined}
            class="section-nav-link"
          >
            {item.label}
            {#if item.count !== undefined && item.count !== null}<span class="text-foam-500">{item.count}</span>{/if}
          </a>
        </li>
      {/each}
    </ul>
  </nav>
{/if}
