<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import Icon from './Icon.svelte';
  import Portrait from './Portrait.svelte';

  // Row for another entry: picture, name and one line of detail. Used wherever a
  // page lists related monsters, drops, stages, people or items. Without `href`
  // it is a plain row (rewards such as EXP have no page).
  let {
    href = null,
    title,
    subtitle = '',
    summary = '',
    src = null,
    icon = 'circle',
    size = 44,
    rarity = null,
    amount = null
  }: {
    href?: string | null;
    title: string;
    subtitle?: string;
    /** Longer text under the subtitle, cut after two lines. */
    summary?: string;
    src?: string | null;
    /** Icon shown when the entry has no picture. */
    icon?: string;
    size?: number;
    rarity?: number | null;
    /** How many of it, for ingredients and rewards. */
    amount?: string | null;
  } = $props();
</script>

<svelte:element this={href ? 'a' : 'div'} {href} class="panel-flat link-tile">
  <Portrait {src} {icon} {size} {rarity} />
  <span class="min-w-0 flex-1">
    <span class="link-tile-title"><RubyText text={title} /></span>
    {#if subtitle}<span class="block truncate text-2xs leading-4 text-foam-500"><RubyText text={subtitle} /></span>{/if}
    {#if summary}<span class="mt-1 line-clamp-2 text-xs leading-4 text-foam-400"><RubyText text={summary} /></span>{/if}
  </span>
  {#if amount}<span class="shrink-0 text-sm font-semibold tabular-nums text-brass-300">{amount}</span>
  {:else if href}<Icon name="arrow-right" size={13} className="shrink-0 text-foam-500" />{/if}
</svelte:element>
