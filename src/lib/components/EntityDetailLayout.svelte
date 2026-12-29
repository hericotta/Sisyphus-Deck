<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import type { Snippet } from 'svelte';
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { page } from '$app/state';
  import { domainById, type DomainId } from '#lib/domain';
  import { pageArt } from '#lib/page-art';
  import { r2Src } from '#lib/assets';
  import type { Neighbour, Place } from '#lib/server/neighbours';
  import Icon from './Icon.svelte';
  import ContourLines from './ContourLines.svelte';
  import DetailTabs from './DetailTabs.svelte';
  import GhostWord from './GhostWord.svelte';
  import Portrait from './Portrait.svelte';

  type Tab = { id: string; label: string; count?: number | string | null; part?: string };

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
    thumb = undefined,
    thumbIcon = 'circle',
    rarity = null,
    art = null,
    actions,
    tabs = [],
    parts = [],
    near = null,
    place = null,
    ghost = '',
    ghostCaption = '',
    aside,
    rail,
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
    /** Splash art filling the header (characters, Tidemarks). */
    media?: Snippet;
    /** Square picture beside the title of a page without splash art: monster head,
        item or skill icon. Null shows `thumbIcon` in its place. */
    thumb?: string | null;
    thumbIcon?: string;
    /** Rarity colour of that picture's frame. */
    rarity?: number | null;
    /** Banner scene of a page without splash art; defaults to the section's own. */
    art?: string | null;
    actions?: Snippet;
    tabs?: Tab[];
    /** What small screens show one at a time: children of this layout with these ids, holding the sections. */
    parts?: { id: string; label: string }[];
    /** The records before and after this one in their list. */
    near?: { previous: Neighbour | null; next: Neighbour | null } | null;
    /** Its number in that list, on the small ticket of the header. */
    place?: Place | null;
    /** Huge faint word behind the splash art, and the small one above it. Decoration only. */
    ghost?: string;
    ghostCaption?: string;
    aside?: Snippet;
    /** Strip beside the whole page on computers; it is told the section in view. */
    rail?: Snippet<[string]>;
    /** Extra hero content (summary, key stats) shown under the chips. */
    heroBody?: Snippet;
    /** Right-hand hero panel (e.g. level picker + stats). Turns the hero into the
        overlay layout: art behind the identity text, this panel beside it. */
    heroSide?: Snippet;
    children: Snippet;
  } = $props();

  let section = $state('');
  let entry = $derived(domain ? domainById(domain) : null);
  let parentHref = $derived(backHref || entry?.href || '');
  let parentLabel = $derived(backLabel || (entry ? t(locale, entry.labelKey) : ''));
  // The ticket with the number names the list, so the label over the title need not.
  let placeLabel = $derived(archetype === 'document' ? parentLabel : eyebrow);
  let banner = $derived(r2Src(art) ?? pageArt(page.url.pathname));
</script>

<div class="mb-3 flex items-center justify-between gap-4 text-2xs">
  <nav class="page-path flex min-w-0 items-center gap-1.5 text-foam-500" aria-label={t(locale, 'nav.breadcrumb')}>
    {#if parentHref}
      <a href={parentHref} class="-my-1.5 truncate py-1.5 transition-colors hover:text-foam-200">{parentLabel}</a>
      <Icon name="chevron-right" size={11} />
    {/if}
    <span class="truncate text-foam-300" aria-current="page"><RubyText text={title} readings={false} /></span>
  </nav>
  {#if near}
    <nav class="-my-2 flex shrink-0 gap-1" aria-label={t(locale, 'detail.near')}>
      {#each [{ item: near.previous, rel: 'prev', key: 'detail.previous', icon: 'arrow-left' }, { item: near.next, rel: 'next', key: 'detail.next', icon: 'arrow-right' }] as const as step (step.rel)}
        {#if step.item}
          {@const name = [step.item.index, display(step.item.name, locale).text].filter(Boolean).join(' ')}
          <a
            href={step.item.path}
            rel={step.rel}
            class="flex h-9 min-w-9 items-center justify-center gap-2 px-1 text-foam-400 transition-colors hover:text-foam-100 {step.rel === 'next' ? 'flex-row-reverse' : ''}"
            aria-label={tf(locale, step.key, { name })}
          >
            <span class="disc h-7 w-7"><Icon name={step.icon} size={13} /></span>
            <span class="max-w-40 truncate max-sm:hidden"><RubyText text={name} /></span>
          </a>
        {/if}
      {/each}
    </nav>
  {/if}
</div>

{#snippet ticket(label: string)}
  {#if place}
    <p class="hero-place">
      <span class="ticket info-ticket">
        <span class="info-ticket-place">
          <b>{String(place.at).padStart(2, '0')}<span>/{String(place.of).padStart(2, '0')}</span></b>
          <small>{label}</small>
        </span>
        <span class="info-ticket-word" data-word="INFO"></span>
      </span>
    </p>
  {/if}
{/snippet}

{#snippet identity(large: boolean)}
  {#if eyebrow && !(place && placeLabel === eyebrow)}
    <p class="tape-label max-w-full {large ? 'mb-2.5' : 'mb-1'}">
      {#if entry}<Icon name={entry.icon} size={12} />{/if}
      <span class="line-clamp-2">{eyebrow}</span>
    </p>
  {/if}
  <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
    <h1
      class="min-w-0 font-display text-xl leading-tight text-balance text-foam-100 sm:text-2xl {large ? 'sm:text-4xl lg:text-5xl' : 'lg:text-3xl'} {!large && !subtitle && !actions ? 'crosshair page-head-name' : large && archetype === 'dossier' ? 'crosshair' : ''}"
      translate="no"
    >{#if large && archetype === 'dossier'}<span class="title-crimson"><RubyText text={title} /></span>{:else}<RubyText text={title} />{/if}</h1>
    {#if subtitle}<span class="text-xs font-medium text-foam-500"><RubyText text={subtitle} /></span>{/if}
    {#if actions}<span class="ml-auto shrink-0">{@render actions()}</span>{/if}
  </div>
  {#if chips}
    <div class="mt-2 flex flex-wrap items-center gap-1.5">{@render chips()}</div>
  {/if}
  {#if heroBody}
    <div class="mt-4">{@render heroBody()}</div>
  {/if}
{/snippet}

<div class={rail ? 'with-rail' : 'contents'}>
{#if rail}{@render rail(section)}{/if}
<div class={rail ? 'min-w-0' : 'contents'}>
{#if heroSide}
  <div class="hero-split zr-enter grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
    <header class="detail-hero detail-hero-overlay" data-detail-header data-archetype={archetype}>
      <div class="hero-behind" aria-hidden="true">
        <ContourLines />
        {#if ghost}<GhostWord word={ghost} caption={ghostCaption} />{/if}
      </div>
      {#if media}
        <div class="detail-hero-art">{@render media()}</div>
      {/if}
      {@render ticket(placeLabel)}
      <div class="detail-hero-copy">
        {@render identity(true)}
      </div>
    </header>
    <section class="panel min-w-0 self-start p-4 sm:p-5">{@render heroSide()}</section>
  </div>
{:else if media}
  <header class="detail-hero zr-enter" data-detail-header data-archetype={archetype}>
    <div class="border-b border-hull-600/50 bg-gradient-to-br from-crimson-500/10 via-hull-900 to-hull-900 p-3 sm:p-5">{@render media()}</div>
    <div class="relative p-4 sm:p-5">{@render identity(false)}</div>
  </header>
{:else}
  <header class="page-head zr-enter {banner ? 'page-head-scene' : ''}" data-detail-header data-archetype={archetype}>
    {#if banner}<img class="page-head-art" src={banner} alt="" width="1600" height="675" loading="lazy" decoding="async" />{:else}<GhostWord word="ZEROERA" className="page-head-word" />{/if}
    <ContourLines className="page-head-contour" />
    {@render ticket(placeLabel)}
    <div class="flex min-w-0 items-start gap-3 sm:items-center sm:gap-4">
      {#if thumb !== undefined}<Portrait src={thumb} icon={thumbIcon} size={72} {rarity} />{/if}
      <div class="page-head-copy">{@render identity(false)}</div>
    </div>
  </header>
{/if}

{#if tabs.length > 1}
  <div class="detail-tabs-bar pointer-events-none mt-4 flex justify-center lg:sticky lg:top-[calc(var(--topbar-height-lg)+0.5rem)] lg:z-20">
    <DetailTabs {tabs} {parts} bind:active={section} label={t(locale, 'detail.sections')} />
  </div>
{/if}

<div class="mt-4 grid gap-4 {aside ? 'lg:grid-cols-[minmax(0,1fr)_16rem] xl:grid-cols-[minmax(0,1fr)_19rem]' : ''}">
  <div class="min-w-0 space-y-4 {parts.length ? 'parts-wide' : ''}">
    {@render children()}
  </div>

  {#if aside}
    <aside class="detail-aside min-w-0 space-y-3 lg:sticky lg:top-[calc(var(--topbar-height-lg)+4rem)] lg:max-h-[calc(100vh-var(--topbar-height-lg)-5rem)] lg:self-start lg:overflow-y-auto">
      {@render aside()}
    </aside>
  {/if}
</div>

{#if tabs.length > 1}
  <!-- room for the floating section bar on phones -->
  <div class="detail-tabs-room h-16 lg:hidden" aria-hidden="true"></div>
{/if}
</div>
</div>
