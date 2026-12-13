<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { DomainId } from '#lib/domain';
  import { domainById } from '#lib/domain';
  import Icon from './Icon.svelte';

  let {
    eyebrow = '',
    title,
    description = '',
    count = null,
    countLabel = '',
    domain,
    microLabel = '',
    tabs,
    tabsLabel = '',
    actions,
    children
  }: {
    eyebrow?: string;
    title: string;
    description?: string;
    count?: number | string | null;
    countLabel?: string;
    domain?: DomainId;
    microLabel?: string;
    tabs?: Snippet;
    tabsLabel?: string;
    actions?: Snippet;
    children?: Snippet;
  } = $props();

  let micro = $derived(microLabel || eyebrow);
</script>

<header class="zr-enter mb-5 border-b border-hull-600/50 pb-3">
  <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
    <div class="min-w-0">
      {#if domain || micro}
        <p class="mb-1 flex items-center gap-2 font-mono text-2xs uppercase tracking-[var(--tracking-label)] text-brass-400">
          {#if domain}<Icon name={domainById(domain).icon} size={13} />{/if}
          <span class="truncate">{micro}</span>
        </p>
      {/if}
      <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 class="break-words font-display text-[clamp(1.5rem,2.8vw,2rem)] leading-[1.1] tracking-tight text-balance text-foam-100">
          {title}
        </h1>
        {#if count !== null && count !== undefined}
          <span class="chip chip-gold font-mono tabular-nums">{count} {countLabel}</span>
        {/if}
      </div>
      {#if description}<p class="mt-1 max-w-3xl text-sm leading-5 text-foam-400">{description}</p>{/if}
    </div>
    {#if children || actions}
      <div class="flex shrink-0 flex-wrap items-center gap-2">
        {#if actions}{@render actions()}{/if}
        {#if children}{@render children()}{/if}
      </div>
    {/if}
  </div>

  {#if tabs}
    <nav
      class="mt-3 flex gap-1 overflow-x-auto border-t border-hull-600/40 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-label={tabsLabel || title}
    >
      {@render tabs()}
    </nav>
  {/if}
</header>
