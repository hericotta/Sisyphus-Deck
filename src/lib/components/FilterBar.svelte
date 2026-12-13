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
    <details class="w-full md:contents">
      <summary
        class="flex cursor-pointer items-center gap-1.5 font-mono text-2xs uppercase tracking-[var(--tracking-label)] text-foam-400 md:hidden"
      >
        <Icon name="filter" size={12} />
        {summaryLabel || t(locale, 'common.filter')}
      </summary>
      <div class="mt-2 space-y-2 md:contents md:space-y-0">
        {@render children()}
      </div>
    </details>
  {:else}
    {@render children()}
  {/if}

  {#if submitLabel || resetLabel}
    <div class="ml-auto flex items-center gap-1.5">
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
