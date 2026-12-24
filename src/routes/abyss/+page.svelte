<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import AbyssSeasonCard from '#lib/components/AbyssSeasonCard.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { r2Src } from '#lib/assets';
  import { seasonStatus } from '#lib/abyss';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let pageTitle = $derived(display(data.title, locale).text ?? t(locale, 'nav.abyss'));
  const text = (value: any) => display(value, locale).text;
</script>

<svelte:head><title>{pageTitle} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="voyage" microLabel={t(locale, 'domain.voyage.micro')} title={pageTitle} description={t(locale, 'abyss.subtitle')} />

<p class="mb-4 inline-flex items-center gap-1.5 rounded-md border border-hull-600/70 px-3 py-1.5 text-sm text-foam-300"><Icon name="lock" size={14} className="text-brass-300" /><RubyText text={t(locale, 'abyss.unlockLevel')} /></p>

<h2 class="section-title mb-3">{t(locale, 'abyss.routes')}</h2>
<div class="grid gap-4 lg:grid-cols-2">
  {#each data.routes as route, index (route.id)}
    <article class="panel map-card flex flex-col p-4 sm:p-5">
      <ContourLines />
      {#if r2Src(route.artSrc)}<img class="card-scene" src={r2Src(route.artSrc)} alt="" width="1600" height="670" loading="lazy" decoding="async" />{/if}
      <div class="numbered-head">
        <p class="mb-1 leading-none">{#if route.typeLabel}<span class="news-tag"><RubyText text={text(route.typeLabel)} /></span>{/if}</p>
        <h3 class="flex items-center gap-2 font-display text-lg text-foam-100">
          <Icon name={route.kind === 'seasonal' ? 'activity' : 'skull'} size={18} className="shrink-0 text-brass-300" />
          <a href={route.path} class="hover:text-crimson-300"><RubyText text={text(route.name)} /></a>
        </h3>
        <span class="numeral" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      </div>
      {#if text(route.description)}<p class="mt-1.5 text-sm text-foam-300"><RubyText text={text(route.description)} /></p>{/if}
      {#if text(route.detail)}<p class="mt-2 text-xs leading-5 text-foam-500"><RubyText text={text(route.detail)} /></p>{/if}

      <div class="mt-auto pt-4">
        {#if route.kind === 'seasonal'}
          {#if route.featured}
            <p class="mb-1.5 text-2xs font-semibold uppercase tracking-wide text-foam-500"><RubyText text={t(locale, seasonStatus(route.featured) === 'live' ? 'abyss.current' : 'abyss.latest')} /></p>
            <AbyssSeasonCard season={route.featured} {locale} />
          {:else}
            <p class="rounded-md border border-dashed border-hull-600/70 px-3 py-2 text-xs text-foam-500">{t(locale, 'abyss.notOpen')}</p>
          {/if}
        {/if}
        <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs text-foam-500">
            {route.kind === 'seasonal' ? tf(locale, 'abyss.seasonCount', { n: route.seasonCount }) : tf(locale, 'abyss.stageCount', { n: route.stageCount })}
          </span>
          <a href={route.path} class="btn btn-ghost h-8 text-xs">{t(locale, 'abyss.openRoute')}<Icon name="arrow-right" size={13} /></a>
        </div>
      </div>
    </article>
  {/each}
</div>
