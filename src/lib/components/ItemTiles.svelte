<script lang="ts">
  /** Items with their amounts: ingredients, products, rewards. A pool that shares one chance folds into one line. */
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatAmount, formatChance } from '#lib/format';
  import { splitPools } from '#lib/rewards';
  import LinkTile from './LinkTile.svelte';

  let { items, locale }: { items: any[]; locale: Locale } = $props();
  let { single, pools } = $derived(splitPools(items));
</script>

{#snippet tiles(entries: any[], pooled: boolean)}
  <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
    {#each entries as item, index (index)}
      <LinkTile
        href={item.path}
        title={display(item.name, locale).text ?? t(locale, 'common.unknown')}
        subtitle={item.chance && !pooled ? `${t(locale, 'drops.chance')} ${formatChance(item.chance, locale)}` : ''}
        src={item.iconSrc}
        rarity={item.rareLevel}
        icon="package"
        amount={pooled ? null : formatAmount(item, locale)}
      />
    {/each}
  </div>
{/snippet}

{#if single.length}{@render tiles(single, false)}{/if}
{#each pools as pool, index (index)}
  <details class="fold panel-flat mt-2">
    <summary class="cursor-pointer px-3 py-2.5 text-sm text-foam-200">
      <span class="min-w-0 flex-1">{tf(locale, 'drops.anyOf', { n: pool.length })}</span>
      <span class="shrink-0 font-semibold tabular-nums text-brass-300">{formatAmount(pool[0], locale)}</span>
      <span class="shrink-0 text-xs tabular-nums text-foam-400" title={t(locale, 'drops.chance')}>{formatChance(pool[0].chance, locale)}</span>
    </summary>
    <div class="p-3 pt-0">{@render tiles(pool, true)}</div>
  </details>
{/each}
