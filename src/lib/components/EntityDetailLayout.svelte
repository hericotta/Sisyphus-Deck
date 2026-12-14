<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t, type Locale } from '#lib/i18n';
  import { domainById, type DomainId } from '#lib/domain';
  import Icon from './Icon.svelte';
  import DetailTabs from './DetailTabs.svelte';

  type Tab = { id: string; label: string; count?: number | string | null };

  let {
    archetype,
    domain,
    eyebrow = '',
    title,
    subtitle = '',
    locale,
    backHref = '',
    backLabel = '',
    chips,
    media,
    actions,
    tabs = [],
    aside,
    split = false,
    heroBody,
    heroSide,
    children
  }: {
    archetype: 'dossier' | 'collectible' | 'ledger' | 'document';
    domain?: DomainId;
    eyebrow?: string;
    title: string;
    subtitle?: string;
    locale: Locale;
    backHref?: string;
    backLabel?: string;
    chips?: Snippet;
    media?: Snippet;
    actions?: Snippet;
    tabs?: Tab[];
    aside?: Snippet;
    /** Two-column hero from lg: art on the left, identity and summary on the right. */
    split?: boolean;
    /** Extra hero content (summary, key stats) shown under the chips. */
    heroBody?: Snippet;
    /** Right-hand hero panel (e.g. level picker + stats). Turns the hero into the
        overlay layout: art behind the identity text, this panel beside it. */
    heroSide?: Snippet;
    children: Snippet;
  } = $props();

  let entry = $derived(domain ? domainById(domain) : null);
  let parentHref = $derived(backHref || entry?.href || '');
  let parentLabel = $derived(backLabel || (entry ? t(locale, entry.labelKey) : ''));
</script>

<nav class="mb-3 flex items-center gap-1.5 text-2xs text-foam-500" aria-label={t(locale, 'nav.breadcrumb')}>
  {#if parentHref}
    <a href={parentHref} class="truncate transition-colors hover:text-foam-200">{parentLabel}</a>
    <Icon name="chevron-right" size={11} />
  {/if}
  <span class="truncate text-foam-300">{title}</span>
</nav>

{#snippet identity(large: boolean)}
  {#if eyebrow}
    <p class="kicker">{eyebrow}</p>
  {/if}
  <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
    <h1
      class="min-w-0 font-display text-xl leading-tight text-balance text-foam-100 sm:text-2xl {large ? 'sm:text-4xl lg:text-5xl' : split ? 'lg:text-3xl' : ''}"
      translate="no"
    >{title}</h1>
    {#if subtitle}<span class="text-xs font-medium text-foam-500">{subtitle}</span>{/if}
    {#if actions}<span class="ml-auto shrink-0">{@render actions()}</span>{/if}
  </div>
  {#if chips}
    <div class="mt-2 flex flex-wrap items-center gap-1.5">{@render chips()}</div>
  {/if}
  {#if heroBody}
    <div class="mt-4">{@render heroBody()}</div>
  {/if}
{/snippet}

{#if heroSide}
  <div class="zr-enter grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
    <header class="detail-hero detail-hero-overlay" data-archetype={archetype}>
      {#if media}
        <div class="detail-hero-art">{@render media()}</div>
        <div class="detail-hero-scrim"></div>
      {/if}
      <div class="detail-hero-copy">
        {@render identity(true)}
      </div>
    </header>
    <section class="panel min-w-0 self-start p-4 sm:p-5">{@render heroSide()}</section>
  </div>
{:else}
  <header
    class="detail-hero zr-enter {split && media ? 'lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]' : ''}"
    data-archetype={archetype}
  >
    {#if media}
      <div
        class="border-b border-hull-600/50 bg-gradient-to-br from-crimson-500/10 via-hull-900 to-hull-900 p-3 sm:p-5 {split
          ? 'lg:border-b-0 lg:border-r'
          : ''}"
      >
        {@render media()}
      </div>
    {/if}
    <div class="relative p-4 sm:p-5 {split && media ? 'lg:flex lg:flex-col lg:justify-center lg:p-8' : ''}">
      {@render identity(false)}
    </div>
  </header>
{/if}

{#if tabs.length}
  <div class="pointer-events-none mt-4 flex justify-center lg:sticky lg:top-[calc(var(--topbar-height-lg)+0.5rem)] lg:z-20">
    <DetailTabs {tabs} label={t(locale, 'detail.sections')} />
  </div>
{/if}

<div class="mt-4 grid gap-4 {aside ? 'lg:grid-cols-[minmax(0,1fr)_19rem]' : ''}">
  <div class="min-w-0 space-y-4">
    {@render children()}
  </div>

  {#if aside}
    <details class="min-w-0 lg:contents">
      <summary
        class="mb-2 flex cursor-pointer items-center gap-1.5 text-xs font-medium text-foam-500 lg:hidden"
      >
        <Icon name="database" size={12} />
        {t(locale, 'detail.sourceManifest')}
      </summary>
      <div class="space-y-3 lg:block">
        <aside class="detail-aside">{@render aside()}</aside>
      </div>
    </details>
  {/if}
</div>

{#if tabs.length}
  <!-- room for the floating section bar on phones -->
  <div class="h-16 lg:hidden" aria-hidden="true"></div>
{/if}
