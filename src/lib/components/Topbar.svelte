<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import type { LanguageOption } from '#lib/languages';
  import { activeDomain, activeDomainLink, domainById } from '#lib/domain';
  import Icon from './Icon.svelte';
  import SettingsMenu from './SettingsMenu.svelte';
  import SearchBox from './SearchBox.svelte';
  import SearchPalette from './SearchPalette.svelte';
  import Portrait from './Portrait.svelte';

  let {
    locale,
    languages = [],
    player = null,
    mobileOpen = false,
    onmenu = () => {}
  }: {
    locale: Locale;
    languages?: LanguageOption[];
    player?: { name: string; avatarSrc: string | null } | null;
    mobileOpen?: boolean;
    onmenu?: () => void;
  } = $props();

  let paletteOpen = $state(false);
  // The server can't know the keyboard; most visitors have a Ctrl key.
  let apple = $state(false);
  onMount(() => (apple = /Mac|iPhone|iPad/.test(navigator.platform)));

  let query = $derived(page.url.searchParams.get('q') ?? '');
  let domain = $derived(domainById(activeDomain(page.url.pathname)));
  let domainLink = $derived(activeDomainLink(page.url.pathname));
  let domainLabel = $derived(t(locale, domain.microKey));
  // Empty where the page is called the same as its section ("Story / Story").
  let leafLabel = $derived.by(() => {
    const label = domainLink ? t(locale, domainLink.labelKey) : '';
    return label === domainLabel ? '' : label;
  });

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
  class="vt-topbar sticky top-0 z-[var(--z-topbar)] border-b border-hull-600/60 bg-hull-950/80 shadow-(--shadow-nav) backdrop-blur-xl"
>
  <div class="topbar-row flex h-[var(--topbar-height)] items-center gap-2 px-3 sm:h-[var(--topbar-height-lg)] sm:gap-3 sm:px-6 lg:px-8">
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
      class="hidden min-w-0 shrink-0 items-center gap-1.5 text-xs font-medium lg:flex"
      aria-label={t(locale, 'nav.location')}
    >
      <a
        href={domain.href}
        class="truncate text-crimson-300 transition-colors duration-[var(--duration-fast)] hover:text-foam-100"
      ><RubyText text={domainLabel} /></a>
      {#if leafLabel}
        <span class="text-hull-500" aria-hidden="true">/</span>
        <span class="truncate text-foam-200"><RubyText text={leafLabel} /></span>
      {/if}
    </nav>

    <div class="topbar-search min-w-0 flex-1 lg:max-w-xl">
      <SearchBox id="global-search" {locale} bind:query bind:input={searchInput} />
    </div>

    <button
      type="button"
      class="hidden shrink-0 items-center gap-1 rounded-md border border-hull-600 bg-hull-900 px-2 py-1.5 font-mono text-2xs text-foam-400 transition-colors duration-[var(--duration-fast)] hover:border-hull-500 hover:text-foam-100 lg:flex"
      title={t(locale, 'search.palette.open')}
      aria-keyshortcuts="Meta+K Control+K"
      aria-haspopup="dialog"
      aria-expanded={paletteOpen}
      onclick={() => (paletteOpen = true)}
    >
      <Icon name="search" size={11} />
      <span class="sr-only">{t(locale, 'search.palette.open')}</span>
      <span aria-hidden="true">{apple ? '⌘K' : 'Ctrl K'}</span>
    </button>

    <div class="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
      <SettingsMenu {locale} {languages} />
      <!-- the visitor's own avatar once they have a profile -->
      <a
        href="/profile"
        class="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full border border-hull-600 bg-hull-900 text-foam-300 transition-colors duration-[var(--duration-fast)] hover:border-crimson-400 hover:text-foam-100"
        title={player?.name || t(locale, player ? 'nav.profile' : 'profile.create')}
        aria-current={page.url.pathname === '/profile' ? 'page' : undefined}
      >
        <span class="sr-only"><RubyText text={t(locale, player ? 'nav.profile' : 'profile.create')} />{player?.name ? `: ${player.name}` : ''}</span>
        {#if player?.avatarSrc}<Portrait src={player.avatarSrc} size={34} round />{:else}<Icon name="user" size={17} />{/if}
      </a>
    </div>
  </div>
</header>

<!-- Outside the header: its blurred backdrop would keep the dialog within the bar. -->
<SearchPalette {locale} bind:open={paletteOpen} />
