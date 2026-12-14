<script lang="ts">
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import { formatNumber, formatTimestamp } from '#lib/format';
  import { activeDomain, domains, type DomainId } from '#lib/domain';
  import Icon from './Icon.svelte';

  let {
    locale,
    collapsed = false,
    mobileOpen = false,
    tableCount = 0,
    recordCount = 0,
    dataUpdatedAt = null,
    ontoggle = () => {},
    onclose = () => {}
  }: {
    locale: Locale;
    collapsed?: boolean;
    mobileOpen?: boolean;
    tableCount?: number;
    recordCount?: number;
    dataUpdatedAt?: string | null;
    ontoggle?: () => void;
    onclose?: () => void;
  } = $props();

  const updatedLabel = $derived(formatTimestamp(dataUpdatedAt, locale));

  let active = $derived(activeDomain(page.url.pathname));
  let primaryDomains = $derived(domains.filter((domain) => domain.id !== 'dock'));
  let dock = $derived(domains.find((domain) => domain.id === 'dock') ?? domains[0]);
  let openGroups = $state<Record<string, boolean>>({});

  const isActive = (href: string) => (href === '/' ? page.url.pathname === '/' : page.url.pathname === href || page.url.pathname.startsWith(`${href}/`));
  const groupOpen = (id: DomainId) => openGroups[id] ?? active === id;

  function toggleGroup(id: DomainId) {
    openGroups = { ...openGroups, [id]: !groupOpen(id) };
  }

  let aside = $state<HTMLElement>();
  let returnFocus: HTMLElement | null = null;

  const isMobileDrawer = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;

  function focusableElements(): HTMLElement[] {
    if (!aside) return [];
    return [...aside.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )].filter((element) => element.offsetParent !== null);
  }

  $effect(() => {
    if (mobileOpen && isMobileDrawer()) {
      returnFocus = document.activeElement as HTMLElement | null;
      (aside?.querySelector<HTMLElement>('[data-autofocus]') ?? focusableElements()[0])?.focus();
    } else if (!mobileOpen && returnFocus) {
      returnFocus.focus();
      returnFocus = null;
    }
  });

  function trapFocus(event: KeyboardEvent) {
    if (!mobileOpen || !isMobileDrawer() || event.key !== 'Tab') return;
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
</script>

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
    <a href="/" class="flex min-w-0 items-center gap-3" aria-label={t(locale, 'home.title')}>
      <span class="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-crimson-500/40 bg-crimson-500/10">
        <svg viewBox="0 0 32 32" class="h-6 w-6" aria-hidden="true">
          <path d="M6 22c4-1 6.5-4 10-4s6 3 10 4v4H6z" fill="url(#sidebarTide)" />
          <path d="M10 10c2 2 3.5 3.5 6 3.5S20 12 22 10" fill="none" stroke="#e8bc68" stroke-width="2" stroke-linecap="round" />
          <defs>
            <linearGradient id="sidebarTide" x1="0" x2="1">
              <stop stop-color="#ff5a74" />
              <stop offset="1" stop-color="#c41d3b" />
            </linearGradient>
          </defs>
        </svg>
      </span>
      <span class="min-w-0 {collapsed ? 'lg:hidden' : ''}">
        <span class="font-display block truncate text-sm tracking-wide text-foam-100">{t(locale, 'site.title')}</span>
        <span class="block truncate font-mono text-2xs uppercase tracking-[var(--tracking-label)] text-crimson-300">{t(locale, 'site.subtitle')}</span>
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
                <li>
                  <a
                    href={link.href}
                    onclick={onclose}
                    class="rail-link py-1.5 pl-2 text-xs"
                    aria-current={isActive(link.href) ? 'page' : undefined}
                  >
                    <Icon name={link.icon} size={14} />
                    <span class="truncate">{t(locale, link.labelKey)}</span>
                  </a>
                </li>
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
    <div class="rounded-md border border-hull-600/60 bg-hull-800/60 p-2.5 {collapsed ? 'lg:hidden' : ''}">
      <div class="flex items-center gap-2 text-xs text-foam-300">
        <span class="h-1.5 w-1.5 rounded-full bg-tide-400"></span>
        <span>{formatNumber(tableCount, locale)} {t(locale, 'database.tables')} · {formatNumber(recordCount, locale)} {t(locale, 'database.records')}</span>
      </div>
      <div class="mt-1.5 flex items-center gap-2 text-2xs text-foam-500">
        <Icon name="lock" size={11} />
        <span>{t(locale, 'common.verified')} · {t(locale, 'admin.readOnly')}</span>
      </div>
      {#if updatedLabel}
        <div class="mt-1.5 flex items-center gap-2 text-2xs text-foam-500">
          <Icon name="clock" size={11} />
          <span>{t(locale, 'shell.dataUpdated')}: {updatedLabel}</span>
        </div>
      {/if}
    </div>

    <div class="space-y-0.5">
      <p class="rail-group-label {collapsed ? 'lg:hidden' : ''}">{t(locale, dock.labelKey)}</p>
      {#each dock.links as link}
        <a
          href={link.href}
          onclick={onclose}
          class="rail-link"
          aria-current={isActive(link.href) ? 'page' : undefined}
          aria-label={t(locale, link.labelKey)}
          title={collapsed ? t(locale, link.labelKey) : undefined}
        >
          <Icon name={link.icon} size={17} />
          <span class="truncate {collapsed ? 'lg:hidden' : ''}">{t(locale, link.labelKey)}</span>
        </a>
      {/each}
    </div>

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
