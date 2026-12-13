<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  let {
    icon = 'database',
    title = '',
    message = '',
    tone = 'neutral',
    action
  }: {
    icon?: string;
    title?: string;
    message?: string;
    tone?: 'neutral' | 'warning';
    action?: Snippet;
  } = $props();
</script>

<div class="empty-state relative overflow-hidden {tone === 'warning' ? 'border-brass-500/40' : ''}">
  <div class="sonar-rings pointer-events-none absolute inset-0" aria-hidden="true"></div>
  <div class="relative flex flex-col items-center gap-2">
    <span
      class="grid h-10 w-10 place-items-center rounded-full border {tone === 'warning'
        ? 'border-brass-500/40 bg-brass-500/10 text-brass-300'
        : 'border-tide-500/30 bg-tide-500/5 text-tide-400'}"
    >
      <Icon name={icon} size={18} />
    </span>
    {#if title}<p class="text-sm font-medium text-foam-200">{title}</p>{/if}
    {#if message}<p class="max-w-lg text-xs leading-5 text-foam-500">{message}</p>{/if}
    {#if action}<div class="mt-1">{@render action()}</div>{/if}
  </div>
</div>
