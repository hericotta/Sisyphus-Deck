<script lang="ts">
  import { onMount } from 'svelte';
  import { t, type Locale } from '#lib/i18n';
  import { domains } from '#lib/domain';
  import Icon from './Icon.svelte';

  let { locale, open = $bindable(false) }: { locale: Locale; open?: boolean } = $props();

  let panel = $state<HTMLDivElement>();
  let input = $state<HTMLInputElement>();
  let returnFocus: HTMLElement | null = null;

  function close() {
    open = false;
  }

  $effect(() => {
    if (!open) return;
    returnFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frame = requestAnimationFrame(() => input?.focus());
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      returnFocus?.focus();
      returnFocus = null;
    };
  });

  onMount(() => {
    const onKeydown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        open = !open;
      } else if (event.key === 'Escape' && open) {
        event.preventDefault();
        open = false;
      }
    };
    window.addEventListener('keydown', onKeydown);
    return () => window.removeEventListener('keydown', onKeydown);
  });

  function trapFocus(event: KeyboardEvent) {
    if (event.key !== 'Tab' || !panel) return;
    const focusable = [...panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled])')].filter(
      (element) => element.offsetParent !== null
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
</script>

{#if open}
  <div class="fixed inset-0 z-[var(--z-dialog)] flex items-start justify-center overflow-y-auto overscroll-contain bg-hull-950/70 p-4 backdrop-blur-sm sm:pt-[12vh]">
    <button
      type="button"
      class="absolute inset-0 cursor-default"
      aria-label={t(locale, 'search.palette.close')}
      tabindex="-1"
      onclick={close}
    ></button>

    <div
      bind:this={panel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="search-palette-title"
      tabindex="-1"
      class="relative w-full max-w-xl overflow-hidden rounded-md border border-hull-600 bg-hull-850 shadow-(--shadow-panel) overscroll-contain"
      onkeydown={trapFocus}
    >
      <div class="flex items-center gap-2 border-b border-hull-600/50 px-3 py-2">
        <Icon name="search" size={15} />
        <h2 id="search-palette-title" class="font-mono text-2xs uppercase tracking-[var(--tracking-label)] text-foam-500">
          {t(locale, 'search.palette.title')}
        </h2>
        <button
          type="button"
          class="ml-auto rounded p-1.5 text-foam-500 transition-colors hover:bg-hull-800 hover:text-foam-100"
          aria-label={t(locale, 'search.palette.close')}
          onclick={close}
        >
          <Icon name="x" size={14} />
        </button>
      </div>

      <form action="/search" method="GET" class="border-b border-hull-600/50 p-3">
        <label class="sr-only" for="palette-search">{t(locale, 'search.title')}</label>
        <input
          id="palette-search"
          bind:this={input}
          class="input"
          name="q"
          placeholder={t(locale, 'search.placeholder')}
          autocomplete="off"
        />
        <p class="mt-1.5 text-2xs text-foam-500">{t(locale, 'search.palette.hint')}</p>
      </form>

      <div class="p-3">
        <p class="mb-1.5 font-mono text-2xs uppercase tracking-[var(--tracking-label)] text-foam-500">{t(locale, 'search.palette.jump')}</p>
        <ul class="grid grid-cols-2 gap-1">
          {#each domains as domain}
            <li>
              <a href={domain.href} class="rail-link py-1.5 text-xs" onclick={close}>
                <Icon name={domain.icon} size={14} />
                <span class="truncate">{t(locale, domain.labelKey)}</span>
              </a>
            </li>
          {/each}
        </ul>
      </div>

      <div class="flex items-center justify-between gap-2 border-t border-hull-600/50 px-3 py-2 font-mono text-2xs text-foam-500">
        <span>{t(locale, 'search.palette.shortcut')}</span>
        <button type="button" class="rounded px-2 py-1 transition-colors hover:bg-hull-800 hover:text-foam-100" onclick={close}>
          {t(locale, 'search.palette.close')}
        </button>
      </div>
    </div>
  </div>
{/if}
