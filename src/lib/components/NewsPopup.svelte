<script lang="ts">
  import { onMount } from 'svelte';
  import { onNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import RubyText from '#lib/components/RubyText.svelte';
  import { formatDay, textOf } from '#lib/format';
  import { t, type Locale } from '#lib/i18n';
  import { hideNews } from '#lib/news-read';
  import type { Update } from '#lib/server/updates';
  import ContourLines from './ContourLines.svelte';
  import Icon from './Icon.svelte';
  import UpdateText from './UpdateText.svelte';

  // The announcements this visitor has not read, over the first page they open. "Read" puts them
  // away for good; every other way to close the window brings them back the next day.
  let { entries, locale }: { entries: Update[]; locale: Locale } = $props();

  let dialog: HTMLDialogElement | undefined = $state();
  let done = false;

  onMount(() => {
    // The page of the announcements says the same.
    if (page.url.pathname === '/announcements') return;
    dialog?.showModal();
    dialog?.focus(); // not the close button, which an early press of a key would set off
  });
  onNavigate(() => {
    if (dialog?.open) putAway(false);
  });

  /** Marked before the window closes: its close event comes too late for a visitor who leaves at once. */
  function putAway(read: boolean) {
    if (done) return;
    done = true;
    hideNews(entries.map((entry) => entry.id), read);
    dialog?.close();
  }
</script>

<!-- Keys stay in the window: the search box and the search palette of the page listen for some. -->
<dialog
  bind:this={dialog}
  class="news-dialog"
  aria-labelledby="news-popup-title"
  tabindex="-1"
  onkeydown={(event) => event.stopPropagation()}
  onclick={(event) => { if (event.target === dialog) putAway(false); }}
  oncancel={() => putAway(false)}
  onclose={() => putAway(false)}
>
  <div class="ticket ticket-red settings-head">
    <ContourLines />
    <span class="ticket-word news-word" data-word="NOTICE" aria-hidden="true"></span>
    <h2 id="news-popup-title" class="tape-label relative">{t(locale, 'nav.announcements')}</h2>
    <button type="button" class="disc disc-close relative ml-auto" aria-label={t(locale, 'common.close')} onclick={() => putAway(false)}>
      <Icon name="x" size={14} />
    </button>
  </div>
  <div class="ticket settings-body news-body">
    <!-- It scrolls, so the keyboard has to reach it. -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div class="news-scroll" role="region" aria-labelledby="news-popup-title" tabindex="0">
      {#each entries as entry (entry.id)}
        <article aria-labelledby={`popup-${entry.id}`}>
          <time datetime={entry.date} class="font-num text-sm text-crimson-300">{formatDay(entry.date, locale)}</time>
          <h3 id={`popup-${entry.id}`} class="mt-0.5 font-display text-lg leading-snug text-foam-100"><RubyText text={textOf(entry.title, locale)} /></h3>
          <UpdateText {entry} {locale} />
        </article>
      {/each}
    </div>
    <div class="news-actions">
      <button type="button" class="btn" onclick={() => putAway(false)}>{t(locale, 'news.later')}</button>
      <button type="button" class="btn btn-primary" onclick={() => putAway(true)}>{t(locale, 'news.markRead')}</button>
    </div>
  </div>
</dialog>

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
  article + article {
    margin-top: 1.25rem;
    border-top: 1px solid color-mix(in srgb, var(--color-hull-500) 80%, transparent);
    padding-top: 1rem;
  }
  .news-actions {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 0.5rem;
    border-top: 1px solid color-mix(in srgb, var(--color-hull-500) 80%, transparent);
    padding: 0.75rem 1.25rem 1.125rem;
  }
  /* Phones: the buttons fill the row and are easy to hit. */
  @media (width < 40rem) {
    .news-word {
      width: 7.75rem;
      font-size: 1.75rem;
    }
    .news-scroll {
      padding-inline: 1rem;
    }
    .news-actions {
      padding-inline: 1rem;
    }
    .news-actions > .btn {
      flex: 1 1 auto;
      min-height: 2.75rem;
    }
  }
  /* Watches and cover screens: the buttons scroll with the text, or they leave it no room. */
  @media (height < 20rem) {
    .news-body {
      display: block;
      overflow-y: auto;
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
