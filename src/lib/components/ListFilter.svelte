<script lang="ts">
  /** Client-side text filter for in-page lists; shows "shown / total". */
  import Icon from './Icon.svelte';

  let {
    value = $bindable(''),
    placeholder,
    shown,
    total
  }: { value?: string; placeholder: string; shown: number; total: number } = $props();
</script>

<div class="flex flex-wrap items-center gap-2">
  <label class="relative w-full sm:max-w-xs">
    <span class="sr-only">{placeholder}</span>
    <span class="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-foam-500"><Icon name="search" size={14} /></span>
    <input class="input h-9 pl-8 pr-8 text-sm" type="search" bind:value {placeholder} autocomplete="off" />
  </label>
  {#if value}<span class="text-xs text-foam-500" aria-live="polite">{shown} / {total}</span>{/if}
</div>
