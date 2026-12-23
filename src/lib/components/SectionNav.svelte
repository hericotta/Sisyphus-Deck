<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  /**
   * Sticky in-page jump bar for long pages. Highlights the section in view, so a
   * page can grow to many sections without users losing their place.
   * Each target element needs the matching id and the `anchor-target` class.
   */
  import { ScrollSpy } from '#lib/scroll-spy.svelte';

  type Item = { id: string; label: string; count?: number | null };
  let { items, label }: { items: Item[]; label: string } = $props();
  const spy = new ScrollSpy();
  let bar: HTMLElement | undefined = $state();

  // Sections come and go with a filter or with what the browser has stored.
  let ids = $derived(items.map((item) => item.id).join(' '));
  $effect(() => spy.watch(ids.split(' '), '-120px 0px -55% 0px'));

  // Keep the active chip visible when the bar scrolls horizontally (mobile).
  $effect(() => {
    if (!spy.active || !bar) return;
    bar.querySelector<HTMLElement>(`[data-target="${spy.active}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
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
            aria-current={spy.active === item.id ? 'location' : undefined}
            onclick={() => spy.choose(item.id)}
            class="section-nav-link"
          >
            <RubyText text={item.label} />
            {#if item.count !== undefined && item.count !== null}<span class="text-foam-500">{item.count}</span>{/if}
          </a>
        </li>
      {/each}
    </ul>
  </nav>
{/if}
