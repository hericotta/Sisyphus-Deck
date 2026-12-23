<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import DetailBreadcrumb from '#lib/components/DetailBreadcrumb.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import AbyssTower from '#lib/components/AbyssTower.svelte';
  import AbyssSeasonCard from '#lib/components/AbyssSeasonCard.svelte';
  import ShowMore from '#lib/components/ShowMore.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let route = $derived(data.route);
  const text = (value: any) => display(value, locale).text;
  let title = $derived(text(route.name) ?? t(locale, 'nav.abyss'));

  // Seasons pile up over time: newest first, older ones behind "show all".
  const LIMIT = 12;
  let allSeasons = $state(false);
  let seasons: any[] = $derived(allSeasons ? route.seasons : route.seasons.slice(0, LIMIT));
</script>

<svelte:head><title>{title} · {t(locale, 'nav.abyss')}</title></svelte:head>

<DetailBreadcrumb items={[{ label: t(locale, 'nav.abyss'), href: '/abyss' }, { label: title }]} />
<PageHeader domain={route.kind === 'permanent' ? 'voyage' : 'modes'} microLabel={text(route.typeLabel) ?? t(locale, 'nav.abyss')} {title} description={text(route.description) ?? ''} />

{#if text(route.detail)}<p class="mb-5 max-w-3xl text-sm leading-6 text-foam-400"><RubyText text={text(route.detail)} /></p>{/if}
<p class="mb-5 inline-flex items-center gap-1.5 rounded-md border border-hull-600/70 px-3 py-1.5 text-sm text-foam-300"><Icon name="lock" size={14} className="text-brass-300" /><RubyText text={t(locale, 'abyss.unlockLevel')} /></p>

{#if route.kind === 'permanent'}
  {#if route.tower}
    <section class="panel p-4 sm:p-5"><AbyssTower tower={route.tower} {locale} /></section>
  {:else}
    <EmptyState icon="skull" title={t(locale, 'abyss.notOpen')} />
  {/if}
{:else}
  <section aria-labelledby="abyss-seasons">
    <div class="mb-3 flex items-baseline justify-between gap-2">
      <h2 id="abyss-seasons" class="section-title">{t(locale, 'abyss.seasons')}</h2>
      {#if route.seasons.length}<span class="text-xs text-foam-500">{tf(locale, 'abyss.seasonCount', { n: route.seasons.length })}</span>{/if}
    </div>
    {#if route.seasons.length}
      <ul class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
        {#each seasons as season (season.id)}<li><AbyssSeasonCard {season} {locale} /></li>{/each}
      </ul>
      <ShowMore bind:expanded={allSeasons} total={route.seasons.length} limit={LIMIT} {locale} />
    {:else}
      <EmptyState icon="activity" title={t(locale, 'abyss.notOpen')} message={t(locale, 'abyss.noSeasons')} />
    {/if}
  </section>
{/if}
