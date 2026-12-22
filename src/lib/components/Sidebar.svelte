<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity';
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import { formatTimestamp } from '#lib/format';
  import { activeDomain, activeDomainLink, navDomains, type DomainId, type DomainLink } from '#lib/domain';
  import Icon from './Icon.svelte';

  /** The owner's form for bug reports and feedback; it asks for the language itself. */
  const REPORT_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSfQpRRWVNg1w6BGneLVV1YDg7LwKPX_Y5S1lnyjb-TzVvDIaw/viewform';

  let {
    locale,
    collapsed = false,
    mobileOpen = false,
    dataUpdatedAt = null,
    ontoggle = () => {},
    onclose = () => {}
  }: {
    locale: Locale;
    collapsed?: boolean;
    mobileOpen?: boolean;
    dataUpdatedAt?: string | null;
    ontoggle?: () => void;
    onclose?: () => void;
  } = $props();

  /** Below this width the sidebar is a drawer that stays out of sight until it is opened. */
  const drawer = new MediaQuery('(max-width: 1023px)', false);

  // The first date format of a page takes long to build on a phone: only when it is seen.
  const updatedLabel = $derived(mobileOpen || !drawer.current ? formatTimestamp(dataUpdatedAt, locale) : null);

  let active = $derived(activeDomain(page.url.pathname));
  let primaryDomains = navDomains;
  let openGroups = $state<Record<string, boolean>>({});

  // Only the deepest matching link is marked current, so a parent page
  // (e.g. /abyss) is not highlighted together with its sub-page.
  let currentHref = $derived(activeDomainLink(page.url.pathname)?.href ?? null);
  const isActive = (href: string) => (href === '/' ? page.url.pathname === '/' : page.url.pathname === href || page.url.pathname.startsWith(`${href}/`));
  const groupOpen = (id: DomainId) => openGroups[id] ?? active === id;

  function toggleGroup(id: DomainId) {
    openGroups = { ...openGroups, [id]: !groupOpen(id) };
  }

  let aside = $state<HTMLElement>();
  let returnFocus: HTMLElement | null = null;

  function focusableElements(): HTMLElement[] {
    if (!aside) return [];
    return [...aside.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )].filter((element) => element.offsetParent !== null);
  }

  $effect(() => {
    if (mobileOpen && drawer.current) {
      returnFocus = document.activeElement as HTMLElement | null;
      (aside?.querySelector<HTMLElement>('[data-autofocus]') ?? focusableElements()[0])?.focus();
    } else if (!mobileOpen && returnFocus) {
      returnFocus.focus();
      returnFocus = null;
    }
  });

  function trapFocus(event: KeyboardEvent) {
    if (!mobileOpen || !drawer.current || event.key !== 'Tab') return;
    const focusable = focusableElements();
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
  import SiteMark from './SiteMark.svelte';
</script>

{#snippet navLink(link: DomainLink, depth: number)}
  <a
    href={link.href}
    onclick={onclose}
    class="rail-link py-1.5 pl-2 {depth > 2 ? 'text-2xs' : 'text-xs'}"
    aria-current={currentHref === link.href ? 'page' : undefined}
  >
    <Icon name={link.icon} size={depth > 2 ? 12 : 14} />
    <span class="truncate">{t(locale, link.labelKey)}</span>
  </a>
{/snippet}

{#snippet navNode(link: DomainLink, depth: number)}
  {#if link.href}
    {@render navLink(link, depth)}
  {:else}
    <p class="mt-2 px-2 pb-0.5 text-2xs font-medium tracking-wide text-foam-500">{t(locale, link.labelKey)}</p>
  {/if}
  {#if link.children?.length}
    <ul class="space-y-0.5 {link.href ? 'ml-3 border-l border-hull-600/40 pl-2' : ''}">
      {#each link.children as child}
        <li>{@render navNode(child, depth + 1)}</li>
      {/each}
    </ul>
  {/if}
{/snippet}

{#if mobileOpen}
  <button
    class="fixed inset-0 z-[var(--z-rail)] bg-black/60 backdrop-blur-sm lg:hidden"
    aria-label={t(locale, 'nav.close')}
    onclick={onclose}
  ></button>
{/if}

<aside
  id="app-sidebar"
  bind:this={aside}
  tabindex="-1"
  role={mobileOpen ? 'dialog' : undefined}
  aria-modal={mobileOpen ? 'true' : undefined}
  aria-label={t(locale, 'site.title')}
  onkeydown={trapFocus}
  class="fixed inset-y-0 left-0 z-[var(--z-drawer)] flex w-[min(88vw,320px)] flex-col border-r border-hull-600/60 bg-hull-850/95 backdrop-blur duration-[var(--duration-base)] lg:sticky lg:top-0 lg:z-[var(--z-rail)] lg:h-dvh lg:translate-x-0 lg:visible {mobileOpen
    ? 'visible translate-x-0 transition-[width,transform]'
    : 'invisible -translate-x-full transition-[width,transform,visibility]'} {collapsed ? 'lg:w-[var(--rail-collapsed)]' : 'lg:w-[var(--rail-width)]'}"
>
  <div class="flex h-[var(--topbar-height)] items-center gap-3 border-b border-hull-600/50 px-4 sm:h-[var(--topbar-height-lg)]">
    <a href="/" class="flex min-w-0 items-center gap-3" aria-label="{t(locale, 'site.title')} {t(locale, 'site.subtitle')}">
      <span class="grid h-9 w-9 shrink-0 place-items-center text-foam-100">
        <SiteMark size={34} />
      </span>
      <span class="min-w-0 {collapsed ? 'lg:hidden' : ''}">
        <span class="font-display block truncate text-lg font-extrabold italic uppercase leading-5 tracking-[0.06em] text-foam-50">{t(locale, 'site.title')}</span>
        <!-- Slanted caption bar with two lead-in stripes, after the game logo's style. -->
        <span class="mt-1 flex items-center gap-[3px]">
          <span class="h-3 w-[3px] -skew-x-[18deg] bg-foam-100"></span>
          <span class="h-3 w-[3px] -skew-x-[18deg] bg-foam-100"></span>
          <span class="ml-0.5 -skew-x-[18deg] bg-foam-100 px-1.5 leading-3">
            <span class="inline-block skew-x-[18deg] truncate text-[9px] font-semibold italic tracking-[0.14em] text-hull-950">{t(locale, 'site.subtitle')}</span>
          </span>
        </span>
      </span>
    </a>
    <button
      class="ml-auto rounded p-1.5 text-foam-400 hover:bg-hull-800 hover:text-foam-100 lg:hidden"
      onclick={onclose}
      aria-label={t(locale, 'nav.close')}
      data-autofocus
    >
      <Icon name="x" size={18} />
    </button>
  </div>

  <nav class="flex-1 overflow-y-auto px-2 py-3" aria-label={t(locale, 'nav.section.explore')}>
    <ul class="space-y-0.5">
      {#each primaryDomains as domain (domain.id)}
        <li>
          {#if domain.links.length}
            <button
              type="button"
              class="rail-link w-full justify-between {active === domain.id ? 'text-foam-100' : ''}"
              aria-expanded={groupOpen(domain.id)}
              aria-controls={`rail-group-${domain.id}`}
              aria-label={t(locale, domain.labelKey)}
              onclick={() => toggleGroup(domain.id)}
              title={collapsed ? t(locale, domain.labelKey) : undefined}
            >
              <span class="flex min-w-0 items-center gap-3">
                <Icon name={domain.icon} size={17} />
                <span class="truncate {collapsed ? 'lg:hidden' : ''}">{t(locale, domain.labelKey)}</span>
              </span>
              <Icon
                name="chevron-down"
                size={13}
                className={`shrink-0 text-foam-500 transition-transform duration-[var(--duration-fast)] ${groupOpen(domain.id)
                  ? 'rotate-180'
                  : ''} ${collapsed ? 'lg:hidden' : ''}`}
              />
            </button>
            <ul
              id={`rail-group-${domain.id}`}
              class="ml-4 mt-0.5 space-y-0.5 border-l border-hull-600/50 pl-2 {groupOpen(domain.id) ? '' : 'hidden'} {collapsed
                ? 'lg:hidden'
                : ''}"
            >
              {#each domain.links as link}
                <li>{@render navNode(link, 2)}</li>
              {/each}
            </ul>
          {:else}
            <a
              href={domain.href}
              onclick={onclose}
              class="rail-link"
              aria-current={isActive(domain.href) ? 'page' : undefined}
              aria-label={t(locale, domain.labelKey)}
              title={collapsed ? t(locale, domain.labelKey) : undefined}
            >
              <Icon name={domain.icon} size={17} />
              <span class="truncate {collapsed ? 'lg:hidden' : ''}">{t(locale, domain.labelKey)}</span>
            </a>
          {/if}
        </li>
      {/each}
    </ul>
  </nav>

  <div class="space-y-2 border-t border-hull-600/50 p-3">
    {#if updatedLabel}
      <p class="flex items-center gap-2 px-1 text-2xs text-foam-500 {collapsed ? 'lg:hidden' : ''}">
        <Icon name="clock" size={11} />
        <span>{t(locale, 'shell.dataUpdated')}: {updatedLabel}</span>
      </p>
    {/if}

    <a
      href={REPORT_FORM}
      target="_blank"
      rel="noopener noreferrer"
      class="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs text-foam-300 hover:bg-hull-800 hover:text-foam-100 {collapsed ? 'lg:justify-center' : ''}"
      aria-label={`${t(locale, 'nav.report')} (${t(locale, 'nav.newTab')})`}
      title={collapsed ? t(locale, 'nav.report') : undefined}
    >
      <Icon name="bug" size={16} />
      <span class={collapsed ? 'lg:hidden' : ''}>{t(locale, 'nav.report')}</span>
    </a>

    <button
      class="hidden w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs text-foam-400 hover:bg-hull-800 hover:text-foam-100 lg:flex {collapsed
        ? 'justify-center'
        : ''}"
      onclick={ontoggle}
      aria-label={collapsed ? t(locale, 'nav.expand') : t(locale, 'nav.collapse')}
      title={collapsed ? t(locale, 'nav.expand') : t(locale, 'nav.collapse')}
    >
      <Icon name={collapsed ? 'chevron-right' : 'chevron-left'} size={16} />
      {#if !collapsed}<span>{t(locale, 'nav.collapse')}</span>{/if}
    </button>
  </div>
</aside>
