<script lang="ts">
  /** Size of the script's text, kept in this browser; app.html sets it before the page is drawn. */
  import { onMount } from 'svelte';
  import { t, type Locale } from '#lib/i18n';

  let { locale }: { locale: Locale } = $props();

  const KEY = 'st-text-size';
  /** Pixels at the browser's default text size; the second one is the usual size. */
  const SIZES = [14, 15, 17, 19, 22];
  let at = $state(1);

  onMount(() => {
    try {
      const kept = SIZES.indexOf(Number(localStorage.getItem(KEY)));
      if (kept >= 0) at = kept;
    } catch {
      /* storage blocked: the size lasts as long as the page */
    }
  });

  function step(by: number) {
    at = Math.min(Math.max(at + by, 0), SIZES.length - 1);
    document.documentElement.style.setProperty('--script-size', `${SIZES[at] / 16}rem`);
    try {
      localStorage.setItem(KEY, String(SIZES[at]));
    } catch {
      /* see above */
    }
  }
</script>

<span class="flex shrink-0 gap-1.5">
  <button type="button" class="text-size text-xs" aria-label="A− {t(locale, 'story.textSmaller')}" title={t(locale, 'story.textSmaller')} disabled={at === 0} onclick={() => step(-1)}>A−</button>
  <button type="button" class="text-size text-base" aria-label="A+ {t(locale, 'story.textLarger')}" title={t(locale, 'story.textLarger')} disabled={at === SIZES.length - 1} onclick={() => step(1)}>A+</button>
</span>

<style>
  .text-size {
    width: 2.25rem;
    height: 2.25rem;
    border: 1px solid var(--color-hull-600);
    border-radius: 0.375rem;
    font-weight: 600;
    line-height: 1;
    color: var(--color-foam-200);
    transition: border-color var(--duration-fast);
  }
  .text-size:hover:not(:disabled) {
    border-color: var(--color-crimson-500);
  }
  .text-size:disabled {
    opacity: 0.4;
  }
</style>
