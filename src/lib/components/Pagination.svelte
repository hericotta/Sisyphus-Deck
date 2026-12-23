<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { pageHref } from '#lib/pagination';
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

  const href = (target: number) => pageHref(new URL(baseUrl, 'https://local.invalid'), target);

  let windowStart = $derived(Math.max(1, Math.min(page - 2, totalPages - 4)));
  let pages = $derived(Array.from({ length: Math.min(5, totalPages) }, (_, index) => windowStart + index));
</script>

{#if totalPages > 1}
  <nav
    class="mt-4 flex flex-col items-center gap-2 border-t border-hull-600/50 pt-3 sm:grid sm:grid-cols-[1fr_auto_1fr]"
    aria-label={`${t(locale, 'common.page')} ${page} / ${totalPages}`}
  >
    <p class="text-xs font-medium text-foam-500">
      <span class="text-foam-200">{t(locale, 'common.page')} {page}</span>
      <span class="mx-1 text-hull-500" aria-hidden="true">/</span>
      <span>{t(locale, 'common.of')} {totalPages}</span>
    </p>
    <div class="flex flex-wrap items-center justify-center gap-1">
      <a
        href={page <= 1 ? undefined : href(page - 1)}
        role={page <= 1 ? 'link' : undefined}
        class="page-step {page <= 1 ? 'pointer-events-none opacity-40' : ''}"
        aria-label={t(locale, 'common.prev')}
        title={t(locale, 'common.prev')}
        aria-disabled={page <= 1}
        data-sveltekit-preload-code={page <= 1 ? 'false' : undefined}
        rel="prev"
      ><Icon name="chevron-left" size={20} strokeWidth={2.75} /></a>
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
        href={page >= totalPages ? undefined : href(page + 1)}
        role={page >= totalPages ? 'link' : undefined}
        class="page-step {page >= totalPages ? 'pointer-events-none opacity-40' : ''}"
        aria-label={t(locale, 'common.next')}
        title={t(locale, 'common.next')}
        aria-disabled={page >= totalPages}
        data-sveltekit-preload-code={page >= totalPages ? 'false' : undefined}
        rel="next"
      ><Icon name="chevron-right" size={20} strokeWidth={2.75} /></a>
    </div>
  </nav>
{/if}
