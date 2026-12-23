<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  /** Floating bar of the sections of a detail page; marks the one in view. */
  import { page } from '$app/state';
  import { ScrollSpy } from '#lib/scroll-spy.svelte';

  type Tab = { id: string; label: string; count?: number | string | null };

  let { tabs, label = '' }: { tabs: Tab[]; label?: string } = $props();

  const spy = new ScrollSpy();
  // Watch again when another entity of the same kind opens: its sections can differ.
  let watched = $derived(`${page.url.pathname} ${tabs.map((tab) => tab.id).join(' ')}`);
  $effect(() => {
    const ids = watched.split(' ').slice(1);
    spy.active = ids[0];
    return spy.watch(ids, '-30% 0px -60% 0px');
  });
</script>

<nav class="detail-tabs" aria-label={label}>
  {#each tabs as tab (tab.id)}
    <a
      href={`#${tab.id}`}
      class="detail-tab"
      aria-current={spy.active === tab.id ? 'true' : undefined}
      onclick={() => spy.choose(tab.id)}
    >
      <span><RubyText text={tab.label} /></span>
    </a>
  {/each}
</nav>
