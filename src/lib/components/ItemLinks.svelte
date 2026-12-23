<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  /** One group of an item's sources or uses, long ones cut to their first rows. */
  import type { Locale } from '#lib/i18n';
  import { itemEntryTile, itemGroupLabel, type ItemSide } from '#lib/item-text';
  import LinkTile from './LinkTile.svelte';
  import ShowMore from './ShowMore.svelte';

  let { side, group, locale }: { side: ItemSide; group: { kind: string; entries: any[] }; locale: Locale } = $props();
  let expanded = $state(false);
  // Three rows of three; a fourth row is shown at once rather than behind a button.
  let limit = $derived(group.entries.length <= 12 ? 12 : 9);
  let entries = $derived(expanded ? group.entries : group.entries.slice(0, limit));
</script>

<div>
  <h3 class="mb-1.5 text-sm font-medium text-foam-200">
    <RubyText text={itemGroupLabel(locale, side, group.kind)} />
    {#if group.entries.length > 1}<span class="tabular-nums text-foam-500">{group.entries.length}</span>{/if}
  </h3>
  <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
    {#each entries as entry, index (index)}
      <LinkTile {...itemEntryTile(locale, side, group.kind, entry)} />
    {/each}
  </div>
  <ShowMore bind:expanded total={group.entries.length} {limit} {locale} />
</div>
