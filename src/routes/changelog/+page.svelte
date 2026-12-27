<script lang="ts">
  import PageHeader from '#lib/components/PageHeader.svelte';
  import { t, type Locale, type TranslationKey } from '#lib/i18n';
  import { formatDay, numberFormat } from '#lib/format';
  import type { ChangeEntry, ChangeSection, Text } from '#lib/server/data-changelog';

  let { data } = $props();
  let locale: Locale = $derived(data.locale);

  /** The part the reader narrowed the page to, or all of them. */
  let active = $state<ChangeSection['key'] | 'all'>('all');

  /** The text in the active language; English when that language has none. */
  function text(words: Text, locale: Locale): string {
    return (words as Record<string, string | undefined>)[locale] ?? words.en;
  }

  // Literal keys, so the message catalogues can be checked at compile time.
  const sectionKey: Record<ChangeSection['key'], TranslationKey> = {
    textmaps: 'changelog.section.textmaps',
    'game-tables': 'changelog.section.game-tables',
    assets: 'changelog.section.assets',
    'deep-recovered': 'changelog.section.deep-recovered',
    'raw-apk': 'changelog.section.raw-apk',
    other: 'changelog.section.other'
  };

  /** Bytes as a reader measures files: GB, MB, KB or B, in the locale's digits. */
  function size(bytes: number): string {
    const units: [number, string][] = [[1e9, 'GB'], [1e6, 'MB'], [1e3, 'KB']];
    const [div, unit] = units.find(([d]) => bytes >= d) ?? [1, 'B'];
    return `${numberFormat(locale, div === 1 ? 0 : 1, div === 1 ? 0 : 2).format(bytes / div)} ${unit}`;
  }

  const totalBytes = (entry: ChangeEntry): number => entry.sections.reduce((sum, section) => sum + section.bytes, 0);

  /** The part's share of the entry, as a width for its bar. */
  function share(entry: ChangeEntry, section: ChangeSection): string {
    return `${((section.bytes / totalBytes(entry)) * 100).toFixed(1)}%`;
  }
</script>

<svelte:head>
  <title>{t(locale, 'changelog.title')} · {t(locale, 'site.title')}</title>
</svelte:head>

<PageHeader
  domain="news"
  microLabel={t(locale, 'domain.news.micro')}
  title={t(locale, 'changelog.title')}
  description={t(locale, 'changelog.subtitle')}
/>

<ol class="updates">
  {#each data.entries as entry (entry.id)}
    <li>
      <article id={entry.id} class="anchor-target panel-flat news-card p-4 sm:p-5" aria-labelledby={`${entry.id}-title`}>
        <p class="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span class="news-tag">{t(locale, 'changelog.title')}</span>
          <time datetime={entry.date} class="font-num text-sm text-crimson-300">{formatDay(entry.date, locale)}</time>
          <span class="font-num text-sm text-foam-300">v{entry.version}</span>
          {#if entry.build}
            <span class="font-num text-xs text-foam-500">{entry.build}</span>
          {/if}
        </p>
        <h2 id={`${entry.id}-title`} class="mt-1 font-display text-lg leading-snug text-foam-100">{text(entry.title, locale)}</h2>
        <p class="mt-2 text-sm leading-6 text-foam-300">{text(entry.summary, locale)}</p>

        {#if entry.notes?.length}
          <ul class="mt-2 grid list-disc gap-1 pl-5 text-sm leading-6 text-foam-300">
            {#each entry.notes as note}
              <li>{text(note, locale)}</li>
            {/each}
          </ul>
        {/if}

        <div class="mt-4 flex flex-wrap gap-1.5" role="group" aria-label={t(locale, 'changelog.title')}>
          <button
            type="button"
            class="tab-link text-xs"
            aria-current={active === 'all' ? 'page' : undefined}
            onclick={() => (active = 'all')}
          >
            {t(locale, 'changelog.filterAll')}
          </button>
          {#each entry.sections as section (section.key)}
            <button
              type="button"
              class="tab-link text-xs"
              aria-current={active === section.key ? 'page' : undefined}
              onclick={() => (active = active === section.key ? 'all' : section.key)}
            >
              {t(locale, sectionKey[section.key])}
            </button>
          {/each}
        </div>

        <ul class="mt-3 grid gap-2">
          {#each entry.sections.filter((section) => active === 'all' || section.key === active) as section (section.key)}
            <li class="rounded-sm border border-hull-700 p-3">
              <div class="flex flex-wrap items-baseline justify-between gap-x-4">
                <span class="text-sm font-semibold text-foam-200">{t(locale, sectionKey[section.key])}</span>
                <span class="font-num text-sm text-foam-500">
                  {numberFormat(locale, 0, 0).format(section.files)} · {size(section.bytes)}
                </span>
              </div>
              <div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-hull-800" aria-hidden="true">
                <div class="h-full rounded-full bg-crimson-500" style:width={share(entry, section)}></div>
              </div>
              {#if section.examples?.length}
                <details class="mt-2 text-xs text-foam-500">
                  <summary class="cursor-pointer">{t(locale, 'changelog.largest')}</summary>
                  <ul class="mt-1 grid gap-0.5">
                    {#each section.examples as example (example.path)}
                      <li class="flex justify-between gap-3">
                        <span class="break-all font-num">{example.path}</span>
                        <span class="shrink-0 font-num">{size(example.size)}</span>
                      </li>
                    {/each}
                  </ul>
                </details>
              {/if}
            </li>
          {/each}
        </ul>

        <p class="mt-3 text-xs text-foam-500">{t(locale, 'changelog.source')}: <span class="font-num">{entry.source}</span></p>
      </article>
    </li>
  {/each}
</ol>
