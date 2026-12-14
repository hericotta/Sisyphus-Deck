<script lang="ts">
  import EntityPlaceholder from './EntityPlaceholder.svelte';
  import Icon from './Icon.svelte';
  import { placeholderFor, type EntityCategory } from '#lib/entity-display';
  import { resolveAssetUrl } from '#lib/assets';

  type MetaItem = { label: string; tone?: 'default' | 'ember' | 'gold' | 'jade' | 'missing' };

  let {
    href,
    title,
    subtitle = '',
    summary = '',
    imageSrc = null,
    imageAlt = '',
    category = 'item',
    badge = '',
    meta = [],
    variant = 'dossier',
    rarity = null,
    secondaryLabel = '',
    lang
  }: {
    href: string;
    title: string;
    subtitle?: string;
    summary?: string;
    imageSrc?: string | null;
    imageAlt?: string;
    category?: EntityCategory;
    badge?: string;
    meta?: MetaItem[];
    variant?: 'portrait' | 'dossier' | 'compact' | 'roster';
    rarity?: number | null;
    secondaryLabel?: string;
    lang?: string;
  } = $props();

  let broken = $state(false);
  let resolution = $derived(
    imageSrc && !broken
      ? resolveAssetUrl({
          category,
          filename: imageSrc.split('/').at(-1) ?? null,
          localUrl: imageSrc
        })
      : null
  );
  let showImage = $derived(Boolean(resolution));
  let rarityLevel = $derived(rarity !== null && rarity !== undefined ? Math.min(Math.max(Number(rarity) || 1, 1), 6) : null);
  let mediaAspect = $derived(
    variant === 'portrait' ? 'aspect-[3/4]' : variant === 'compact' ? 'aspect-[4/3]' : 'aspect-square'
  );
  let categoryIcon = $derived(placeholderFor(category).icon);

  function toneClass(tone: MetaItem['tone']): string {
    if (tone === 'ember') return 'chip-ember';
    if (tone === 'gold') return 'chip-gold';
    if (tone === 'jade') return 'chip-jade';
    if (tone === 'missing') return 'chip-missing';
    return '';
  }
</script>

{#if variant === 'roster'}
  <!-- Dense roster tile: art-first 3:4 card, name over a rarity-tinted foot. -->
  <a
    {href}
    class="roster-card group"
    style={rarityLevel ? `--rarity: var(--color-rarity-${rarityLevel})` : undefined}
    title={title}
  >
    <span class="roster-card-media">
      {#if showImage}
        <img
          src={resolution?.url ?? ''}
          alt={imageAlt || title}
          width={resolution?.asset?.width ?? 480}
          height={resolution?.asset?.height ?? 640}
          loading="lazy"
          decoding="async"
          class="h-full w-full object-cover object-top"
          onerror={() => (broken = true)}
        />
      {:else}
        <EntityPlaceholder {category} label={title} className="h-full w-full rounded-none border-0" />
      {/if}
      {#if rarityLevel}
        <span class="roster-card-rarity" aria-label={`${rarityLevel}★`}>{rarityLevel}★</span>
      {:else if badge}
        <span class="roster-card-rarity">{badge}</span>
      {/if}
    </span>
    <span class="roster-card-foot">
      <span class="block truncate text-[13px] font-semibold leading-5 text-foam-100 transition-colors group-hover:text-crimson-300" translate="no">{title}</span>
      {#if secondaryLabel}
        <span class="block truncate text-2xs leading-4 text-foam-500" lang={lang} translate="no">{secondaryLabel}</span>
      {:else if subtitle}
        <span class="block truncate text-2xs leading-4 text-foam-500">{subtitle}</span>
      {/if}
    </span>
  </a>
{:else}
<a
  {href}
  class="zr-card group flex min-w-0 flex-col focus-visible:ring-2 focus-visible:ring-crimson-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-hull-950"
>
  <div class="zr-card-media relative {mediaAspect} overflow-hidden border-b border-hull-600/50 bg-hull-950/75">
    {#if showImage}
      <img
        src={resolution?.url ?? ''}
        alt={imageAlt || title}
        width={resolution?.asset?.width ?? 600}
        height={resolution?.asset?.height ?? 600}
        loading="lazy"
        decoding="async"
        class="relative h-full w-full object-contain object-center p-2"
        onerror={() => (broken = true)}
      />
    {:else}
      <EntityPlaceholder {category} label={title} className="h-full w-full rounded-none border-0" />
    {/if}

    <span class="pointer-events-none absolute -bottom-4 -right-2 text-foam-100/[0.04]" aria-hidden="true">
      <Icon name={categoryIcon} size={72} />
    </span>

    {#if rarityLevel}
      <span class="absolute inset-x-0 top-0 z-10 h-0.5" style={`background: var(--color-rarity-${rarityLevel})`}></span>
      <span class="card-gem" style={`border-color: color-mix(in oklab, var(--color-rarity-${rarityLevel}) 55%, transparent); color: var(--color-rarity-${rarityLevel})`}>
        {rarityLevel}★
      </span>
    {:else if badge}
      <span class="absolute left-2 top-2 chip chip-gold border-hull-950/70 bg-hull-950/85 px-1.5 py-0 text-[9px]">
        {badge}
      </span>
    {/if}
  </div>

  <div class="flex min-h-0 flex-1 flex-col {variant === 'compact' ? 'p-2.5' : 'p-3'}">
    <h3
      class="zr-card-title truncate {variant === 'compact' ? 'text-xs' : 'text-sm'} font-semibold"
      translate="no"
    >{title}</h3>
    {#if secondaryLabel}
      <p class="mt-0.5 truncate font-mono text-2xs text-foam-500" lang={lang} translate="no">{secondaryLabel}</p>
    {/if}
    {#if subtitle}
      <p class="mt-0.5 truncate text-2xs text-foam-500">{subtitle}</p>
    {/if}
    {#if summary}
      <p class="mt-1.5 line-clamp-2 text-xs leading-4 text-foam-400">{summary}</p>
    {/if}
    {#if meta.length}
      <div class="mt-auto flex flex-wrap gap-1 {variant === 'compact' ? 'pt-1' : 'pt-2.5'}">
        {#each meta as item}
          <span class="chip {toneClass(item.tone)} px-1.5 py-0 text-[9px]">{item.label}</span>
        {/each}
      </div>
    {/if}
  </div>
</a>
{/if}
