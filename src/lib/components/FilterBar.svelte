<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t, type Locale } from '#lib/i18n';
  import Icon from './Icon.svelte';

  let {
    action = '',
    title = '',
    activeCount = 0,
    locale = 'vi',
    collapsible = false,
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

  // A closed <details> hides its content even when styled `display: contents`, so the
  // old markup left the filter fields invisible on desktop. Toggle with state instead:
  // fields are always shown from md up, and behind a disclosure button below md.
  let expanded = $state(false);
  const uid = $props.id();
  const panelId = `filters-${uid}`;
</script>

<form method="GET" {action} class="filter-console {className}">
  {#if title || activeCount}
    <div class="flex w-full items-center justify-between gap-2 border-b border-hull-600/40 pb-2">
      <span class="font-mono text-2xs uppercase tracking-[var(--tracking-label)] text-foam-500">{title}</span>
      {#if activeCount}
        <span class="chip chip-gold font-mono text-[9px]">{activeCount} {t(locale, 'common.filtersActive')}</span>
      {/if}
    </div>
  {/if}

  {#if collapsible}
    <button
      type="button"
      class="flex w-full items-center gap-1.5 py-1 font-mono text-2xs uppercase tracking-[var(--tracking-label)] text-foam-400 md:hidden"
      aria-expanded={expanded}
      aria-controls={panelId}
      onclick={() => (expanded = !expanded)}
    >
      <Icon name="filter" size={12} />
      {summaryLabel || t(locale, 'common.filter')}
      {#if activeCount}<span class="chip chip-gold font-mono text-[9px]">{activeCount}</span>{/if}
      <Icon name="chevron-down" size={12} className="ml-auto transition-transform {expanded ? 'rotate-180' : ''}" />
    </button>
    <div id={panelId} class="w-full space-y-2 md:contents md:space-y-0 {expanded ? 'block' : 'hidden'}">
      {@render children()}
    </div>
  {:else}
    {@render children()}
  {/if}

  {#if submitLabel || resetLabel}
    <div class="ml-auto items-center gap-1.5 {collapsible && !expanded ? 'hidden md:flex' : 'flex'}">
      {#if submitLabel}
        <button class="btn btn-primary h-9" type="submit">{submitLabel}</button>
      {/if}
      {#if resetHref && resetLabel}
        <a class="btn btn-ghost h-9" href={resetHref}>{resetLabel}</a>
      {:else if onreset && resetLabel}
        <button class="btn btn-ghost h-9" type="button" onclick={onreset}>{resetLabel}</button>
      {/if}
    </div>
  {/if}
</form>
