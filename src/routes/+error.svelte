<script lang="ts">
  import { page } from '$app/state';
  import { R2_PUBLIC_BASE } from '#lib/assets';
  import { t, type Locale } from '#lib/i18n';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let locale = $derived((page.data.locale ?? 'en') as Locale);
  let missing = $derived(page.status === 404);
  let title = $derived(t(locale, missing ? 'error.notFound' : 'error.failed'));
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<div class="mx-auto flex max-w-2xl flex-col items-center px-4 py-16 text-center">
  <div class="relative isolate w-full overflow-hidden rounded-md border border-hull-600/60 bg-hull-850/60 px-5 py-10">
    <ContourLines />
    <div class="relative flex flex-col items-center">
      <!-- Zero's stickers from the game: puzzled for a missing page, sweating for a failure. -->
      <img src={`${R2_PUBLIC_BASE}/activity/emote_${missing ? 5 : 7}.webp`} alt="" width="112" height="112" decoding="async" class="h-28 w-28 object-contain" />
      <p class="crosshair title-crimson error-code -mt-3">{page.status}</p>
      <h1 class="mt-3 font-display text-2xl text-foam-100"><RubyText text={title} /></h1>
      <p class="mt-2 max-w-lg text-sm leading-5 text-foam-400">
        <RubyText text={t(locale, missing ? 'error.notFoundDesc' : 'error.failedDesc')} />
      </p>
      <div class="mt-5 flex flex-wrap items-center justify-center gap-2">
        {#if !missing}
          <a href={page.url.pathname + page.url.search} data-sveltekit-reload class="btn btn-primary">{t(locale, 'common.retry')}</a>
        {/if}
        <a href="/" class="btn {missing ? 'btn-primary' : 'btn-ghost'}"><Icon name="home" size={15} /> {t(locale, 'error.back')}</a>
        <a href="/search" class="btn btn-ghost"><Icon name="search" size={15} /> {t(locale, 'nav.search')}</a>
      </div>
    </div>
  </div>
</div>
