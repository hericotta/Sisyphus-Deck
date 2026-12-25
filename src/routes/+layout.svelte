<script lang="ts">
  import '../app.css';
  import '../screens.css';
  import { onMount, untrack } from 'svelte';
  import type { Snippet } from 'svelte';
  import type { LayoutData } from './$types';
  import { page } from '$app/state';
  import { afterNavigate, beforeNavigate, onNavigate } from '$app/navigation';
  import Sidebar from '#lib/components/Sidebar.svelte';
  import Topbar from '#lib/components/Topbar.svelte';
  import BgmPlayer from '#lib/components/BgmPlayer.svelte';
  import BuiltWith from '#lib/components/BuiltWith.svelte';
  import ContactLinks from '#lib/components/ContactLinks.svelte';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import ContourShape from '#lib/components/ContourShape.svelte';
  import GhostWord from '#lib/components/GhostWord.svelte';
  import { setRuby } from '#lib/components/RubyText.svelte';
  import { t } from '#lib/i18n';
  import { htmlLangForLocale } from '#lib/languages';
  import { claimLocale, showLang, withLang } from '#lib/link-language';
  import { rememberVisit } from '#lib/recent';
  import { currentTheme, type Theme } from '#lib/theme';

  let { data, children }: { data: LayoutData; children: Snippet } = $props();
  setRuby(() => data.locale === 'ja');
  let collapsed = $state(false);
  let mobileOpen = $state(false);

  onMount(() => {
    // Until the visitor chooses, the rail is slim on a small device opened over two screens.
    const twoScreens = matchMedia('(horizontal-viewport-segments: 2) and (max-width: 1199.98px)').matches;
    collapsed = (localStorage.getItem('st-sidebar-collapsed') ?? (twoScreens ? '1' : '0')) === '1';
    document.documentElement.dataset.ready = ''; // the app runs (hooks.client.ts)
  });

  $effect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') mobileOpen = false;
    };
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onDesktop = () => {
      if (desktop.matches) mobileOpen = false;
    };
    desktop.addEventListener('change', onDesktop);
    window.addEventListener('keydown', onKeydown);
    return () => {
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener('change', onDesktop);
      window.removeEventListener('keydown', onKeydown);
    };
  });

  // View Transitions API: cross-fade the page body between routes; the rail and
  // topbar keep their own view-transition-name, so they stay put. Filter/sort
  // changes on the same route update in place without a transition.
  onNavigate((navigation) => {
    if (!document.startViewTransition) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (navigation.from?.url.pathname === navigation.to?.url.pathname) return;
    return new Promise((resolve) => {
      const transition = document.startViewTransition(async () => {
        resolve();
        // A quick second click cuts this navigation off; the next one has its own transition.
        await navigation.complete.catch(() => {});
      });
      // The next navigation can cut the animation short; the page change itself still happens.
      transition.ready.catch(() => {});
    });
  });

  // The page of one record (its route has a parameter); not one that was not found.
  afterNavigate(({ to }) => {
    if (to?.route.id?.includes('[') && page.status === 200) rememberVisit(to.url.pathname);
  });

  // The address bar names the language, so that a copied link opens in it.
  afterNavigate(() => showLang(data.locale));
  let shownLocale = untrack(() => data.locale);
  $effect(() => {
    if (data.locale === shownLocale) return;
    shownLocale = data.locale;
    document.documentElement.lang = htmlLangForLocale(shownLocale);
    showLang(shownLocale);
    claim();
  });

  // Coming back to this tab, or moving on in it, goes on in its language.
  const claim = () => claimLocale(data.locale);
  beforeNavigate(({ willUnload }) => willUnload || claim());

  // Paper gets the light colours; the visitor's theme comes back afterwards.
  let screenTheme: Theme | undefined;
  function setPrintTheme(printing: boolean) {
    if (printing) screenTheme ??= currentTheme();
    const theme = printing ? 'light' : screenTheme;
    if (!theme) return;
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    if (!printing) screenTheme = undefined;
  }

  function toggleSidebar() {
    collapsed = !collapsed;
    localStorage.setItem('st-sidebar-collapsed', collapsed ? '1' : '0');
  }

  const ogLocale: Record<string, string> = { vi: 'vi_VN', en: 'en_US', ja: 'ja_JP', ru: 'ru_RU', zh: 'zh_CN' };
  // One picture per language, made by scripts/assets/og-image.ts.
  let shareImage = $derived(`${page.url.origin}/og/${data.locale}.jpg`);
  let shareDesc = $derived(`${t(data.locale, 'site.subtitle')} — ${t(data.locale, 'home.desc')}`);
</script>

<svelte:head>
  <title>{t(data.locale, 'site.title')} · {t(data.locale, 'site.subtitle')}</title>
  <!-- Link previews (Discord, Facebook, X…). og:title is copied from <title> in hooks.server.ts. -->
  <meta name="description" content={shareDesc} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content={t(data.locale, 'site.title')} />
  <meta property="og:url" content={withLang(page.url.origin + page.url.pathname, data.locale)} />
  <meta property="og:description" content={shareDesc} />
  <meta property="og:locale" content={ogLocale[data.locale] ?? 'en_US'} />
  <meta property="og:image" content={shareImage} />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content={`${t(data.locale, 'site.title')} · ${t(data.locale, 'site.subtitle')}`} />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:description" content={shareDesc} />
  <meta name="twitter:image" content={shareImage} />
</svelte:head>

<svelte:window onbeforeprint={() => setPrintTheme(true)} onafterprint={() => setPrintTheme(false)} onfocus={claim} onpageshow={claim} />
<svelte:document onvisibilitychange={() => document.visibilityState === 'visible' && claim()} />

<a
  href="#main-content"
  class="sr-only z-[var(--z-skip)] rounded-md bg-brass-500 px-3 py-2 text-sm font-medium text-hull-950 focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
>
  {t(data.locale, 'nav.skipToContent')}
</a>

<ContourShape />
<div
  class="min-h-dvh lg:grid lg:grid-cols-[var(--rail)_minmax(0,1fr)]"
  style:--rail={collapsed ? 'var(--rail-collapsed)' : 'var(--rail-width)'}
>
  <Sidebar
    locale={data.locale}
    {collapsed}
    {mobileOpen}
    dataUpdatedAt={data.dataUpdatedAt}
    ontoggle={toggleSidebar}
    onclose={() => (mobileOpen = false)}
  />

  <div class="flex min-w-0 flex-col max-lg:min-h-dvh">
    <Topbar locale={data.locale} languages={data.languages} player={data.player} {mobileOpen} onmenu={() => (mobileOpen = true)} />
    <BgmPlayer locale={data.locale} />
    <!-- The code of the pages linked here is loaded before the click, so a click waits for the data alone.
         A link that can be without an address turns this off: SvelteKit fails on it. -->
    <main
      id="main-content"
      data-sveltekit-preload-code="viewport"
      tabindex="-1"
      class="vt-page mx-auto w-full min-w-0 max-w-[var(--content-max)] flex-1 px-[var(--page-x)] py-5 outline-none"
    >
      {@render children()}
    </main>
    <footer class="site-footer mt-8 px-[var(--page-x)] pt-4 text-2xs">
      <div class="site-footer-art" aria-hidden="true">
        <ContourLines />
        <GhostWord word="ZEROERA" className="site-footer-word" />
      </div>
      <nav class="mx-auto mb-3 flex max-w-[var(--content-max)] flex-wrap items-center gap-x-2 gap-y-1 text-xs" aria-labelledby="contact-title">
        <h2 id="contact-title" class="mr-1 font-bold text-white">{t(data.locale, 'footer.contact')}</h2>
        <ContactLinks locale={data.locale} linkClass="size-8 border-white/15 hover:text-white max-sm:size-10" />
      </nav>
      <div
        class="mx-auto flex max-w-[var(--content-max)] flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between"
      >
        <p>{t(data.locale, 'footer.note')}</p>
        <div class="flex shrink-0 flex-wrap items-center gap-2">
          <span class="inline-flex items-center gap-1.5">
            <span class="h-1 w-1 rounded-full bg-tide-400"></span>
            {t(data.locale, 'site.title')}
          </span>
          <span class="text-hull-500" aria-hidden="true">/</span>
          <BuiltWith locale={data.locale} />
        </div>
      </div>
    </footer>
  </div>
</div>

<!-- Its code is loaded only for a visitor it is new to. -->
{#if data.news}
  {#await import('#lib/components/NewsPopup.svelte') then { default: NewsPopup }}
    <NewsPopup entry={data.news} locale={data.locale} />
  {/await}
{/if}
