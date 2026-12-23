<script lang="ts">
  import { onMount } from 'svelte';
  import { t, tf, type Locale, type TranslationKey } from '#lib/i18n';
  import { display, displayName, formatDay, formatNumber } from '#lib/format';
  import { navDomains } from '#lib/domain';
  import Icon from '#lib/components/Icon.svelte';
  import HomeProgress from '#lib/components/HomeProgress.svelte';
  import EntityPlaceholder from '#lib/components/EntityPlaceholder.svelte';
  import LinkTile from '#lib/components/LinkTile.svelte';
  import RarityStrip from '#lib/components/RarityStrip.svelte';
  import SiteMark from '#lib/components/SiteMark.svelte';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import GhostWord from '#lib/components/GhostWord.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { localDay, nextBirthdays } from '#lib/birthdays';
  import { cardSrcset } from '#lib/assets';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  const menuIds = ['crew', 'recruit', 'voyage', 'modes', 'cargo', 'comms', 'systems'];
  let menuDomains = $derived(navDomains.filter((domain) => menuIds.includes(domain.id)));

  const menuTitle: Record<string, TranslationKey> = {
    crew: 'home.menu.crew',
    recruit: 'home.menu.recruit',
    voyage: 'home.menu.voyage',
    modes: 'home.menu.modes',
    systems: 'home.menu.systems',
    comms: 'home.menu.comms',
    cargo: 'home.menu.cargo'
  };

  const menuDesc: Record<string, TranslationKey> = {
    crew: 'home.menu.crew.desc',
    recruit: 'home.menu.recruit.desc',
    voyage: 'home.menu.voyage.desc',
    modes: 'home.menu.modes.desc',
    systems: 'home.menu.systems.desc',
    comms: 'home.menu.comms.desc',
    cargo: 'home.menu.cargo.desc'
  };

  let heroStats = $derived([
    { href: '/characters', value: data.counts.characters, label: t(locale, 'characters.title') },
    { href: '/tidemarks', value: data.counts.tidemarks, label: t(locale, 'tidemarks.title') },
    { href: '/equipment', value: data.counts.equipmentSets, label: t(locale, 'equipment.tabSets') }
  ]);

  let brokenImages = $state<Record<string, boolean>>({});

  function markBroken(id: string | number) {
    brokenImages = { ...brokenImages, [id]: true };
  }

  let localToday = $state<string | null>(null);
  onMount(() => {
    localToday = localDay(new Date());
  });
  let birthdays = $derived(nextBirthdays<any>(data.birthdays, localToday ?? data.today, 6));
  const countdown = (days: number) => (days === 0 ? t(locale, 'home.birthdayToday') : tf(locale, days === 1 ? 'home.birthdayTomorrow' : 'home.birthdayIn', { n: days }));
</script>

<svelte:head>
  <title>{t(locale, 'site.title')} · {t(locale, 'site.subtitle')}</title>
</svelte:head>

<section class="zr-hero zr-enter p-[var(--hero-pad)] max-sm:pb-10">
  <!-- Backdrop of the official site: map contours, the huge word and a few sparkles. -->
  <div class="hero-backdrop" aria-hidden="true">
    <ContourLines />
    <GhostWord word="ZEROERA" className="hero-ghost" />
    <span class="hero-spark"></span>
    <span class="hero-spark"></span>
    <span class="hero-spark"></span>
    <span class="hero-spark"></span>
  </div>
  <div class="chart-grid pointer-events-none absolute inset-0" aria-hidden="true"></div>
  <div class="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-tide-500/50 to-transparent" aria-hidden="true"></div>

  <div class="relative grid gap-6 sm:grid-cols-[minmax(0,1fr)_11.5rem] sm:items-center">
  <div class="min-w-0">
    <div class="flex items-center gap-3">
      <span class="grid h-12 w-12 shrink-0 place-items-center rounded-sm border border-brass-500/40 bg-hull-950/60 text-foam-100">
        <SiteMark size={36} />
      </span>
      <div class="min-w-0">
        <p class="kicker truncate">{data.player?.name ? tf(locale, 'home.welcome', { name: data.player.name }) : t(locale, 'home.kicker')}</p>
        <p class="mt-0.5 truncate text-xs font-medium text-foam-500">
          {t(locale, 'site.title')} / {t(locale, 'site.subtitle')}
        </p>
      </div>
    </div>

    <h1 class="hero-title crosshair mt-4 w-fit max-w-3xl text-2xl text-foam-100 sm:text-3xl">{t(locale, 'home.title')}</h1>
    <p class="mt-2 max-w-2xl text-sm leading-6 text-foam-300">{t(locale, 'home.desc')}</p>

    <div class="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
      <a href="/characters" class="btn btn-primary h-10 shrink-0 whitespace-nowrap">{t(locale, 'home.setSail')}</a>
      <form action="/search" method="GET" class="relative w-full sm:max-w-sm" role="search" aria-label={t(locale, 'home.searchLabel')}>
        <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-foam-500">
          <Icon name="search" size={16} />
        </span>
        <input
          class="input h-10 pl-9 pr-3"
          name="q"
          placeholder={t(locale, 'search.placeholder')}
          aria-label={t(locale, 'search.title')}
          autocomplete="off"
        />
      </form>
    </div>
  </div>

  <!-- Official red ticket (login panel / reward ticket), recreated in CSS: the database at a glance. -->
  <div class="hero-ticket">
    <nav class="ticket ticket-red hero-ticket-card" aria-label={t(locale, 'site.subtitle')}>
      <span class="ticket-watermark" aria-hidden="true">ZEROERA</span>
      <p class="tape-label relative">{t(locale, 'site.title')}</p>
      {#each heroStats as stat, index (stat.href)}
        {#if index}<span class="ticket-perf" aria-hidden="true"></span>{/if}
        <a href={stat.href} class="hero-ticket-row">
          <span class="font-num text-[2rem] leading-none">{formatNumber(stat.value, locale)}</span>
          <span class="text-xs font-semibold uppercase tracking-wide text-white/85"><RubyText text={stat.label} /></span>
        </a>
      {/each}
    </nav>
  </div>
  </div>
</section>

<div class="mt-5">
  <div class="min-w-0 space-y-5">
    <section aria-labelledby="home-news">
      <h2 id="home-news" class="sr-only">{t(locale, 'news.latest')}</h2>
      <ul class="grid gap-2.5 sm:grid-cols-2">
        {#each data.updates as update (update.kind)}
          <li>
            <a href={`/${update.kind}#${update.id}`} class="panel-flat news-card group flex h-full items-center gap-3 px-3.5 py-3 transition-colors hover:border-crimson-400">
              <span class="min-w-0 flex-1">
                <span class="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span class="news-tag"><RubyText text={t(locale, update.kind === 'devlog' ? 'nav.devlog' : 'nav.announcements')} /></span>
                  <time datetime={update.date} class="text-2xs text-foam-400">{formatDay(update.date, locale)}</time>
                </span>
                <span class="mt-1.5 block text-sm font-semibold leading-5 text-foam-100 transition-colors group-hover:text-crimson-300"><RubyText text={display(update.title, locale).text} /></span>
              </span>
              <Icon name="arrow-right" size={13} className="shrink-0 text-foam-500" />
            </a>
          </li>
        {/each}
      </ul>
    </section>

    <section aria-labelledby="home-menu">
      <div class="mb-3 flex items-center justify-between gap-2">
        <h2 id="home-menu" class="section-title">{t(locale, 'home.menu')}</h2>
      </div>
      <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {#each menuDomains as domain, index (domain.id)}
          <a href={domain.href} class="menu-tile group max-sm:last-of-type:col-span-2">
            <span class="flex items-center gap-2">
              <span
                class="grid h-10 w-10 shrink-0 place-items-center border border-hull-600/70 bg-hull-950/60 text-brass-400"
                style="clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)"
              >
                <Icon name={domain.icon} size={18} />
              </span>
              <span class="numeral ml-auto" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <Icon
                name="arrow-right"
                size={14}
                className="shrink-0 text-foam-500 transition-[transform,color] duration-[var(--duration-fast)] group-hover:translate-x-0.5 group-hover:text-tide-300"
              />
            </span>
            <span class="mt-3 block min-w-0">
              <span class="block font-display text-sm text-foam-100"><RubyText text={t(locale, menuTitle[domain.id])} /></span>
              <span class="mt-1 text-xs leading-5 text-foam-400 sm:line-clamp-2"><RubyText text={t(locale, menuDesc[domain.id])} /></span>
            </span>
          </a>
        {/each}
        <!-- fills the rest of the last row -->
        <HomeProgress {...data.progress} {locale} className="col-span-2" />
      </div>
    </section>

    <section aria-labelledby="home-birthdays">
      <div class="mb-3 flex items-center justify-between gap-2">
        <h2 id="home-birthdays" class="section-title">{t(locale, 'home.birthdays')}</h2>
        <a href="/phone#ph-heroes" class="inline-flex items-center gap-1 text-xs text-brass-400 transition-colors hover:text-crimson-300">
          {t(locale, 'home.birthdayGifts')}
          <Icon name="arrow-right" size={12} />
        </a>
      </div>
      <!-- one column on phones: the next three are enough there -->
      <ul class="grid gap-2.5 max-sm:[&>li:nth-child(n+4)]:hidden sm:grid-cols-2 lg:grid-cols-3">
        {#each birthdays as person (person.id)}
          <li><LinkTile href={person.path} title={displayName(person, locale).text ?? ''} subtitle={`${person.date} · ${countdown(person.days)}`} src={person.src} icon="users" rarity={person.rareLevel} /></li>
        {/each}
      </ul>
    </section>

    {#each [{ id: 'home-crew', title: t(locale, 'home.featuredCharacters'), href: '/characters', items: data.characters, icon: 'users' }, { id: 'home-tidemarks', title: t(locale, 'home.featuredTidemarks'), href: '/tidemarks', items: data.tidemarks, icon: 'layers' }] as strip (strip.id)}
    {#if strip.items.length}
    <section aria-labelledby={strip.id}>
      <div class="mb-3 flex items-center justify-between gap-2">
        <h2 id={strip.id} class="section-title"><RubyText text={strip.title} /></h2>
        <a href={strip.href} class="inline-flex items-center gap-1 text-xs text-brass-400 transition-colors hover:text-crimson-300">
          {t(locale, 'common.viewAll')}
          <Icon name="arrow-right" size={12} />
        </a>
      </div>
      <ul class="-mx-1 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-1 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-6">
        {#each strip.items as entry (entry.id)}
          {@const name = displayName(entry, locale)}
          {@const rarity = Math.min(Math.max(Number(entry.rareLevel) || 1, 1), 6)}
          {@const image = brokenImages[`${strip.id}-${entry.id}`] ? null : entry.image}
          <li class="w-[9.5rem] shrink-0 snap-start sm:w-auto">
            <a
              href={entry.path}
              class="card-frame group block h-full"
              style={`border-color: color-mix(in oklab, var(--color-rarity-${rarity}) 45%, transparent)`}
            >
              <span class="relative block aspect-[3/4] overflow-hidden border-b border-hull-600/50 bg-hull-950/70">
                {#if image}
                  <img
                    src={image}
                    srcset={cardSrcset(image)}
                    sizes="(min-width: 1280px) 9vw, (min-width: 768px) 14vw, 30vw"
                    alt={name.text ?? ''}
                    width="600"
                    height="800"
                    loading="lazy"
                    decoding="async"
                    class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none"
                    onerror={() => markBroken(`${strip.id}-${entry.id}`)}
                  />
                {:else}
                  <EntityPlaceholder category={strip.id === 'home-crew' ? 'character' : 'tidemark'} label={name.text ?? ''} />
                {/if}
              </span>
              <span class="block p-2.5">
                <span class="line-clamp-3 text-sm font-medium leading-5 text-foam-100 transition-colors group-hover:text-crimson-300" translate="no">
                  {name.text ?? t(locale, 'common.unknown')}
                </span>
              </span>
              <RarityStrip levels={entry.rareLevel} />
            </a>
          </li>
        {/each}
      </ul>
    </section>
    {/if}
    {/each}
  </div>
</div>
