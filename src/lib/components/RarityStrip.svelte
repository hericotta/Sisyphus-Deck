<script lang="ts">
  import { page } from '$app/state';
  import { rarityLevelsLabel } from '#lib/format';

  /**
   * Rarity strip on the bottom edge of an entity card, in the rarity colour
   * (--color-rarity-1…6). Several levels (an equipment set) split the strip into
   * equal segments. The parent must be `position: relative` (and clip overflow).
   */
  let {
    levels,
    thin = false,
    className = ''
  }: { levels: number | string | null | undefined | Array<number | string | null | undefined>; thin?: boolean; className?: string } = $props();

  let unique = $derived(
    [...new Set((Array.isArray(levels) ? levels : [levels]).map((value) => Math.round(Number(value))))]
      .filter((value) => Number.isFinite(value) && value >= 1)
      .map((value) => Math.min(value, 6))
      .sort((a, b) => a - b)
  );
  let background = $derived.by(() => {
    if (unique.length <= 1) return undefined;
    const step = 100 / unique.length;
    const stops = unique.map(
      (level, i) => `var(--color-rarity-${level}) ${(i * step).toFixed(2)}% ${((i + 1) * step).toFixed(2)}%`
    );
    return `linear-gradient(90deg, ${stops.join(', ')})`;
  });
</script>

{#if unique.length}
  <span
    class="rarity-strip {thin ? 'rarity-strip-thin' : ''} {className}"
    style:--rarity={`var(--color-rarity-${unique[unique.length - 1]})`}
    style:background
    data-rarity={unique.join(',')}
  ><span class="sr-only">{rarityLevelsLabel(unique, page.data.locale)}</span></span>
{/if}
