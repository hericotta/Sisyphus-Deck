<script lang="ts">
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import Icon from '#lib/components/Icon.svelte';

  let locale = $derived((page.data.locale ?? 'en') as Locale);
</script>

<svelte:head><title>{page.status === 404 ? t(locale, 'error.notFound') : `Error ${page.status}`} · {t(locale, 'site.subtitle')}</title></svelte:head>

<div class="mx-auto flex max-w-2xl flex-col items-center px-4 py-16 text-center">
  <div class="relative w-full overflow-hidden rounded-md border border-hull-600/60 bg-hull-850/60 px-5 py-10">
    <div class="sonar-rings pointer-events-none absolute inset-0" aria-hidden="true"></div>
    <div class="relative flex flex-col items-center">
      <span class="grid h-14 w-14 place-items-center rounded-xl border border-crimson-500/30 bg-crimson-500/5 text-crimson-300">
        <Icon name="alert" size={24} />
      </span>
      <p class="kicker mt-4">{page.status}</p>
      <h1 class="mt-1 font-display text-2xl text-foam-100">
        {page.status === 404 ? t(locale, 'error.notFound') : page.error?.message ?? `Error ${page.status}`}
      </h1>
      <p class="mt-2 max-w-lg text-sm leading-5 text-foam-400">
        {page.status === 404 ? t(locale, 'error.notFoundDesc') : t(locale, 'common.noData')}
      </p>
      <div class="mt-5 flex flex-wrap items-center justify-center gap-2">
        <a href="/" class="btn btn-primary"><Icon name="home" size={15} /> {t(locale, 'error.back')}</a>
        <a href="/search" class="btn btn-ghost"><Icon name="search" size={15} /> {t(locale, 'nav.search')}</a>
      </div>
    </div>
  </div>
</div>
