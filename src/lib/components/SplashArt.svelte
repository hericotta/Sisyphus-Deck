<script lang="ts">
  import { onMount } from 'svelte';
  import { t, type Locale } from '#lib/i18n';
  import { rarityLabel } from '#lib/format';
  import RubyText from './RubyText.svelte';
  import { r2Src } from '#lib/assets';
  import { motionFor } from '#lib/motions';
  import Icon from './Icon.svelte';
  import EntityPlaceholder from './EntityPlaceholder.svelte';
  import StoryFigure from './StoryFigure.svelte';
  import MotionStage from './MotionStage.svelte';

  /** Per-device splash art mode preference (QA contract key; see qa/src/functional/details.mjs DET-001). */
  const STORAGE_KEY = 'st-splash-mode';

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
      figure?: { src: string; w: number; h: number; share: number } | null;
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

  let animatedSrc = $derived(r2Src(kind === 'tidemark' ? assets?.subAnimatedSrc : assets?.animatedSrc));
  let stillSrc = $derived(r2Src(kind === 'tidemark' ? assets?.subStaticSrc : assets?.staticSrc));
  // GIFs are rendered stand-ins. Where the bucket has the original Live2D or Spine
  // model, that is what the animated mode plays, at the file's own quality.
  let motion = $derived(motionFor(animatedSrc));
  let motionFailed = $state(false);
  $effect(() => {
    animatedSrc;
    motionFailed = false;
  });
  let broken = $state<Record<string, boolean>>({});
  // Still art is always the default; the animated version is shown only when
  // the visitor asks for it with the toggle. The explicit choice is persisted
  // per device so returning visitors keep their preferred mode.
  let wantAnimated = $state(false);
  let hasBoth = $derived(Boolean(animatedSrc && stillSrc && !broken[animatedSrc] && !broken[stillSrc]));

  onMount(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === 'animated') wantAnimated = true;
    } catch {
      // Storage can be unavailable (privacy mode); the still default remains.
    }
  });

  let liveSrc = $derived(
    wantAnimated && animatedSrc && !broken[animatedSrc]
      ? animatedSrc
      : stillSrc && !broken[stillSrc]
        ? stillSrc
        : animatedSrc && !broken[animatedSrc]
          ? animatedSrc
          : null
  );
  let isAnimated = $derived(Boolean(liveSrc && liveSrc === animatedSrc));
  let showMotion = $derived(Boolean(isAnimated && motion && !motionFailed));
  let modeLabel = $derived(
    liveSrc
      ? isAnimated
        ? t(locale, 'assets.animated')
        : t(locale, 'assets.still')
      : t(locale, 'assets.missing')
  );

  function toggleMode() {
    wantAnimated = !isAnimated;
    try {
      localStorage.setItem(STORAGE_KEY, wantAnimated ? 'animated' : 'still');
    } catch {
      // Ignore: toggling still works for this visit without persistence.
    }
    // Warm the other file once the visitor shows interest in switching.
    const other = isAnimated ? stillSrc : animatedSrc;
    if (other) new Image().src = other;
  }

  function handleImageError() {
    if (liveSrc) broken = { ...broken, [liveSrc]: true };
  }
</script>

<figure
  class="relative overflow-hidden rounded-xl border border-hull-600/70 bg-hull-950/60 shadow-inner {className}"
  data-splash-mode={liveSrc ? (isAnimated ? 'animated' : 'still') : 'missing'}
>
  {#if liveSrc}
    {#if showMotion && motion}
      {#key motion.model}
        <MotionStage {motion} onfail={() => (motionFailed = true)} />
      {/key}
    {/if}
    <img
      src={liveSrc}
      alt={title}
      {width}
      {height}
      {loading}
      fetchpriority={loading === 'eager' ? 'high' : undefined}
      decoding="async"
      draggable="false"
      class="h-full w-full {fit === 'contain' ? 'object-contain object-center' : 'object-cover object-top'} {showMotion ? 'invisible' : ''}"
      onerror={handleImageError}
    />
  {:else if kind === 'hero' && r2Src(assets?.figure?.src)}
    <StoryFigure figure={assets!.figure!} {title} />
  {:else}
    <EntityPlaceholder category={kind === 'tidemark' ? 'tidemark' : 'character'} label={title} />
  {/if}
  {#if allowModeToggle && hasBoth}
    <button
      type="button"
      data-splash-toggle
      aria-pressed={isAnimated}
      aria-label={isAnimated ? t(locale, 'assets.still') : t(locale, 'assets.animated')}
      title={isAnimated ? t(locale, 'assets.still') : t(locale, 'assets.animated')}
      class="absolute right-1.5 top-1.5 z-10 inline-flex min-h-8 items-center gap-1 rounded border border-hull-600/80 bg-hull-950/85 px-2 py-1 text-2xs text-foam-200 backdrop-blur transition hover:border-crimson-400 hover:text-white"
      onclick={toggleMode}
    >
      <Icon name={isAnimated ? 'image' : 'sparkles'} size={10} />
      {isAnimated ? t(locale, 'assets.still') : t(locale, 'assets.animated')}
    </button>
  {/if}
  {#if showBadge}
    <span
      class="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-2xs leading-3 {liveSrc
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
      class="absolute bottom-1.5 right-1.5 rounded-sm border bg-hull-950/85 px-1.5 py-0.5 tabular-nums text-2xs leading-3"
      style={`border-color: color-mix(in oklab, var(--color-rarity-${level}) 55%, transparent); color: var(--color-rarity-${level})`}
    ><RubyText text={rarityLabel(level, locale)} /></span>
  {/if}
</figure>
