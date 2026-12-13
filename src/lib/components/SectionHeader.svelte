<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  let {
    title,
    description = '',
    href = '',
    linkLabel = '',
    count = null,
    icon = '',
    microLabel = '',
    actions,
    children
  }: {
    title: string;
    description?: string;
    href?: string;
    linkLabel?: string;
    count?: number | string | null;
    icon?: string;
    microLabel?: string;
    actions?: Snippet;
    children?: Snippet;
  } = $props();
</script>

<div class="mb-3 flex flex-wrap items-end justify-between gap-2 border-b border-hull-600/40 pb-2">
  <div class="min-w-0">
    {#if microLabel}
      <p class="mb-0.5 flex items-center gap-1.5 font-mono text-2xs uppercase tracking-[var(--tracking-label)] text-foam-500">
        {#if icon}<Icon name={icon} size={11} />{/if}
        {microLabel}
      </p>
    {/if}
    <div class="flex flex-wrap items-baseline gap-2">
      <h2 class="section-title">
        {#if !microLabel && icon}<Icon name={icon} size={13} />{/if}
        {title}
      </h2>
      {#if count !== null && count !== undefined}
        <span class="font-mono text-2xs tabular-nums text-foam-500">{count}</span>
      {/if}
      {#if href && linkLabel}
        <a {href} class="inline-flex items-center gap-1 text-xs text-brass-400 transition-colors hover:text-brass-300">
          {linkLabel}
          <Icon name="arrow-right" size={12} />
        </a>
      {/if}
    </div>
    {#if description}<p class="mt-1 max-w-3xl text-xs leading-5 text-foam-500">{description}</p>{/if}
  </div>
  {#if actions}
    <div class="flex shrink-0 flex-wrap items-center gap-2">{@render actions()}</div>
  {/if}
</div>

{#if children}{@render children()}{/if}
