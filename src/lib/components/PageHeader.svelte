<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import { t } from '#lib/i18n';
  import type { DomainId } from '#lib/domain';
  import { domainById } from '#lib/domain';
  import { r2Src } from '#lib/assets';
  import { pageArt, pageArtPosition } from '#lib/page-art';
  import ContourLines from './ContourLines.svelte';
  import GhostWord from './GhostWord.svelte';
  import Icon from './Icon.svelte';
  import { scrollRow } from '#lib/scroll-row';

  let {
    eyebrow = '',
    title,
    description = '',
    domain,
    microLabel = '',
    art = null,
    tabs,
    tabsLabel = '',
    actions,
    children
  }: {
    eyebrow?: string;
    title: string;
    description?: string;
    domain?: DomainId;
    microLabel?: string;
    /** Banner scene for this view; defaults to the section's own (page-art.ts). */
    art?: string | null;
    tabs?: Snippet;
    tabsLabel?: string;
    actions?: Snippet;
    children?: Snippet;
  } = $props();

  let micro = $derived(microLabel || eyebrow);
  // Computers have the name of the section in the path of the top bar, right above.
  let repeated = $derived(Boolean(domain) && micro === t(page.data.locale ?? 'en', domainById(domain!).microKey));
  let banner = $derived(r2Src(art) ?? pageArt(page.url.pathname));
</script>

<header class="mb-5">
  <div class="page-head zr-enter {banner ? 'page-head-scene' : ''}">
    {#if banner}<img class="page-head-art" src={banner} style:object-position={art ? undefined : pageArtPosition(page.url.pathname)} alt="" width="1600" height="675" loading="lazy" decoding="async" />{:else}<GhostWord word="ZEROERA" className="page-head-word" />{/if}
    <ContourLines className="page-head-contour" />
    <div class="page-head-copy">
      <div class="crosshair page-head-name">
        {#if domain || micro}
          <p class="tape-label mb-2 max-w-full {repeated ? 'lg:hidden' : ''}">
            {#if domain}<Icon name={domainById(domain).icon} size={12} />{/if}
            <span class="truncate">{micro}</span>
          </p>
        {/if}
        <h1 class="break-words font-display text-[clamp(1.5rem,2.8vw,2.125rem)] leading-[1.1] tracking-tight text-balance text-foam-100">
          <RubyText text={title} />
        </h1>
      </div>
      {#if description}<p class="mt-1.5 text-sm leading-5 text-foam-300"><RubyText text={description} /></p>{/if}
    </div>
    {#if children || actions}
      <div class="flex shrink-0 flex-wrap items-center gap-2">
        {#if actions}{@render actions()}{/if}
        {#if children}{@render children()}{/if}
      </div>
    {/if}
  </div>

  {#if tabs}
    <nav
      class="scroll-row mt-3 flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-label={tabsLabel || title}
      {@attach scrollRow(title)}
    >
      {@render tabs()}
    </nav>
  {/if}
</header>
