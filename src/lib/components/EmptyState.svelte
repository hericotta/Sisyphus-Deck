<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import type { Snippet } from 'svelte';
  import ContourLines from './ContourLines.svelte';
  import Icon from './Icon.svelte';

  let {
    icon = 'notebook',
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
  <ContourLines />
  <div class="relative flex flex-col items-center gap-2">
    <span
      class="crosshair grid h-10 w-10 place-items-center rounded-full border {tone === 'warning'
        ? 'border-brass-500/40 bg-brass-500/10 text-brass-300'
        : 'border-hull-500 bg-hull-900 text-foam-300'}"
    >
      <Icon name={icon} size={18} />
    </span>
    {#if title}<p class="text-sm font-medium text-foam-200"><RubyText text={title} /></p>{/if}
    {#if message}<p class="max-w-lg text-xs leading-5 text-foam-500"><RubyText text={message} /></p>{/if}
    {#if action}<div class="mt-1">{@render action()}</div>{/if}
  </div>
</div>
