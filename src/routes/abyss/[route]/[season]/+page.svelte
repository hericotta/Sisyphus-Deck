<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { SEASON_STATUS_KEY, SEASON_STATUS_TONE, seasonStatus, seasonWindow } from '#lib/abyss';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import DetailBreadcrumb from '#lib/components/DetailBreadcrumb.svelte';
  import AbyssTower from '#lib/components/AbyssTower.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let season = $derived(data.season);
  const text = (value: any) => display(value, locale).text;
  let routeName = $derived(text(data.route.name) ?? t(locale, 'nav.abyss'));
  let title = $derived(tf(locale, 'abyss.season', { n: season.no }) + (text(season.name) ? ` · ${text(season.name)}` : ''));
  let status = $derived(seasonStatus(season));
  let span = $derived(seasonWindow(season, locale));
</script>

<svelte:head><title>{title} · {routeName}</title></svelte:head>

<DetailBreadcrumb items={[{ label: t(locale, 'nav.abyss'), href: '/abyss' }, { label: routeName, href: data.route.path }, { label: title }]} />
<PageHeader domain={data.route.kind === 'permanent' ? 'voyage' : 'modes'} microLabel={routeName} {title} description={text(season.description) ?? ''}>
  <div class="mt-2 flex flex-wrap items-center gap-2 text-xs">
    {#if status}<span class="chip {SEASON_STATUS_TONE[status]}"><RubyText text={t(locale, SEASON_STATUS_KEY[status])} /></span>{/if}
    {#if span}<span class="text-foam-400"><RubyText text={span} /></span>{/if}
  </div>
</PageHeader>

<section class="panel p-4 sm:p-5"><AbyssTower tower={season} {locale} /></section>

{#if data.older || data.newer}
  <nav class="mt-5 flex flex-wrap justify-between gap-2" aria-label={t(locale, 'abyss.seasons')}>
    {#if data.older}
      <a href={data.older.path} class="btn btn-ghost h-8 text-xs"><Icon name="arrow-left" size={13} />{t(locale, 'abyss.prevSeason')} · {tf(locale, 'abyss.season', { n: data.older.no })}</a>
    {:else}<span></span>{/if}
    {#if data.newer}
      <a href={data.newer.path} class="btn btn-ghost h-8 text-xs">{t(locale, 'abyss.nextSeason')} · {tf(locale, 'abyss.season', { n: data.newer.no })}<Icon name="arrow-right" size={13} /></a>
    {/if}
  </nav>
{/if}
