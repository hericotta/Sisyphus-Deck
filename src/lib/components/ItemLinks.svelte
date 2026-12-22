<script lang="ts">
  /** One group of an item's sources or uses, long ones cut to their first rows. */
  import type { Locale } from '#lib/i18n';
  import { itemEntryTile, itemGroupLabel, type ItemSide } from '#lib/item-text';
  import LinkTile from './LinkTile.svelte';
  import ShowMore from './ShowMore.svelte';

  const LIMIT = 9;

  let { side, group, locale }: { side: ItemSide; group: { kind: string; entries: any[] }; locale: Locale } = $props();
  let expanded = $state(false);
  let entries = $derived(expanded ? group.entries : group.entries.slice(0, LIMIT));
</script>

<div>
  <h3 class="mb-1.5 text-sm font-medium text-foam-200">
    {itemGroupLabel(locale, side, group.kind)}
    {#if group.entries.length > 1}<span class="tabular-nums text-foam-500">{group.entries.length}</span>{/if}
  </h3>
  <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
    {#each entries as entry, index (index)}
      <LinkTile {...itemEntryTile(locale, side, group.kind, entry)} />
    {/each}
  </div>
  <ShowMore bind:expanded total={group.entries.length} limit={LIMIT} {locale} />
</div>
