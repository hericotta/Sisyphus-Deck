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

  // "Shield school: Shields at the start and more of them": the name, then what it is about.
  const splitCourse = (line: string) => {
    const at = line.search(/[:：]/);
    const rest = line.slice(at + 1).trim();
    return at < 0 ? [line, ''] : [line.slice(0, at), rest.charAt(0).toLocaleUpperCase(locale) + rest.slice(1)];
  };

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

{#if route.rules?.length}
  <section class="mb-6" aria-labelledby="abyss-rules">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 id="abyss-rules" class="section-title">{t(locale, 'abyss.rules')}</h2>
      <a href="/abyss#abyss-upgrades" class="btn btn-ghost h-8 text-xs">{t(locale, 'abyss.allUpgrades')}<Icon name="arrow-right" size={13} /></a>
    </div>
    <dl class="grid gap-2 md:grid-cols-2">
      {#each route.rules as rule, index (index)}
        <div class="tile">
          <dt class="font-medium text-foam-100"><RubyText text={text(rule.title)} /></dt>
          <dd class="mt-1 text-sm leading-6 text-foam-400"><RubyText text={text(rule.text)} /></dd>
        </div>
      {/each}
    </dl>
    {#if route.tower}<p class="mt-2 text-xs leading-5 text-foam-500"><RubyText text={t(locale, 'abyss.rulesNote')} /></p>{/if}
  </section>
{/if}

{#if route.courses?.length}
  <section class="mb-6" aria-labelledby="abyss-courses">
    <h2 id="abyss-courses" class="section-title mb-2">{t(locale, 'abyss.courses')}</h2>
    <p class="mb-3 max-w-3xl text-sm leading-6 text-foam-400"><RubyText text={t(locale, 'abyss.coursesNote')} /></p>
    <ul class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {#each route.courses as course, index (index)}
        {@const [name, rest] = splitCourse(text(course) ?? '')}
        <li class="tile text-sm leading-6 text-foam-400"><span class="font-medium text-foam-100"><RubyText text={name} /></span>{#if rest}<br /><RubyText text={rest} />{/if}</li>
      {/each}
    </ul>
  </section>
{/if}

{#if route.supplies?.length}
  <section class="mb-6" aria-labelledby="abyss-supplies">
    <h2 id="abyss-supplies" class="section-title mb-2">{t(locale, 'abyss.supplies')}</h2>
    <p class="mb-3 max-w-3xl text-sm leading-6 text-foam-400"><RubyText text={t(locale, 'abyss.suppliesNote')} /></p>
    <div class="grid items-start gap-3 lg:grid-cols-3">
      {#each route.supplies as group, index (index)}
        <section class="panel p-4">
          <h3 class="font-display text-base text-brass-300"><RubyText text={text(group.name)} /></h3>
          <dl class="mt-2 space-y-2.5">
            {#each group.options as option, at (at)}
              <div>
                <dt class="text-sm font-medium text-foam-100"><RubyText text={text(option.name)} /></dt>
                <dd class="text-xs leading-5 text-foam-400"><RubyText text={text(option.effect)} /></dd>
              </div>
            {/each}
          </dl>
        </section>
      {/each}
    </div>
  </section>
{/if}

{#if route.kind === 'permanent'}
  {#if route.tower}
    <section class="panel p-4 sm:p-5"><AbyssTower tower={route.tower} {locale} /></section>
  {:else}
    <EmptyState icon="abyss" title={t(locale, 'abyss.notOpen')} />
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
      <EmptyState icon="abyss" title={t(locale, 'abyss.notOpen')} message={t(locale, 'abyss.noSeasons')} />
    {/if}
  </section>
{/if}
