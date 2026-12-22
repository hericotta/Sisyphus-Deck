<script lang="ts">
  /** Items with their amounts: ingredients, products, rewards. */
  import { t, type Locale } from '#lib/i18n';
  import { display, formatNumber } from '#lib/format';
  import LinkTile from './LinkTile.svelte';

  let { items, locale }: { items: any[]; locale: Locale } = $props();
</script>

<div class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
  {#each items as item, index (index)}
    <LinkTile
      href={item.path}
      title={display(item.name, locale).text ?? t(locale, 'common.unknown')}
      src={item.iconSrc}
      rarity={item.rareLevel}
      icon="package"
      amount={`×${formatNumber(item.num, locale)}`}
    />
  {/each}
</div>
