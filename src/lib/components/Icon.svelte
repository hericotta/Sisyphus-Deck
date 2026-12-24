<!-- One icon of the set in #lib/icons, in the colour of the text around it. -->
<script lang="ts">
  import { drawing } from '#lib/icons';

  let { name = 'circle', size = 18, className = '' }: { name?: string; size?: number; className?: string } = $props();
  let icon = $derived(drawing(name));
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  width="{size / 16}rem"
  height="{size / 16}rem"
  viewBox="0 0 24 24"
  fill="none"
  stroke-linecap={icon.round ? 'round' : undefined}
  stroke-linejoin={icon.round ? 'round' : undefined}
  class={className}
  aria-hidden="true"
>
  {#if icon.fill}<path d={icon.fill} fill="currentColor" fill-rule="evenodd" />{/if}
  {#each icon.lines ?? [] as [d, width] (d)}<path {d} stroke="currentColor" stroke-width={width} />{/each}
</svg>
