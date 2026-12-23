<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { t, tf, type Locale } from '#lib/i18n';
  import Icon from './Icon.svelte';

  let {
    filters = [],
    clearHref = '',
    clearLabel = '',
    locale = 'en'
  }: {
    filters?: Array<{ label: string; value: string; href?: string }>;
    clearHref?: string;
    clearLabel?: string;
    locale?: Locale;
  } = $props();
</script>

{#if filters.length}
  <div class="mb-3 flex flex-wrap items-center gap-1.5">
    {#each filters as filter}
      {#if filter.href}
        <a
          href={filter.href}
          class="group inline-flex max-w-full items-center gap-1.5 rounded-full border border-tide-500/40 bg-tide-500/5 py-1 pl-2 pr-1 text-2xs text-foam-300 transition-colors duration-[var(--duration-fast)] hover:border-tide-400/70 hover:bg-tide-500/10 hover:text-foam-100"
          aria-label={tf(locale, 'common.removeFilter', { name: `${filter.label}: ${filter.value}` })}
          title={`${filter.label}: ${filter.value}`}
        >
          <span class="h-1 w-1 shrink-0 rounded-full bg-tide-400 shadow-[0_0_6px_var(--color-tide-400)]" aria-hidden="true"></span>
          <span class="shrink-0 text-foam-500"><RubyText text={filter.label} /></span>
          <span class="truncate"><RubyText text={filter.value} /></span>
          <span class="grid h-5 w-5 shrink-0 place-items-center rounded-full text-foam-500 group-hover:bg-hull-700 group-hover:text-foam-100">
            <Icon name="x" size={10} />
          </span>
        </a>
      {:else}
        <span class="chip chip-jade max-w-full">
          <span class="h-1 w-1 shrink-0 rounded-full bg-tide-400" aria-hidden="true"></span>
          <span class="text-foam-500"><RubyText text={filter.label} /></span>
          <span class="truncate"><RubyText text={filter.value} /></span>
        </span>
      {/if}
    {/each}
    {#if clearHref}
      <a
        href={clearHref}
        class="ml-1 text-xs font-medium text-foam-500 underline decoration-hull-600 underline-offset-4 transition-colors hover:text-foam-200"
      >{clearLabel || t(locale, 'common.reset')}</a>
    {/if}
  </div>
{/if}
