<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { invalidateAll } from '$app/navigation';
  import { t, type Locale } from '#lib/i18n';
  import type { LanguageOption } from '#lib/languages';
  import { showLang, withLang } from '#lib/link-language';
  import Icon from './Icon.svelte';

  // The languages on a wheel: the one in the red window is chosen, and the button beside it
  // switches the site to it. Nothing changes before.
  let { locale, languages, labelledby }: { locale: Locale; languages: LanguageOption[]; labelledby: string } = $props();

  const indexOf = (code: string) => Math.max(0, languages.findIndex((option) => option.code === code));

  // svelte-ignore state_referenced_locally
  let chosen = $state(indexOf(locale));
  let switching = $state(false);
  let wheel: HTMLDivElement | undefined = $state();
  /** The row the wheel is on its way to; what it passes is not chosen. */
  let target = -1;

  let isCurrent = $derived(languages[chosen]?.code === locale);

  const rowHeight = () => wheel?.querySelector<HTMLElement>('[role="option"]')?.offsetHeight || 1;

  onMount(() => turnTo(chosen, 'instant'));

  function turnTo(index: number, behavior: ScrollBehavior) {
    chosen = Math.min(Math.max(index, 0), languages.length - 1);
    const top = chosen * rowHeight();
    if (!wheel || Math.abs(wheel.scrollTop - top) < 1) return;
    target = chosen;
    wheel.scrollTo({ top, behavior });
  }

  function onScroll() {
    if (!wheel) return;
    const index = Math.min(Math.max(Math.round(wheel.scrollTop / rowHeight()), 0), languages.length - 1);
    if (target >= 0 && index !== target) return;
    target = -1;
    chosen = index;
  }

  function onKeydown(event: KeyboardEvent) {
    const next = { ArrowDown: chosen + 1, ArrowUp: chosen - 1, Home: 0, End: languages.length - 1 }[event.key];
    if (next !== undefined) turnTo(next, 'instant');
    else if (event.key === 'Enter') confirm();
    else return;
    event.preventDefault();
  }

  function onClick(event: MouseEvent) {
    const row = (event.target as Element).closest<HTMLElement>('[role="option"]');
    if (row) turnTo(Number(row.dataset.index), 'auto');
  }

  /** Switch in place (cookie, then the data of the page again), so the music keeps playing. */
  async function confirm() {
    const option = languages[chosen];
    if (!option || isCurrent || switching) return;
    switching = true;
    const secure = location.protocol === 'https:' ? '; secure' : '';
    document.cookie = `locale=${encodeURIComponent(option.code)}; path=/; max-age=31536000; samesite=lax${secure}`;
    showLang(option.code); // a reload from here on asks for the new language
    document.documentElement.lang = option.htmlLang;
    try {
      await invalidateAll();
    } catch {
      location.href = `/api/locale/${encodeURIComponent(option.code)}?redirect=${encodeURIComponent(withLang(page.url.pathname + page.url.search, option.code))}`;
    } finally {
      switching = false;
    }
  }
</script>

<div class="lang-picker">
  <div class="lang-window">
    <div
      bind:this={wheel}
      class="lang-wheel"
      role="listbox"
      tabindex="0"
      aria-labelledby={labelledby}
      aria-activedescendant="lang-{languages[chosen]?.code}"
      onscroll={onScroll}
      onwheel={() => (target = -1)}
      onpointerdown={() => (target = -1)}
      onkeydown={onKeydown}
      onclick={onClick}
    >
      {#each languages as option, index (option.code)}
        <div
          id="lang-{option.code}"
          role="option"
          aria-selected={index === chosen}
          aria-current={option.code === locale ? 'true' : undefined}
          data-index={index}
          lang={option.htmlLang}
          class="lang-option"
        >
          <span class="lang-code">{option.short}</span>
          <span class="min-w-0 flex-1 truncate">{option.label}</span>
          {#if option.code === locale}<Icon name="check" size={14} className="lang-tick" />{/if}
        </div>
      {/each}
    </div>
  </div>
  <!-- Not `disabled`: it would lose the focus the moment the language has changed. -->
  <button type="button" class="btn lang-confirm" aria-disabled={isCurrent || switching} aria-busy={switching} onclick={confirm}>
    {t(locale, 'settings.confirm')}
  </button>
</div>

<style>
  .lang-picker {
    --row: 2.25rem;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.625rem;
  }
  /* Three rows show, and the middle one lies on a red ticket stub that stays where it is. */
  .lang-window {
    position: relative;
    isolation: isolate;
    height: calc(var(--row) * 3);
    border-block: 1px solid color-mix(in srgb, var(--color-hull-500) 80%, transparent);
    background: color-mix(in srgb, var(--color-hull-700) 45%, transparent);
    box-sizing: content-box;
  }
  .lang-window::before {
    --stub: 8px;
    content: '';
    position: absolute;
    inset: var(--row) 0;
    z-index: -1;
    background: var(--color-crimson-500);
    mask:
      radial-gradient(circle 3px at calc(100% - var(--stub)) 0, #0000 95%, #000) 0 0 / 100% 100% no-repeat,
      radial-gradient(circle 3px at calc(100% - var(--stub)) 100%, #0000 95%, #000) 0 0 / 100% 100% no-repeat,
      radial-gradient(circle 1.6px at 100% 50%, #0000 94%, #000) 100% 0 / 3px 5px repeat-y,
      linear-gradient(#000 0 0) 0 0 / calc(100% - 3px) 100% no-repeat;
    mask-composite: intersect, intersect, add, add;
  }
  .lang-wheel {
    height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    scroll-snap-type: y mandatory;
    scrollbar-width: none;
    padding-block: var(--row);
    cursor: pointer;
  }
  .lang-wheel::-webkit-scrollbar {
    display: none;
  }
  .lang-wheel:focus-visible {
    outline: 2px solid var(--color-foam-100);
    outline-offset: 2px;
  }
  @media (prefers-reduced-motion: no-preference) {
    .lang-wheel {
      scroll-behavior: smooth;
    }
  }
  .lang-option {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    height: var(--row);
    padding-right: 1rem;
    scroll-snap-align: center;
    font-size: 0.8125rem;
    color: var(--color-foam-300);
    transition: color var(--duration-fast) ease;
  }
  .lang-option:hover {
    color: var(--color-foam-100);
  }
  .lang-option[aria-selected='true'] {
    font-weight: 600;
    color: #fff;
  }
  /* The code on a slanted plate, as in the lists of story parts. */
  .lang-code {
    display: grid;
    align-self: stretch;
    place-items: center;
    width: 2.25rem;
    flex: none;
    clip-path: polygon(0 0, 100% 0, calc(100% - 0.4375rem) 100%, 0 100%);
    padding-right: 0.25rem;
    font-size: 0.75rem;
    font-weight: 800;
    letter-spacing: 0.04em;
  }
  .lang-option[aria-selected='true'] .lang-code {
    background: rgb(0 0 0 / 0.22);
  }
  .lang-confirm {
    min-height: 2.5rem;
    min-width: 6.5rem;
  }
  .lang-confirm:not([aria-disabled='true']) {
    border-color: var(--color-crimson-500);
    background: var(--color-crimson-500);
    font-weight: 600;
    color: #fff;
    /* the double rim of the official buttons */
    box-shadow:
      inset 0 0 0 2px var(--color-crimson-500),
      inset 0 0 0 3px rgb(255 255 255 / 0.55);
  }
  .lang-confirm[aria-disabled='true'] {
    cursor: default;
    border-color: var(--color-hull-600);
    background: transparent;
    color: var(--color-foam-400);
    transform: none;
  }
  /* Cover screens: the name needs the room of the tick; the language in use is red when the window opens. */
  @media (width < 22rem) {
    .lang-picker {
      gap: 0.5rem;
    }
    .lang-option {
      gap: 0.25rem;
      padding-right: 0.75rem;
    }
    .lang-option :global(.lang-tick) {
      display: none;
    }
    .lang-confirm {
      min-width: 0;
      padding-inline: 0.75rem;
    }
  }
  /* Watches: the button goes under the wheel. */
  @media (width < 15.5rem) {
    .lang-picker {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  @media (forced-colors: active) {
    .lang-window::before {
      content: none;
    }
    .lang-option[aria-selected='true'] {
      border: 2px solid Highlight;
      color: CanvasText;
    }
  }
</style>
