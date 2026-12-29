<script lang="ts">
  /**
   * Buttons at the two ends of a row that scrolls sideways (scroll-row.ts), for those who use a
   * mouse: it cannot push the row. They stand after the row, in the same positioned box. Fingers
   * push the row itself and keys follow its links, so neither needs them.
   */
  import Icon from './Icon.svelte';

  let { row }: { row: HTMLElement | undefined } = $props();
</script>

{#each [{ side: 'start', way: -1, icon: 'arrow-left' }, { side: 'end', way: 1, icon: 'arrow-right' }] as const as step (step.side)}
  <button
    type="button"
    class="row-step disc"
    data-side={step.side}
    tabindex="-1"
    aria-hidden="true"
    onmousedown={(event) => event.preventDefault()}
    onclick={() => row?.scrollBy({ left: step.way * row.clientWidth * 0.7 })}
  ><Icon name={step.icon} size={12} /></button>
{/each}
