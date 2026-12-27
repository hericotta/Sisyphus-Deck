<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  /**
   * Floating bar of the sections of a detail page; marks the one in view.
   * `parts` gathers the sections of a long page (tab.part names theirs): below the computer
   * layout the bar shows the parts, and the page one of them at a time (parts.ts).
   */
  import { page } from '$app/state';
  import { showPart } from '#lib/parts';
  import { ScrollSpy } from '#lib/scroll-spy.svelte';

  type Tab = { id: string; label: string; count?: number | string | null; part?: string };
  type Part = { id: string; label: string };

  let { tabs, parts = [], label = '', active = $bindable('') }: { tabs: Tab[]; parts?: Part[]; label?: string; /** The section in view. */ active?: string } = $props();

  const spy = new ScrollSpy();
  let part = $derived(tabs.find((tab) => tab.id === spy.active)?.part ?? parts[0]?.id);
  const show = (id: string | undefined) => {
    if (id) showPart(parts.map((entry) => entry.id), id);
  };
  // Shown before it is watched: an address that names a section finds it open.
  $effect(() => show(part));
  $effect(() => {
    active = spy.active;
  });

  // Watch again when another entity of the same kind opens: its sections can differ.
  let watched = $derived(`${page.url.pathname} ${tabs.map((tab) => tab.id).join(' ')}`);
  let path = '';
  $effect(() => {
    const [here, ...ids] = watched.split(' ');
    if (path && path !== here) spy.reopen();
    path = here!;
    spy.active = ids[0]!;
    return spy.watch(ids, '-30% 0px -60% 0px');
  });

  function go(id: string) {
    spy.choose(id);
    // At once: the browser goes to the section right after this click.
    show(tabs.find((tab) => tab.id === id)?.part);
  }
</script>

<nav class="detail-tabs" aria-label={label}>
  {#each parts as entry (entry.id)}
    {@const first = tabs.find((tab) => tab.part === entry.id)?.id}
    {#if first}
      <a href={`#${first}`} class="detail-tab detail-tab-part lg:hidden" aria-current={part === entry.id ? 'true' : undefined} onclick={() => go(first)}>
        <span><RubyText text={entry.label} /></span>
      </a>
    {/if}
  {/each}
  {#each tabs as tab (tab.id)}
    <a
      href={`#${tab.id}`}
      class="detail-tab {parts.length ? 'max-lg:hidden' : ''}"
      aria-current={spy.active === tab.id ? 'true' : undefined}
      onclick={() => go(tab.id)}
    >
      <span><RubyText text={tab.label} /></span>
    </a>
  {/each}
</nav>
