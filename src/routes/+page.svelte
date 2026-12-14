<script lang="ts">
  import { t, type Locale, type TranslationKey } from '#lib/i18n';
  import { displayName } from '#lib/format';
  import { resolveAssetUrl } from '#lib/assets';
  import { domains } from '#lib/domain';
  import Icon from '#lib/components/Icon.svelte';
  import EntityPlaceholder from '#lib/components/EntityPlaceholder.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  const menuIds = ['crew', 'voyage', 'comms', 'cargo', 'codex'];
  let menuDomains = $derived(domains.filter((domain) => menuIds.includes(domain.id)));
  let dock = $derived(domains.find((domain) => domain.id === 'dock') ?? domains[0]);

  const menuTitle: Record<string, TranslationKey> = {
    crew: 'home.menu.crew',
    voyage: 'home.menu.voyage',
    comms: 'home.menu.comms',
    cargo: 'home.menu.cargo',
    codex: 'home.menu.codex'
  };

  const menuDesc: Record<string, TranslationKey> = {
    crew: 'home.menu.crew.desc',
    voyage: 'home.menu.voyage.desc',
    comms: 'home.menu.comms.desc',
    cargo: 'home.menu.cargo.desc',
    codex: 'home.menu.codex.desc'
  };

  let brokenImages = $state<Record<string, boolean>>({});

  function crewImage(character: any): string | null {
    if (brokenImages[character.id]) return null;
    const src = character.assets?.staticSrc ?? character.assets?.animatedSrc;
    if (!src) return null;
    return resolveAssetUrl({
      category: 'characters/splash',
      filename: src.split('/').at(-1) ?? null,
      localUrl: src
    }).url;
  }

  function markBroken(id: string | number) {
    brokenImages = { ...brokenImages, [id]: true };
  }

  function secondaryName(name: any, primary: string | null): { text: string; lang: string } | null {
    if (!name) return null;
    const order = locale === 'en' ? ['zh', 'vi'] : ['en', 'zh'];
    for (const key of order) {
      const value = name[key];
      if (value && value.trim() && value !== primary) {
        return { text: value, lang: key === 'zh' ? 'zh-Hans' : key };
      }
    }
    return null;
  }

</script>

<svelte:head>
  <title>{t(locale, 'home.title')} · {t(locale, 'site.subtitle')}</title>
</svelte:head>

<section class="zr-hero zr-enter p-[var(--hero-pad)]">
  <div class="chart-grid pointer-events-none absolute inset-0" aria-hidden="true"></div>
  <div class="sonar-rings pointer-events-none absolute inset-0" aria-hidden="true"></div>
  <div class="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-tide-500/50 to-transparent" aria-hidden="true"></div>

  <div class="relative">
    <div class="flex items-center gap-3">
      <span class="grid h-12 w-12 shrink-0 place-items-center rounded-sm border border-brass-500/40 bg-hull-950/60">
        <svg viewBox="0 0 32 32" class="h-8 w-8" aria-hidden="true">
          <path d="M6 22c4-1 6.5-4 10-4s6 3 10 4v4H6z" fill="url(#bridgeCrestTide)" />
          <path d="M10 10c2 2 3.5 3.5 6 3.5S20 12 22 10" fill="none" stroke="#e8bc68" stroke-width="2" stroke-linecap="round" />
          <defs>
            <linearGradient id="bridgeCrestTide" x1="0" x2="1">
              <stop stop-color="#ff5a74" />
              <stop offset="1" stop-color="#c41d3b" />
            </linearGradient>
          </defs>
        </svg>
      </span>
      <div class="min-w-0">
        <p class="kicker">{t(locale, 'home.kicker')}</p>
        <p class="mt-0.5 truncate font-mono text-2xs uppercase tracking-[var(--tracking-label)] text-foam-500">
          {t(locale, 'site.title')} / {t(locale, 'site.subtitle')}
        </p>
      </div>
    </div>

    <h1 class="mt-4 max-w-3xl text-2xl text-foam-100 sm:text-3xl">{t(locale, 'home.title')}</h1>
    <p class="mt-2 max-w-2xl text-sm leading-6 text-foam-300">{t(locale, 'home.desc')}</p>

    <div class="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
      <a href="/characters" class="btn btn-primary h-10 justify-between">
        {t(locale, 'home.setSail')}
        <Icon name="arrow-right" size={15} />
      </a>
      <form action="/search" method="GET" class="relative w-full sm:max-w-sm" role="search">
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
</section>

<div class="mt-5">
  <div class="min-w-0 space-y-5">
    <section aria-labelledby="home-menu">
      <div class="mb-3 flex items-center justify-between gap-2">
        <h2 id="home-menu" class="section-title">{t(locale, 'home.menu')}</h2>
      </div>
      <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {#each menuDomains as domain (domain.id)}
          <a href={domain.href} class="menu-tile group">
            <span class="flex items-start justify-between gap-2">
              <span
                class="grid h-10 w-10 place-items-center border border-hull-600/70 bg-hull-950/60 text-brass-400"
                style="clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)"
              >
                <Icon name={domain.icon} size={18} />
              </span>
              <Icon
                name="arrow-right"
                size={14}
                className="mt-1 text-foam-500 transition-[transform,color] duration-[var(--duration-fast)] group-hover:translate-x-0.5 group-hover:text-tide-300"
              />
            </span>
            <span class="mt-3 block min-w-0">
              <span class="block font-display text-sm text-foam-100">{t(locale, menuTitle[domain.id])}</span>
              <span class="mt-1 line-clamp-2 text-xs leading-5 text-foam-400">{t(locale, menuDesc[domain.id])}</span>
            </span>
          </a>
        {/each}
      </div>
      <a
        href={dock.href}
        class="mt-2 inline-flex items-center gap-2 font-mono text-2xs uppercase tracking-[var(--tracking-label)] text-foam-500 transition-colors duration-[var(--duration-fast)] hover:text-brass-300"
      >
        <Icon name="settings" size={13} />
        {t(locale, 'home.menu.dock')}
        <Icon name="arrow-right" size={12} />
      </a>
    </section>

    <section aria-labelledby="home-crew">
      <div class="mb-3 flex items-center justify-between gap-2">
        <h2 id="home-crew" class="section-title">{t(locale, 'home.featuredCharacters')}</h2>
        <a href="/characters" class="inline-flex items-center gap-1 text-xs text-brass-400 transition-colors hover:text-brass-300">
          {t(locale, 'common.viewAll')}
          <Icon name="arrow-right" size={12} />
        </a>
      </div>
      {#if data.characters.length}
        <ul class="-mx-1 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-1 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-6">
          {#each data.characters as character (character.id)}
            {@const name = displayName(character, locale)}
            {@const secondary = secondaryName(character.name, name.text)}
            {@const rarity = Math.min(Math.max(Number(character.rareLevel) || 1, 1), 6)}
            {@const image = crewImage(character)}
            <li class="w-[9.5rem] shrink-0 snap-start sm:w-auto">
              <a
                href={character.path}
                class="card-frame group block h-full"
                style={`border-color: color-mix(in oklab, var(--color-rarity-${rarity}) 45%, transparent)`}
              >
                <span class="card-gem">{character.rareLevel ?? '—'}★</span>
                <span class="relative block aspect-[3/4] overflow-hidden border-b border-hull-600/50 bg-hull-950/70">
                  {#if image}
                    <img
                      src={image}
                      alt={name.text ?? ''}
                      width="480"
                      height="640"
                      loading="lazy"
                      decoding="async"
                      class="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none"
                      onerror={() => markBroken(character.id)}
                    />
                  {:else}
                    <EntityPlaceholder
                      category="character"
                      label={name.text ?? ''}
                      className="h-full w-full rounded-none border-0"
                    />
                  {/if}
                </span>
                <span class="block p-2.5">
                  <span class="block truncate text-sm font-medium text-foam-100 transition-colors group-hover:text-crimson-300" translate="no">
                    {name.text ?? t(locale, 'common.unknown')}
                  </span>
                  {#if secondary}
                    <span class="mt-0.5 block truncate text-2xs text-foam-500" lang={secondary.lang} translate="no">
                      {secondary.text}
                    </span>
                  {/if}
                  {#if name.fallback}
                    <span class="chip chip-missing mt-1.5 px-1 py-0 text-[9px]">{t(locale, 'common.original')}</span>
                  {/if}
                </span>
              </a>
            </li>
          {/each}
        </ul>
      {:else}
        <EmptyState icon="users" title={t(locale, 'characters.title')} message={t(locale, 'search.try')} />
      {/if}
    </section>
  </div>
</div>
