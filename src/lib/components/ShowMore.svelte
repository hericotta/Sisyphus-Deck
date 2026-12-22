<script lang="ts">
  /** Expand/collapse toggle for a list cut to its first rows. Renders nothing when nothing is hidden. */
  import { t, tf, type Locale } from '#lib/i18n';
  import Icon from './Icon.svelte';

  let {
    expanded = $bindable(false),
    total,
    limit,
    locale
  }: { expanded?: boolean; total: number; limit: number; locale: Locale } = $props();
</script>

{#if total > limit}
  <div class="mt-3 flex justify-center">
    <button type="button" class="btn btn-ghost h-8 text-xs" aria-expanded={expanded} onclick={() => (expanded = !expanded)}>
      {expanded ? t(locale, 'common.showLess') : tf(locale, 'common.showAll', { n: total })}
      <Icon name="chevron-down" size={14} className={expanded ? 'rotate-180' : ''} />
    </button>
  </div>
{/if}
