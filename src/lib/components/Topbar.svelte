<script lang="ts">
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import type { LanguageOption } from '#lib/languages';
  import { activeDomain, activeDomainLink, domainById } from '#lib/domain';
  import Icon from './Icon.svelte';
  import LanguageSelector from './LanguageSelector.svelte';
  import SearchPalette from './SearchPalette.svelte';

  let {
    locale,
    languages = [],
    mobileOpen = false,
    onmenu = () => {}
  }: {
    locale: Locale;
    languages?: LanguageOption[];
    mobileOpen?: boolean;
    onmenu?: () => void;
  } = $props();

  let paletteOpen = $state(false);

  let query = $derived(page.url.searchParams.get('q') ?? '');
  let domain = $derived(domainById(activeDomain(page.url.pathname)));
  let domainLink = $derived(activeDomainLink(page.url.pathname));
  let leafLabel = $derived(domainLink ? t(locale, domainLink.labelKey) : '');

  let searchInput = $state<HTMLInputElement>();

  function isEditable(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
  }

  /** Honour the "/" hint shown in the search box: focus it from anywhere outside a text field. */
  function onWindowKeydown(event: KeyboardEvent) {
    if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey || paletteOpen) return;
    if (isEditable(event.target)) return;
    event.preventDefault();
    searchInput?.focus();
    searchInput?.select();
  }
</script>

<svelte:window onkeydown={onWindowKeydown} />

<header
  class="sticky top-0 z-[var(--z-topbar)] border-b border-hull-600/60 bg-hull-950/80 shadow-(--shadow-nav) backdrop-blur-xl"
>
  <div class="flex h-[var(--topbar-height)] items-center gap-2 px-3 sm:h-[var(--topbar-height-lg)] sm:gap-3 sm:px-6 lg:px-8">
    <button
      class="rounded-md p-2 text-foam-300 hover:bg-hull-800 hover:text-foam-100 lg:hidden"
      onclick={onmenu}
      aria-label={t(locale, 'nav.menu')}
      aria-expanded={mobileOpen}
      aria-controls="app-sidebar"
    >
      <Icon name="menu" size={20} />
    </button>

    <nav
      class="hidden min-w-0 shrink-0 items-center gap-1.5 font-mono text-2xs uppercase tracking-[var(--tracking-label)] lg:flex"
      aria-label={t(locale, 'nav.breadcrumb')}
    >
      <a
        href={domain.href}
        class="truncate text-[var(--domain-accent)] transition-colors duration-[var(--duration-fast)] hover:text-foam-100"
      >{t(locale, domain.microKey)}</a>
      {#if domainLink}
        <span class="text-hull-500" aria-hidden="true">/</span>
        <span class="truncate text-foam-200">{leafLabel}</span>
      {/if}
    </nav>

    <form action="/search" method="GET" class="relative min-w-0 flex-1 lg:max-w-xl" role="search">
      <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-foam-500">
        <Icon name="search" size={16} />
      </span>
      <input
        id="global-search"
        bind:this={searchInput}
        class="input h-9 pl-9 pr-3 sm:pr-10"
        type="search"
        name="q"
        value={query}
        placeholder={t(locale, 'search.placeholder')}
        aria-label={t(locale, 'search.title')}
        autocomplete="off"
      />
      <kbd
        class="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-hull-600 bg-hull-800 px-1.5 py-0.5 text-2xs text-foam-400 sm:block"
      >/</kbd>
    </form>

    <button
      type="button"
      class="hidden shrink-0 items-center gap-1 rounded-md border border-hull-600 bg-hull-900 px-2 py-1.5 font-mono text-2xs text-foam-400 transition-colors duration-[var(--duration-fast)] hover:border-hull-500 hover:text-foam-100 lg:flex"
      aria-label={t(locale, 'search.palette.open')}
      title={t(locale, 'search.palette.open')}
      aria-haspopup="dialog"
      aria-expanded={paletteOpen}
      onclick={() => (paletteOpen = true)}
    >
      <Icon name="search" size={11} />
      <span aria-hidden="true">⌘K</span>
    </button>

    <div class="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
      <a
        href="/admin"
        class="hidden items-center gap-1.5 rounded-md border border-tide-500/30 bg-tide-500/5 px-2.5 py-1.5 text-xs text-tide-400 transition-colors duration-[var(--duration-fast)] hover:border-tide-500/60 xl:flex"
      >
        <span class="h-1.5 w-1.5 rounded-full bg-tide-400"></span>
        {t(locale, 'common.verified')}
      </a>
      <LanguageSelector {locale} {languages} />
    </div>
  </div>

  <SearchPalette {locale} bind:open={paletteOpen} />
</header>
