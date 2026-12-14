<script lang="ts">
  import { onMount } from 'svelte';
  import { t, type Locale } from '#lib/i18n';
  import { resolveAssetUrl } from '#lib/assets';
  import Icon from './Icon.svelte';
  import EntityPlaceholder from './EntityPlaceholder.svelte';

  let {
    assets,
    kind = 'hero',
    title = '',
    locale,
    className = '',
    fit = 'cover',
    showBadge = true,
    loading = 'lazy',
    allowModeToggle = false,
    width = 1280,
    height = 720,
    rarity = null
  }: {
    assets?: {
      animatedSrc?: string | null;
      staticSrc?: string | null;
      subAnimatedSrc?: string | null;
      subStaticSrc?: string | null;
    } | null;
    kind?: 'hero' | 'tidemark';
    title?: string;
    locale: Locale;
    className?: string;
    fit?: 'contain' | 'cover';
    showBadge?: boolean;
    loading?: 'lazy' | 'eager';
    allowModeToggle?: boolean;
    width?: number;
    height?: number;
    rarity?: number | null;
  } = $props();

  let animatedSrc = $derived(kind === 'tidemark' ? assets?.subAnimatedSrc : assets?.animatedSrc);
  let stillSrc = $derived(kind === 'tidemark' ? assets?.subStaticSrc : assets?.staticSrc);
  let broken = $state<Record<string, boolean>>({});
  let remoteFailed = $state<Record<string, boolean>>({});
  let reduceMotion = $state(false);
  let preferred = $state<'auto' | 'animated' | 'still'>('auto');

  // Persisted user choice; the project had no splash-mode preference before.
  const MODE_KEY = 'st-splash-mode';

  onMount(() => {
    try {
      const stored = localStorage.getItem(MODE_KEY);
      if (stored === 'animated' || stored === 'still') preferred = stored;
    } catch {
      /* storage unavailable (private mode) */
    }
    // Warm the alternate mode so toggling swaps instantly without a flash.
    if (allowModeToggle) {
      for (const src of [animatedSrc, stillSrc]) {
        if (!src) continue;
        const preload = new Image();
        preload.src = src;
      }
    }
    if (typeof matchMedia !== 'function') return;
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    reduceMotion = query.matches;
    const onChange = () => (reduceMotion = query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  });

  let showAnimated = $derived(
    preferred === 'animated' ? true : preferred === 'still' ? false : !reduceMotion
  );
  let liveSrc = $derived(
    animatedSrc && showAnimated && !broken[animatedSrc]
      ? animatedSrc
      : stillSrc && !broken[stillSrc]
        ? stillSrc
        : !reduceMotion && animatedSrc && !broken[animatedSrc]
          ? animatedSrc
          : null
  );
  let isAnimated = $derived(Boolean(liveSrc && liveSrc === animatedSrc));
  let resolution = $derived(
    liveSrc
      ? resolveAssetUrl({
          category: kind === 'tidemark' ? 'tidemark/splash' : 'characters/splash',
          filename: liveSrc.split('/').at(-1) ?? null,
          localUrl: liveSrc,
          preferLocal: true
        })
      : null
  );
  let imageSrc = $derived(
    liveSrc && resolution
      ? resolution.source === 'r2' && remoteFailed[liveSrc]
        ? liveSrc
        : resolution.url
      : null
  );
  let modeLabel = $derived(
    liveSrc
      ? isAnimated
        ? t(locale, 'assets.animated')
        : t(locale, 'assets.still')
      : t(locale, 'assets.missing')
  );

  function markBroken(src?: string | null) {
    if (!src) return;
    broken = { ...broken, [src]: true };
  }

  function toggleMode() {
    preferred = isAnimated ? 'still' : 'animated';
    try {
      localStorage.setItem(MODE_KEY, preferred);
    } catch {
      /* storage unavailable */
    }
  }

  function handleImageError() {
    if (!liveSrc) return;
    if (resolution?.source === 'r2' && !remoteFailed[liveSrc]) {
      remoteFailed = { ...remoteFailed, [liveSrc]: true };
      return;
    }
    markBroken(liveSrc);
  }
</script>

<figure
  class="relative overflow-hidden rounded-xl border border-hull-600/70 bg-hull-950/60 shadow-inner {className}"
  data-splash-mode={liveSrc ? (isAnimated ? 'animated' : 'still') : 'missing'}
>
  {#if liveSrc}
    <img
      src={imageSrc}
      alt={title}
      {width}
      {height}
      {loading}
      fetchpriority={loading === 'eager' ? 'high' : undefined}
      decoding="async"
      draggable="false"
      class="h-full w-full {fit === 'contain' ? 'object-contain object-center' : 'object-cover object-top'}"
      onerror={handleImageError}
    />
  {:else}
    <div class="flex h-full w-full items-center justify-center bg-gradient-to-br from-crimson-500/15 via-hull-900 to-hull-950 p-3">
      <EntityPlaceholder
        category={kind === 'tidemark' ? 'tidemark' : 'character'}
        label={title}
        className="max-h-full max-w-full border-0"
      />
    </div>
  {/if}
  {#if allowModeToggle && animatedSrc && stillSrc}
    <button
      type="button"
      data-splash-toggle
      aria-pressed={isAnimated}
      aria-label={isAnimated ? t(locale, 'assets.still') : t(locale, 'assets.animated')}
      title={isAnimated ? t(locale, 'assets.still') : t(locale, 'assets.animated')}
      class="absolute right-1.5 top-1.5 z-10 inline-flex min-h-8 items-center gap-1 rounded border border-hull-600/80 bg-hull-950/85 px-2 py-1 text-[9px] text-foam-200 backdrop-blur transition hover:border-crimson-400 hover:text-white"
      onclick={toggleMode}
    >
      <Icon name={isAnimated ? 'image' : 'sparkles'} size={10} />
      {isAnimated ? t(locale, 'assets.still') : t(locale, 'assets.animated')}
    </button>
  {/if}
  {#if showBadge}
    <span
      class="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9px] leading-3 {liveSrc
        ? isAnimated
          ? 'border-crimson-500/50 bg-hull-950/80 text-crimson-300'
          : 'border-tide-500/40 bg-hull-950/80 text-tide-400'
        : 'border-dashed border-hull-500 bg-hull-950/80 text-foam-400'}"
    >
      <Icon name={liveSrc ? (isAnimated ? 'sparkles' : 'image') : 'image'} size={10} />
      {modeLabel}
    </span>
  {/if}
  {#if rarity !== null && rarity !== undefined}
    {@const level = Math.min(Math.max(Number(rarity) || 1, 1), 6)}
    <span
      class="absolute bottom-1.5 right-1.5 rounded-sm border bg-hull-950/85 px-1.5 py-0.5 tabular-nums text-[9px] leading-3"
      style={`border-color: color-mix(in oklab, var(--color-rarity-${level}) 55%, transparent); color: var(--color-rarity-${level})`}
    >{level}★</span>
  {/if}
</figure>
