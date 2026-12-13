<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  let {
    title = 'Something went wrong',
    message = '',
    retryHref = '',
    retryLabel = '',
    action
  }: {
    title?: string;
    message?: string;
    retryHref?: string;
    retryLabel?: string;
    action?: Snippet;
  } = $props();
</script>

<div class="relative overflow-hidden rounded-md border border-crimson-500/35 bg-crimson-500/5 p-4 text-center" role="alert">
  <span
    class="mx-auto grid h-9 w-9 place-items-center rounded-full border border-crimson-500/40 bg-crimson-500/10 text-crimson-300"
  >
    <Icon name="alert" size={16} />
  </span>
  <p class="mt-2 text-sm font-medium text-foam-100">{title}</p>
  {#if message}<p class="mx-auto mt-1 max-w-lg text-xs leading-5 text-foam-400">{message}</p>{/if}
  {#if (retryHref && retryLabel) || action}
    <div class="mt-3 flex flex-wrap items-center justify-center gap-2">
      {#if retryHref && retryLabel}
        <a href={retryHref} class="btn btn-ghost text-xs"><Icon name="refresh" size={12} /> {retryLabel}</a>
      {/if}
      {#if action}{@render action()}{/if}
    </div>
  {/if}
</div>
