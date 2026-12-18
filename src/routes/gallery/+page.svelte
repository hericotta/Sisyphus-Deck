<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import PageHeader from '#lib/components/PageHeader.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let gallery: any = $derived(data.gallery);
</script>

<svelte:head><title>{t(locale, 'nav.gallery')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader
  domain="systems"
  microLabel={t(locale, 'domain.systems.micro')}
  title={t(locale, 'nav.gallery')}
  description={t(locale, 'gallery.subtitle')}
/>

<div class="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 sm:px-6">
  {#each gallery.sections as section (section.id)}
    <details class="panel-flat p-3" open={section.entries.length <= 24}>
      <summary class="flex cursor-pointer items-center justify-between gap-2 text-sm text-foam-100">
        <span class="truncate font-mono">{section.id}</span>
        <span class="shrink-0 font-num text-2xs text-foam-400">{section.entries.length} {t(locale, 'gallery.images')}</span>
      </summary>
      <div class="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
        {#each section.entries as entry (entry.path)}
          <figure class="overflow-hidden rounded border border-hull-700/50 bg-hull-900">
            <img
              class="aspect-square w-full object-contain"
              src={entry.path}
              alt={entry.name}
              loading="lazy"
              decoding="async"
              width={entry.width ?? undefined}
              height={entry.height ?? undefined}
            />
            <figcaption class="truncate px-1 py-0.5 text-[10px] text-foam-400">{entry.name}</figcaption>
          </figure>
        {/each}
      </div>
    </details>
  {/each}
</div>
