<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  /**
   * Sticky in-page jump bar for long pages. Highlights the section in view, so a
   * page can grow to many sections without users losing their place.
   * Each target element needs the matching id and the `anchor-target` class.
   *
   * On phones a bar of more than three sections is a button that opens the list, between the
   * steps to the section before and after. With `paged`, phones show one section at a time;
   * the sections then stand in a wrapper of the class `parts` (parts.ts).
   */
  import { page } from '$app/state';
  import { tf, type Locale } from '#lib/i18n';
  import { showPart } from '#lib/parts';
  import { keepInRow, scrollRow } from '#lib/scroll-row';
  import { ScrollSpy } from '#lib/scroll-spy.svelte';
  import Icon from './Icon.svelte';
  import RowSteps from './RowSteps.svelte';

  type Item = { id: string; label: string; count?: number | null };
  let { items, label, paged = false, phoneOnly = false }: { items: Item[]; label: string; paged?: boolean; /** Wider pages name the sections elsewhere. */ phoneOnly?: boolean } = $props();
  let locale: Locale = $derived(page.data.locale ?? 'en');
  const spy = new ScrollSpy();
  let nav: HTMLElement | undefined = $state();
  let bar: HTMLElement | undefined = $state();
  let toggle: HTMLElement | undefined = $state();
  let open = $state(false);
  const uid = $props.id();
  const listId = `sections-${uid}`;

  // Sections come and go with a filter or with what the browser has stored.
  let ids = $derived(items.map((item) => item.id).join(' '));
  let at = $derived(Math.max(0, items.findIndex((item) => item.id === spy.active)));
  let steps = $derived([
    { item: items[at - 1], icon: 'arrow-left', key: 'detail.previous' },
    { item: items[at + 1], icon: 'arrow-right', key: 'detail.next' }
  ] as const);

  // Shown before it is watched: an address that names a section finds it open.
  $effect(() => {
    if (paged) showPart(ids.split(' '), items[at]?.id);
  });
  $effect(() => spy.watch(ids.split(' '), '-120px 0px -55% 0px'));

  // Keep the active chip visible when the bar scrolls horizontally.
  $effect(() => {
    if (!spy.active || !bar) return;
    keepInRow(bar, bar.querySelector<HTMLElement>(`[data-target="${spy.active}"]`));
  });

  /** Opens a section; the page may call it too, before it scrolls there. */
  export function go(id: string) {
    open = false;
    // At once: the browser goes to the section right after this click.
    if (paged) showPart(ids.split(' '), id);
    // After it: the mark gives the steps their next address, and the browser would follow that one.
    setTimeout(() => spy.choose(id));
  }
</script>

<svelte:window
  onclick={(event) => {
    if (open && !nav?.contains(event.target as Node)) open = false;
  }}
  onkeydown={(event) => {
    if (!open || event.key !== 'Escape') return;
    open = false;
    toggle?.focus();
  }}
/>

{#snippet step({ item, icon, key }: (typeof steps)[number])}
  {#if item}
    <a class="section-step" href={`#${item.id}`} aria-label={tf(locale, key, { name: item.label })} onclick={() => go(item.id)}><Icon name={icon} size={15} /></a>
  {:else}
    <span class="section-step" aria-hidden="true"><Icon name={icon} size={15} /></span>
  {/if}
{/snippet}

{#if items.length > 1}
  <nav bind:this={nav} class="section-nav {items.length > 3 ? 'section-nav-index' : ''} {phoneOnly ? 'md:hidden' : ''}" aria-label={label}>
    {#if items.length > 3}
      <div class="section-steps">
        {@render step(steps[0])}
        <button bind:this={toggle} type="button" class="section-toggle" aria-expanded={open} aria-controls={listId} onclick={() => (open = !open)}>
          <Icon name="list" size={15} className="shrink-0 text-crimson-300" />
          <span class="line-clamp-2 min-w-0 text-left leading-[1.1rem]"><RubyText text={items[at].label} /></span>
          <span class="ml-auto shrink-0 text-2xs font-normal tabular-nums text-foam-400">{at + 1}/{items.length}</span>
          <Icon name="chevron-down" size={14} className="shrink-0 transition-transform {open ? 'rotate-180' : ''}" />
        </button>
        {@render step(steps[1])}
      </div>
    {/if}
    <ul bind:this={bar} id={listId} class="section-list scroll-row {items.length > 3 ? 'sm:overflow-x-auto' : 'overflow-x-auto'}" data-open={open || undefined} {@attach scrollRow(items.map((item) => item.label).join('|'))}>
      {#each items as item (item.id)}
        <li>
          <a
            href={`#${item.id}`}
            data-target={item.id}
            aria-current={spy.active === item.id ? 'location' : undefined}
            onclick={() => go(item.id)}
            class="section-nav-link"
          >
            <span><RubyText text={item.label} /></span>
            {#if item.count !== undefined && item.count !== null}<span class="opacity-75">{item.count}</span>{/if}
          </a>
        </li>
      {/each}
    </ul>
    <RowSteps row={bar} />
  </nav>
{/if}
