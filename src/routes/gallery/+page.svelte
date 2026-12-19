<script lang="ts">
  import { onMount } from 'svelte';
  import { t, type Locale } from '#lib/i18n';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let gallery: any = $derived(data.gallery);

  let query = $state('');
  let family = $state('');
  let preview = $state<{ src: string; name: string } | null>(null);

  let filtered = $derived(
    gallery.sections
      .filter((section: any) => !family || section.id === family)
      .map((section: any) => ({
        ...section,
        entries: section.entries.filter((entry: any) =>
          !query.trim() || entry.name.toLowerCase().includes(query.trim().toLowerCase())
        )
      }))
      .filter((section: any) => section.entries.length)
  );
  let total = $derived(filtered.reduce((sum: number, section: any) => sum + section.entries.length, 0));

  function closePreview() {
    preview = null;
  }

  onMount(() => {
    const onKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closePreview();
    };
    window.addEventListener('keydown', onKeydown);
    return () => window.removeEventListener('keydown', onKeydown);
  });
</script>

<svelte:head><title>{t(locale, 'nav.gallery')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader
  domain="systems"
  microLabel={t(locale, 'domain.systems.micro')}
  title={t(locale, 'nav.gallery')}
  description={t(locale, 'gallery.subtitle')}
/>

<div class="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6">
  <div class="filter-console ticket ticket-edge">
    <label class="min-w-[240px] flex-1">
      <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'gallery.search')}</span>
      <span class="relative block">
        <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-foam-500">
          <Icon name="search" size={14} />
        </span>
        <input class="input w-full pl-9" bind:value={query} placeholder={t(locale, 'gallery.searchPlaceholder')} autocomplete="off" />
      </span>
    </label>
    <fieldset class="chip-group min-w-0">
      <legend>Family</legend>
      <div class="chip-row">
        <button type="button" class="chip chip-ember" aria-pressed={family === ''} onclick={() => (family = '')}>
          all <span class="font-num opacity-70">{gallery.total}</span>
        </button>
        {#each gallery.sections as section (section.id)}
          <button
            type="button"
            class="chip"
            aria-pressed={family === section.id}
            onclick={() => (family = family === section.id ? '' : section.id)}
          >
            {section.id} <span class="font-num opacity-70">{section.entries.length}</span>
          </button>
        {/each}
      </div>
    </fieldset>
    <p class="w-full text-2xs text-foam-400" aria-live="polite">{total} {t(locale, 'gallery.images')}</p>
  </div>

  {#each filtered as section (section.id)}
    <details class="panel-flat p-3" open={section.entries.length <= 24 || Boolean(query) || Boolean(family)}>
      <summary class="flex cursor-pointer items-center justify-between gap-2 text-sm text-foam-100">
        <span class="truncate font-mono">{section.id}</span>
        <span class="shrink-0 font-num text-2xs text-foam-400">{section.entries.length} {t(locale, 'gallery.images')}</span>
      </summary>
      <div class="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
        {#each section.entries as entry (entry.path)}
          <button
            type="button"
            class="group overflow-hidden rounded border border-hull-700/50 bg-hull-900 text-left transition-colors hover:border-brass-500/50 focus-visible:border-brass-500"
            onclick={() => (preview = { src: entry.path, name: entry.name })}
            aria-label={`${entry.name} (${section.id})`}
          >
            <img
              class="aspect-square w-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
              src={entry.path}
              alt={entry.name}
              loading="lazy"
              decoding="async"
              width={entry.width ?? undefined}
              height={entry.height ?? undefined}
            />
            <span class="block truncate px-1 py-0.5 text-[10px] text-foam-400 group-hover:text-foam-200">{entry.name}</span>
          </button>
        {/each}
      </div>
    </details>
  {/each}

  {#if !filtered.length}
    <p class="panel-flat p-6 text-center text-sm text-foam-400">{t(locale, 'gallery.empty')}</p>
  {/if}
</div>

{#if preview}
  <div
    class="fixed inset-0 z-[var(--z-modal,80)] flex items-center justify-center bg-hull-950/85 p-4 backdrop-blur-sm"
    role="dialog"
    aria-modal="true"
    aria-label={preview.name}
    onclick={(event) => event.target === event.currentTarget && closePreview()}
  >
    <div class="relative max-h-full w-full max-w-3xl overflow-auto rounded-md border border-hull-600/60 bg-hull-900 p-3">
      <button
        type="button"
        class="absolute right-2 top-2 z-10 grid h-8 w-8 place-items-center rounded-md border border-hull-600 bg-hull-900/90 text-foam-300 transition-colors hover:text-foam-100"
        onclick={closePreview}
        aria-label={t(locale, 'common.close')}
      >
        <Icon name="x" size={14} />
      </button>
      <img class="mx-auto max-h-[80vh] w-auto" src={preview.src} alt={preview.name} decoding="async" />
      <p class="mt-2 truncate text-center text-2xs text-foam-400">{preview.name}</p>
    </div>
  </div>
{/if}
