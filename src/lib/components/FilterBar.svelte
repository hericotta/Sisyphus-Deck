<script lang="ts">
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import { LANG_PARAM } from '#lib/link-language';
  import { t, type Locale } from '#lib/i18n';
  import Icon from './Icon.svelte';

  let {
    action = '',
    title = '',
    activeCount,
    locale = 'en',
    collapsible = true,
    summaryLabel = '',
    submitLabel = '',
    resetLabel = '',
    resetHref = '',
    onreset,
    children,
    className = ''
  }: {
    action?: string;
    title?: string;
    activeCount?: number;
    locale?: Locale;
    collapsible?: boolean;
    summaryLabel?: string;
    submitLabel?: string;
    resetLabel?: string;
    resetHref?: string;
    onreset?: () => void;
    children: Snippet;
    className?: string;
  } = $props();

  // Filters set in the URL (paging and sort order are not filters).
  const NOT_FILTERS = new Set(['page', 'sort', 'view', LANG_PARAM]);
  let urlCount = $derived(
    [...page.url.searchParams.entries()].filter(([key, value]) => value && !NOT_FILTERS.has(key)).length
  );
  let count = $derived(activeCount ?? urlCount);
  // Chip groups that hold a non-default choice (sort included), for the mobile toggle badge.
  let groupCount = $derived(
    [...page.url.searchParams.entries()].filter(([key, value]) => value && key !== 'page' && key !== 'q' && key !== LANG_PARAM).length
  );

  // Below md the search field stays visible and the chip groups sit behind a toggle;
  // from md up everything is shown, each group on one row with its label on the left.
  let expanded = $state(false);
  const uid = $props.id();
  const panelId = `filters-${uid}`;

  // Filter groups are radio pills: picking one applies it at once. Text search applies on Enter.
  function onchange(event: Event) {
    const target = event.target as HTMLInputElement | null;
    if (target?.type === 'radio') target.form?.requestSubmit();
  }
</script>

<form
  method="GET"
  {action}
  id={panelId}
  class="filter-console ticket ticket-edge {collapsible && !expanded ? 'filters-collapsed' : ''} {className}"
  {onchange}
>
  {#if title}
    <div class="flex w-full items-center justify-between gap-2 border-b border-hull-600/40 pb-2">
      <span class="text-xs font-medium text-foam-500">{title}</span>
    </div>
  {/if}

  {@render children()}

  <!-- Keeps Enter-to-submit working whatever fields the page adds. -->
  <button class="sr-only" type="submit" tabindex="-1">{submitLabel || t(locale, 'common.apply')}</button>

  {#if collapsible || (count && (resetHref || onreset))}
    <div class="filter-footer">
      {#if collapsible}
        <button
          type="button"
          class="filter-toggle md:hidden"
          aria-expanded={expanded}
          aria-controls={panelId}
          onclick={() => (expanded = !expanded)}
        >
          <Icon name="filter" size={13} />
          {summaryLabel || t(locale, 'common.filter')}
          {#if groupCount}<span class="chip chip-gold tabular-nums text-2xs">{groupCount}</span>{/if}
          <Icon name="chevron-down" size={13} className="transition-transform {expanded ? 'rotate-180' : ''}" />
        </button>
      {/if}
      {#if count && resetLabel}
        {#if resetHref}
          <a class="btn btn-ghost ml-auto h-8 text-xs" href={resetHref}><Icon name="x" size={12} />{resetLabel}</a>
        {:else if onreset}
          <button class="btn btn-ghost ml-auto h-8 text-xs" type="button" onclick={onreset}><Icon name="x" size={12} />{resetLabel}</button>
        {/if}
      {/if}
    </div>
  {/if}
</form>
