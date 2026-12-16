<script lang="ts">
  import { tick } from 'svelte';
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import type { LanguageOption } from '#lib/languages';
  import Icon from './Icon.svelte';

  let { locale, languages }: { locale: Locale; languages: LanguageOption[] } = $props();

  let open = $state(false);
  let root: HTMLDivElement | undefined = $state();
  let trigger: HTMLButtonElement | undefined = $state();

  let current = $derived(languages.find((item) => item.code === locale) ?? languages[0]);
  let currentUrl = $derived(`${page.url.pathname}${page.url.search}`);
  let configured = $derived(languages.filter((item) => item.kind === 'target').length);
  let ready = $derived(languages.filter((item) => item.kind === 'target' && item.selectable).length);

  function hrefFor(option: LanguageOption): string {
    return `/api/locale/${encodeURIComponent(option.code)}?redirect=${encodeURIComponent(currentUrl)}`;
  }

  function selectableOptionLinks(): HTMLAnchorElement[] {
    if (!root) return [];
    return Array.from(root.querySelectorAll<HTMLAnchorElement>('[role="listbox"] a[role="option"]'));
  }

  function moveOptionFocus(delta: 1 | -1) {
    const links = selectableOptionLinks();
    if (links.length === 0) return;
    const index = links.indexOf(document.activeElement as HTMLAnchorElement);
    const next =
      index === -1
        ? delta === 1
          ? 0
          : links.length - 1
        : Math.min(links.length - 1, Math.max(0, index + delta));
    links[next].focus();
  }

  function onListboxKeydown(event: KeyboardEvent) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    moveOptionFocus(event.key === 'ArrowDown' ? 1 : -1);
  }

  async function onTriggerKeydown(event: KeyboardEvent) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const wasOpen = open;
    open = true;
    if (!wasOpen) await tick();
    const links = selectableOptionLinks();
    if (links.length === 0) return;
    (event.key === 'ArrowDown' ? links[0] : links[links.length - 1]).focus();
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
    class="flex h-9 items-center gap-1.5 rounded-md border border-ink-700 bg-ink-900 px-2.5 text-[11px] font-medium text-ink-200 transition hover:border-ink-600 hover:text-ink-100"
    aria-haspopup="listbox"
    aria-expanded={open}
    onclick={() => (open = !open)}
    onkeydown={onTriggerKeydown}
  >
    <!-- Name from content (WCAG 2.5.3): the hidden prefix plus the visible label. -->
    <span class="sr-only">{t(locale, 'language.select')}:</span>
    <Icon name="globe" size={13} />
    <span class="hidden max-w-28 truncate sm:inline">{current?.label ?? locale}</span>
    <span class="sm:hidden">{current?.short ?? locale.toUpperCase()}</span>
    <span class="hidden text-ink-500 md:inline">{current?.code ?? locale}</span>
    <Icon name="chevron-down" size={12} className={open ? 'rotate-180 transition' : 'transition'} />
  </button>

  {#if open}
    <div
      class="pop-in absolute right-0 top-full z-40 mt-1 max-h-[min(70vh,26rem)] w-72 max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain rounded-md border border-ink-700 bg-ink-900 py-1 shadow-(--shadow-nav)"
      role="listbox"
      tabindex="-1"
      aria-label={t(locale, 'language.select')}
      onkeydown={onListboxKeydown}
    >
      <div class="flex items-center justify-between gap-2 border-b border-ink-800 px-3 py-2 text-xs text-ink-500">
        <span class="shrink-0">{t(locale, 'common.language')}</span>
        <span class="truncate normal-case tracking-normal">{configured} {t(locale, 'language.configured')} · {ready} {t(locale, 'language.ready')}</span>
      </div>
      {#each languages as option (option.code + option.kind)}
        {@const isCurrent = option.code === locale}
        {@const progress = Math.min(100, Math.max(0, option.translationProgress ?? 0))}
        {#if option.selectable}
          <a
            href={hrefFor(option)}
            role="option"
            aria-selected={isCurrent}
            lang={option.htmlLang}
            class="flex items-center gap-2.5 px-3 py-2 text-[12px] transition {isCurrent
              ? 'bg-ember-500/10 text-ember-200'
              : 'text-ink-300 hover:bg-ink-800 hover:text-ink-100 focus-visible:bg-ink-800'}"
            onclick={() => (open = false)}
          >
            <span class="flex h-5 w-8 shrink-0 items-center justify-center rounded border border-ink-700 bg-ink-950 text-2xs font-semibold tracking-wide text-ink-400">
              {option.short}
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate">{option.label}</span>
              <span class="block truncate text-2xs text-ink-500">
                {option.code}{option.kind === 'source' ? ` · ${t(locale, 'language.original')}` : ''}{option.kind === 'target' && option.partial ? ` · ${t(locale, 'language.updating')}` : ''}
              </span>
            </span>
            <span class="w-20 shrink-0 text-right" title={`${t(locale, 'common.translated')} ${progress}%`}>
              <span class="block text-2xs tabular-nums text-ink-200">{progress}%</span>
              <span class="mt-0.5 block h-1 w-full overflow-hidden rounded-full bg-ink-800" aria-hidden="true">
                <span class="block h-full rounded-full bg-ember-500" style:width={progress + '%'}></span>
              </span>
              {#if option.approvalProgress !== null && option.approvalProgress !== undefined}
                <span class="mt-0.5 block truncate text-2xs text-ink-500">{t(locale, 'common.verified')} {option.approvalProgress}%</span>
              {/if}
            </span>
            <span class="w-3.5 shrink-0">
              {#if isCurrent}<Icon name="check" size={14} className="text-ember-300" />{/if}
            </span>
          </a>
        {:else}
          <div
            role="option"
            aria-selected="false"
            aria-disabled="true"
            lang={option.htmlLang}
            class="flex items-center gap-2.5 px-3 py-2 text-[12px] text-ink-500 opacity-70"
          >
            <span class="flex h-5 w-8 shrink-0 items-center justify-center rounded border border-dashed border-ink-700 bg-ink-950 text-2xs font-semibold tracking-wide">
              {option.short}
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate">{option.label}</span>
              <span class="block truncate text-2xs">{option.code} · {t(locale, 'language.notReady')}</span>
            </span>
            <span class="w-20 shrink-0 text-right text-2xs tabular-nums">0%</span>
            <span class="w-3.5 shrink-0"></span>
          </div>
        {/if}
      {/each}
    </div>
  {/if}
</div>
