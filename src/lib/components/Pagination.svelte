<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import Icon from './Icon.svelte';

  let {
    page,
    totalPages,
    baseUrl,
    locale
  }: {
    page: number;
    totalPages: number;
    baseUrl: string;
    locale: Locale;
  } = $props();

  function href(target: number): string {
    const url = new URL(baseUrl, 'https://local.invalid');
    url.searchParams.set('page', String(target));
    return `${url.pathname}?${url.searchParams.toString()}`;
  }

  let windowStart = $derived(Math.max(1, Math.min(page - 2, totalPages - 4)));
  let pages = $derived(Array.from({ length: Math.min(5, totalPages) }, (_, index) => windowStart + index));
</script>

{#if totalPages > 1}
  <nav
    class="mt-4 flex flex-col gap-2 border-t border-hull-600/50 pt-3 sm:flex-row sm:items-center sm:justify-between"
    aria-label={`${t(locale, 'common.page')} ${page} / ${totalPages}`}
  >
    <p class="text-xs font-medium text-foam-500">
      <span class="text-foam-200">{t(locale, 'common.page')} {page}</span>
      <span class="mx-1 text-hull-500" aria-hidden="true">/</span>
      <span>{t(locale, 'common.of')} {totalPages}</span>
    </p>
    <div class="flex items-center gap-1">
      <a
        href={href(page - 1)}
        class="page-step {page <= 1 ? 'pointer-events-none opacity-40' : ''}"
        aria-label={t(locale, 'common.prev')}
        aria-disabled={page <= 1}
        tabindex={page <= 1 ? -1 : undefined}
        rel="prev"
      ><Icon name="chevron-left" size={14} /><span class="hidden sm:inline">{t(locale, 'common.prev')}</span></a>
      {#each pages as number}
        <a
          href={href(number)}
          class="font-num grid h-8 min-w-8 place-items-center rounded-full px-1.5 text-xs tabular-nums transition-colors duration-[var(--duration-fast)] {number === page
            ? 'bg-crimson-500 text-white'
            : 'text-foam-400 hover:bg-hull-700 hover:text-foam-100'}"
          aria-current={number === page ? 'page' : undefined}
        >{number}</a>
      {/each}
      <a
        href={href(page + 1)}
        class="page-step {page >= totalPages ? 'pointer-events-none opacity-40' : ''}"
        aria-label={t(locale, 'common.next')}
        aria-disabled={page >= totalPages}
        tabindex={page >= totalPages ? -1 : undefined}
        rel="next"
      ><span class="hidden sm:inline">{t(locale, 'common.next')}</span><Icon name="chevron-right" size={14} /></a>
    </div>
  </nav>
{/if}
