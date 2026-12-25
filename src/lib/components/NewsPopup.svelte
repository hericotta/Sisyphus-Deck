<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { onNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import RubyText from '#lib/components/RubyText.svelte';
  import { formatDay, textOf } from '#lib/format';
  import { t, type Locale } from '#lib/i18n';
  import { markSeen } from '#lib/news-read';
  import type { Update } from '#lib/server/updates';
  import ChristmasScene from './ChristmasScene.svelte';
  import ContactLinks from './ContactLinks.svelte';
  import ContourLines from './ContourLines.svelte';
  import Icon from './Icon.svelte';
  import UpdateText from './UpdateText.svelte';

  // The newest announcement, once, over the first page the visitor opens; or any of them `again`,
  // from its button on the page of the announcements.
  let { entry, locale, again = false, onclose }: { entry: Update; locale: Locale; again?: boolean; onclose?: () => void } = $props();

  /** The page of the announcements says the same, so there it opens only at the button. */
  let there = $state(untrack(() => again) || page.url.pathname !== '/announcements');
  let christmas = $derived(entry.theme === 'christmas');

  let dialog: HTMLDialogElement | undefined = $state();
  let words: HTMLDivElement | undefined = $state();
  /** Phones show the beginning; the rest waits behind "show more" (the style sheet below cuts it). */
  let whole = $state(false);
  let cut = $state(false);

  onMount(() => {
    dialog?.showModal();
    dialog?.focus(); // not the close button, which an early press of a key would set off
    if (again) return;
    // A tab opened in the background has not been seen yet.
    const mark = () => {
      if (!document.hidden) markSeen(entry.id);
    };
    mark();
    document.addEventListener('visibilitychange', mark);
    return () => document.removeEventListener('visibilitychange', mark);
  });
  onNavigate(() => dialog?.close());

  $effect(() => {
    if (!words) return;
    const box = words;
    const observer = new ResizeObserver(() => {
      if (!whole) cut = box.scrollHeight > box.clientHeight + 1;
    });
    observer.observe(box);
    return () => observer.disconnect();
  });
</script>

{#if there}
  <!-- Keys stay in the window: the search box and the search palette of the page listen for some. -->
  <dialog
    bind:this={dialog}
    class="news-dialog"
    class:christmas
    aria-labelledby="news-popup-title"
    tabindex="-1"
    onkeydown={(event) => event.stopPropagation()}
    onclick={(event) => { if (event.target === dialog) dialog?.close(); }}
    onclose={() => { there = false; onclose?.(); }}
  >
    {#if christmas}<span class="snowfall" aria-hidden="true"></span>{/if}
    <div class="ticket ticket-red settings-head">
      <ContourLines />
      <span class="ticket-word news-word" data-word={christmas ? 'XMAS' : 'NOTICE'} aria-hidden="true"></span>
      <h2 id="news-popup-title" class="tape-label relative">{t(locale, 'nav.announcements')}</h2>
      <button type="button" class="disc disc-close relative ml-auto" aria-label={t(locale, 'common.close')} onclick={() => dialog?.close()}>
        <Icon name="x" size={14} />
      </button>
    </div>
    {#if christmas}
      <svg class="snow-cap" viewBox="0 0 600 24" preserveAspectRatio="xMinYMin slice" aria-hidden="true" focusable="false">
        <path d="M0 8Q30 1 70 5T160 4T260 5T350 3T450 5T540 3T600 7V13Q592 21 583 14Q574 10 562 13Q548 24 536 14Q505 9 470 13Q458 18 449 13Q420 9 396 13Q384 23 372 14Q340 9 306 13Q294 20 284 13Q250 9 222 13Q210 24 197 14Q168 9 140 13Q130 18 120 13Q92 9 66 13Q52 23 40 14Q26 10 16 13Q8 19 0 14Z" />
      </svg>
    {/if}
    <div class="ticket settings-body news-body">
      <!-- It scrolls, so the keyboard has to reach it. -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div class="news-scroll" role="region" aria-labelledby="news-popup-title" tabindex="0">
        {#if christmas}<div class="news-scene"><ChristmasScene /></div>{/if}
        <time datetime={entry.date} class="font-num text-sm text-crimson-300">{formatDay(entry.date, locale)}</time>
        <h3 class="mt-0.5 font-display text-lg leading-snug text-foam-100"><RubyText text={textOf(entry.title, locale)} /></h3>
        <div bind:this={words} id="news-popup-text" class="news-text" class:whole class:cut={cut && !whole}>
          <UpdateText {entry} {locale} />
        </div>
        {#if cut}
          <button type="button" class="news-more" aria-expanded={whole} aria-controls="news-popup-text" onclick={() => (whole = !whole)}>
            {t(locale, whole ? 'detail.showLess' : 'detail.showMore')}
            <Icon name="chevron-down" size={14} className={whole ? 'rotate-180' : ''} />
          </button>
        {/if}
        {#if entry.contact}
          <!-- Below the part that phones cut: the page behind, with the same links at its foot, is out of reach. -->
          <div class="mt-4 flex flex-wrap gap-2"><ContactLinks {locale} linkClass="h-9 border-hull-500 px-3 text-sm font-medium text-foam-100 max-sm:h-11" /></div>
        {/if}
      </div>
      <div class="news-actions">
        <button type="button" class="btn" onclick={() => dialog?.close()}>{t(locale, 'common.close')}</button>
      </div>
    </div>
  </dialog>
{/if}

<style>
  /* The ticket in two parts of the settings window (app.css), in the middle of the screen. */
  .news-dialog {
    position: fixed;
    inset: 0;
    margin: auto;
    width: min(36rem, 100vw - 2rem);
    max-width: none;
    height: fit-content;
    max-height: min(44rem, 100dvh - 2rem);
    border: 0;
    background: none;
    padding: 0;
    color: var(--color-foam-200);
    outline: none;
    overflow: visible;
    filter: drop-shadow(0 10px 18px rgb(0 0 0 / 0.28));
  }
  .news-dialog[open] {
    display: flex;
    flex-direction: column;
  }
  .news-dialog::backdrop {
    background: rgb(0 0 0 / 0.55);
    backdrop-filter: blur(2px);
  }
  .news-dialog > :global(.settings-head) {
    flex: none;
  }
  .news-word {
    right: 3.5rem;
  }
  .news-body {
    display: flex;
    min-height: 0;
    flex-direction: column;
    padding-block: 0.5rem 0;
  }
  .news-scroll {
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0.75rem 1.25rem 1rem;
  }
  .news-scroll:focus-visible {
    outline: 2px solid var(--color-foam-100);
    outline-offset: -3px;
  }
  .news-more {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    min-height: 2.75rem;
    margin-bottom: -0.75rem;
    padding-right: 0.75rem;
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--color-crimson-300);
  }
  .news-actions {
    display: flex;
    flex: none;
    justify-content: flex-end;
    border-top: 1px solid color-mix(in srgb, var(--color-hull-500) 80%, transparent);
    padding: 0.75rem 1.25rem 1.125rem;
  }
  .news-actions > .btn {
    min-width: 7rem;
  }

  /* Christmas. Moving snow under a filter would be drawn anew with every frame, so this window has a
     plain shadow. */
  .christmas {
    filter: none;
  }
  .christmas::before {
    content: '';
    position: absolute;
    inset: 6px;
    z-index: -1;
    box-shadow: 0 10px 26px rgb(0 0 0 / 0.45);
  }
  /* Over the page, behind the window; it lets a press through to what is behind it. */
  .snowfall {
    --tile: 480px;
    position: fixed;
    inset: calc(var(--tile) * -1) 0 0;
    z-index: -2;
    background:
      radial-gradient(circle, #fff 2.4px, transparent 3.2px) 40px 30px / 293px 480px,
      radial-gradient(circle, #fff 1.6px, transparent 2.4px) 150px 104px / 211px 480px,
      radial-gradient(circle, #fff 1.2px, transparent 1.8px) 96px 190px / 157px 480px,
      radial-gradient(circle, #fff 2px, transparent 2.8px) 196px 262px / 251px 480px,
      radial-gradient(circle, #fff 1.4px, transparent 2px) 20px 340px / 179px 480px,
      radial-gradient(circle, #fff 1.8px, transparent 2.6px) 120px 425px / 337px 480px;
    opacity: 0.55;
    pointer-events: none;
  }
  @media (prefers-reduced-motion: no-preference) {
    .snowfall {
      animation: news-snow 22s linear infinite;
    }
  }
  @keyframes news-snow {
    to {
      transform: translateY(var(--tile));
    }
  }
  .snow-cap {
    position: absolute;
    top: -7px;
    left: 0;
    z-index: 1;
    width: 100%;
    height: 24px;
    fill: #fff;
    filter: drop-shadow(0 1px 0 rgb(120 140 170 / 0.5));
    pointer-events: none;
  }
  .christmas > .news-body {
    padding-top: 0;
  }
  .christmas .news-scroll {
    padding-top: 0;
  }
  .news-scene {
    margin: 0 -1.25rem 0.875rem;
  }

  /* Phones, upright or on their side: the beginning of the text, and a button that is easy to hit. */
  @media (width < 40rem), (height < 30rem) {
    .news-text:not(.whole) {
      max-height: 9rem;
      overflow: hidden;
    }
    .news-text.cut {
      mask-image: linear-gradient(#000 calc(100% - 3rem), transparent);
    }
    .news-actions > .btn {
      flex: 1;
      min-height: 2.75rem;
    }
  }
  @media (height < 30rem) {
    .news-text:not(.whole) {
      max-height: 5.25rem;
    }
  }
  @media (width < 40rem) {
    .news-word {
      width: 7.75rem;
      font-size: 1.75rem;
    }
    .news-scroll,
    .news-actions {
      padding-inline: 1rem;
    }
    .news-scene {
      margin-inline: -1rem;
    }
  }
  /* Watches and cover screens: the button scrolls with the text, or it leaves it no room. */
  @media (height < 20rem) {
    .news-body {
      display: block;
      overflow-y: auto;
    }
    /* The light rim of a dark ticket (app.css) would scroll away with the text. */
    .news-body::after {
      content: none !important;
    }
    .news-scroll {
      overflow: visible;
    }
  }
  @media print {
    .news-dialog {
      display: none;
    }
  }
</style>
