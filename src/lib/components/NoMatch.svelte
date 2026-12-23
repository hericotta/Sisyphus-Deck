<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  /** A filter that finds nothing: the way back, and the same words in the search of the whole site. */
  import { t, tf, type Locale } from '#lib/i18n';
  import EmptyState from './EmptyState.svelte';
  import Icon from './Icon.svelte';

  let {
    locale,
    icon = 'search',
    query = '',
    resetHref = '',
    onreset
  }: { locale: Locale; icon?: string; query?: string; resetHref?: string; onreset?: () => void } = $props();

  let words = $derived(query.trim());
</script>

<div role="status">
  <EmptyState {icon} title={t(locale, 'common.noMatch')}>
    {#snippet action()}
      <div class="flex flex-wrap justify-center gap-2">
        {#if resetHref}<a class="btn h-9 text-xs" href={resetHref}><Icon name="x" size={12} />{t(locale, 'common.clearFilters')}</a>
        {:else if onreset}<button type="button" class="btn h-9 text-xs" onclick={onreset}><Icon name="x" size={12} />{t(locale, 'common.clearFilters')}</button>{/if}
        {#if words}<a class="btn h-auto min-h-9 min-w-0 py-1.5 text-xs" href={`/search?q=${encodeURIComponent(words)}`}><Icon name="search" size={12} /><span class="min-w-0 break-words"><RubyText text={tf(locale, 'common.searchAll', { q: words })} /></span></a>{/if}
      </div>
    {/snippet}
  </EmptyState>
</div>
