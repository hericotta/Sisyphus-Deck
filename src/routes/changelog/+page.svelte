<script lang="ts">
  import PageHeader from '#lib/components/PageHeader.svelte';
  import { t, type Locale, type TranslationKey } from '#lib/i18n';
  import { formatDay, numberFormat } from '#lib/format';
  import type { ChangeSection, Text } from '#lib/server/data-changelog';

  let { data } = $props();
  let locale: Locale = $derived(data.locale);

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
        </p>
        <h2 id={`${entry.id}-title`} class="mt-1 font-display text-lg leading-snug text-foam-100">{text(entry.title, locale)}</h2>
        <p class="mt-2 text-sm leading-6 text-foam-300">{text(entry.summary, locale)}</p>
        <dl class="mt-3 grid gap-1 text-sm">
          {#each entry.sections as section (section.key)}
            <div class="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-hull-700 pb-1">
              <dt class="text-foam-300">{t(locale, sectionKey[section.key])}</dt>
              <dd class="font-num text-foam-500">
                {numberFormat(locale, 0, 0).format(section.files)} · {size(section.bytes)}
              </dd>
            </div>
          {/each}
        </dl>
        <p class="mt-3 text-xs text-foam-500">{t(locale, 'changelog.source')}: <span class="font-num">{entry.source}</span></p>
      </article>
    </li>
  {/each}
</ol>
