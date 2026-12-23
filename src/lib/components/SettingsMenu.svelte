<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { invalidateAll } from '$app/navigation';
  import { t, type Locale } from '#lib/i18n';
  import type { LanguageOption } from '#lib/languages';
  import { applyTheme, currentTheme, type Theme } from '#lib/theme';
  import { BGM_TRACKS, bgm, formatDuration, trackTitle } from '#lib/bgm.svelte';
  import ContourLines from './ContourLines.svelte';
  import Icon from './Icon.svelte';

  let { locale, languages = [] }: { locale: Locale; languages?: LanguageOption[] } = $props();

  let open = $state(false);
  let switching = $state(false);
  let theme = $state<Theme>('dark');
  let root: HTMLDivElement | undefined = $state();
  let trigger: HTMLButtonElement | undefined = $state();

  let currentUrl = $derived(`${page.url.pathname}${page.url.search}`);

  onMount(() => {
    theme = currentTheme();
  });

  /** No-JS fallback: the server sets the cookie and redirects back. */
  function hrefFor(option: LanguageOption): string {
    return `/api/locale/${encodeURIComponent(option.code)}?redirect=${encodeURIComponent(currentUrl)}`;
  }

  /** Switch language in place (cookie + reload data) so the music keeps playing. */
  async function chooseLanguage(event: MouseEvent, option: LanguageOption) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    if (option.code === locale || switching) return;
    switching = true;
    const secure = location.protocol === 'https:' ? '; secure' : '';
    document.cookie = `locale=${encodeURIComponent(option.code)}; path=/; max-age=31536000; samesite=lax${secure}`;
    document.documentElement.lang = option.htmlLang;
    try {
      await invalidateAll();
    } catch {
      location.href = hrefFor(option);
    } finally {
      switching = false;
    }
  }

  function chooseTheme(next: Theme) {
    theme = next;
    applyTheme(next);
  }

  function chooseTrack(id: string) {
    bgm.choose(id);
  }

  /** Arrow keys move between the options of a radio group. */
  function onRadioKeydown(event: KeyboardEvent) {
    const keys = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'];
    if (!keys.includes(event.key)) return;
    const group = (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role="radio"]');
    const list = Array.from(group);
    const index = list.indexOf(document.activeElement as HTMLElement);
    if (index === -1) return;
    event.preventDefault();
    const delta = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1;
    const next = list[(index + delta + list.length) % list.length];
    next.focus();
    next.click();
  }

  function onRootFocusout(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (open && next && root && !root.contains(next)) open = false;
  }

  $effect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (root && target && !root.contains(target)) open = false;
    };
    const onKeydown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      open = false;
      trigger?.focus();
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeydown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeydown);
    };
  });
</script>

<div class="relative" bind:this={root} onfocusout={onRootFocusout}>
  <button
    bind:this={trigger}
    type="button"
    class="relative grid h-9 w-9 shrink-0 place-items-center rounded-md border border-hull-600 bg-hull-900 text-foam-300 transition-colors duration-[var(--duration-fast)] hover:border-hull-500 hover:text-foam-100"
    title={t(locale, 'settings.title')}
    aria-haspopup="dialog"
    aria-expanded={open}
    aria-controls="settings-panel"
    onclick={() => (open = !open)}
  >
    <span class="sr-only">{t(locale, 'settings.title')}</span>
    <Icon name="settings" size={17} className={open ? 'rotate-45 transition-transform' : 'transition-transform'} />
    {#if bgm.playing}
      <span class="settings-eq" aria-hidden="true"><i></i><i></i><i></i></span>
    {/if}
  </button>

  {#if open}
    <div
      id="settings-panel"
      role="dialog"
      aria-labelledby="settings-title"
      class="settings-panel pop-in absolute right-0 top-full z-40 mt-1.5 w-80"
    >
      <!-- A ticket in two parts: the red head tears off from the options along the
           notches. The shadow sits on the parent so the masks keep it. -->
      <div class="ticket ticket-red settings-head">
        <ContourLines />
        <span class="ticket-word" data-word="SETTINGS" aria-hidden="true"></span>
        <p id="settings-title" class="tape-label relative">{t(locale, 'settings.title')}</p>
      </div>
      <div class="ticket settings-body">

      <div class="settings-section">
        <p class="settings-label" id="settings-language">{t(locale, 'settings.language')}</p>
        <div class="settings-list" role="radiogroup" aria-labelledby="settings-language" tabindex="-1" onkeydown={onRadioKeydown}>
          {#each languages as option (option.code)}
            {@const active = option.code === locale}
            <a
              href={hrefFor(option)}
              role="radio"
              aria-checked={active}
              tabindex={active ? 0 : -1}
              lang={option.htmlLang}
              class="settings-option"
              onclick={(event) => chooseLanguage(event, option)}
            >
              <span class="settings-code">{option.short}</span>
              <span class="min-w-0 flex-1 truncate">{option.label}</span>
              {#if active}<Icon name="check" size={15} />{/if}
            </a>
          {/each}
        </div>
      </div>

      <div class="settings-section">
        <p class="settings-label" id="settings-theme">{t(locale, 'settings.theme')}</p>
        <div class="settings-seg" role="radiogroup" aria-labelledby="settings-theme" tabindex="-1" onkeydown={onRadioKeydown}>
          {#each [{ id: 'light' as const, icon: 'sun', label: 'settings.light' as const }, { id: 'dark' as const, icon: 'moon', label: 'settings.dark' as const }] as option (option.id)}
            <button
              type="button"
              role="radio"
              aria-checked={theme === option.id}
              tabindex={theme === option.id ? 0 : -1}
              onclick={() => chooseTheme(option.id)}
            >
              <Icon name={option.icon} size={14} />
              <RubyText text={t(locale, option.label)} />
            </button>
          {/each}
        </div>
      </div>

      <div class="settings-section">
        <div class="flex items-center justify-between gap-3">
          <p class="settings-label mb-0" id="settings-music">{t(locale, 'settings.music')}</p>
          <button
            type="button"
            role="switch"
            class="settings-switch"
            aria-checked={bgm.wanted}
            aria-labelledby="settings-music"
            onclick={() => (bgm.wanted ? bgm.turnOff() : (bgm.enabled = true))}
          >
            <span class="settings-switch-text" aria-hidden="true"><RubyText text={t(locale, bgm.wanted ? 'settings.on' : 'settings.off')} /></span>
            <span class="settings-switch-track" aria-hidden="true"><span></span></span>
          </button>
        </div>
        <label class="settings-label mt-2 block" for="settings-track">{t(locale, 'settings.track')}</label>
        <div class="relative mt-1">
          <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-foam-500">
            <Icon name="music" size={14} />
          </span>
          <select
            id="settings-track"
            class="input w-full appearance-none pl-9 pr-9"
            value={bgm.trackId}
            onchange={(event) => chooseTrack(event.currentTarget.value)}
          >
            {#each BGM_TRACKS as track (track.id)}
              {@const title = trackTitle(track, locale)}
              <option value={track.id} lang={title.lang}>
                {title.text}{track.duration > 0 ? ` · ${formatDuration(track.duration)}` : ''}
              </option>
            {/each}
          </select>
          <span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-foam-500">
            <Icon name="chevron-down" size={14} />
          </span>
        </div>
        {#if bgm.playing}
          <p class="mt-1 flex items-center gap-2 text-2xs text-foam-400" aria-live="polite">
            <span class="settings-eq settings-eq-inline" aria-hidden="true"><i></i><i></i><i></i></span>
            <RubyText text={trackTitle(bgm.track, locale).text} />
          </p>
        {/if}
        {#if bgm.blocked}
          <p class="mt-2 text-2xs leading-4 text-foam-400" role="status">{t(locale, 'settings.musicBlocked')}</p>
        {/if}
      </div>
      </div>
    </div>
  {/if}
</div>
