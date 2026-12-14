<script lang="ts">
  import { t, type Locale, type TranslationKey } from '#lib/i18n';
  import { formatNumber } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import { domains, type DomainLink } from '#lib/domain';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);

  // Cards come from the nav config (src/lib/domain.ts), so a new mode or system
  // page appears here as soon as it is linked in the menu.
  const DESC: Record<string, TranslationKey> = {
    '/abyss': 'features.abyss',
    '/deck-battle': 'features.deck',
    '/life': 'features.life',
    '/tasks': 'features.tasks',
    '/achievements': 'features.achievements',
    '/gacha': 'features.gacha',
    '/stages': 'features.stages',
    '/recipes': 'features.recipes'
  };
  const COUNT: Record<string, string> = {
    '/abyss': 'abyss',
    '/deck-battle': 'deck',
    '/life': 'life',
    '/tasks': 'tasks',
    '/achievements': 'achievements',
    '/gacha': 'gacha'
  };
  const linksOf = (id: string) => (domains.find((d) => d.id === id)?.links ?? []).filter((link) => link.href !== '/features');
  const GROUPS: { title: TranslationKey; links: DomainLink[] }[] = [
    { title: 'features.groupModes', links: linksOf('modes') },
    { title: 'features.groupSystems', links: linksOf('systems') },
    {
      title: 'features.groupOther',
      links: [
        { href: '/stages', labelKey: 'nav.stages', icon: 'map' },
        { href: '/recipes', labelKey: 'nav.recipes', icon: 'flask' }
      ]
    }
  ];
  const PENDING: TranslationKey[] = ['features.tdgame', 'features.resdungeon'];
</script>

<svelte:head><title>{t(locale, 'features.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader domain="modes" microLabel={t(locale, 'domain.modes.micro')} title={t(locale, 'features.title')} description={t(locale, 'features.subtitle')} />

<div class="space-y-6">
  {#each GROUPS as group (group.title)}
    <section>
      <h2 class="section-title mb-3">{t(locale, group.title)}</h2>
      <ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {#each group.links as card (card.href)}
          {@const count = COUNT[card.href] ? data.counts?.[COUNT[card.href]] : null}
          <li>
            <a href={card.href} class="panel group flex h-full flex-col p-4 hover:border-brass-500/50">
              <span class="flex items-center gap-2">
                <Icon name={card.icon} size={18} className="text-brass-300" />
                <span class="font-display text-base text-foam-100 group-hover:text-brass-300">{t(locale, card.labelKey)}</span>
                {#if count}<span class="chip ml-auto text-2xs">{formatNumber(count, locale)}</span>{/if}
              </span>
              {#if DESC[card.href]}<span class="mt-2 text-sm leading-6 text-foam-400">{t(locale, DESC[card.href])}</span>{/if}
              <span class="mt-auto flex items-center gap-1 pt-3 text-xs text-brass-300">{t(locale, 'features.open')}<Icon name="arrow-right" size={14} /></span>
            </a>
          </li>
        {/each}
      </ul>
    </section>
  {/each}
</div>

<section class="panel mt-6 p-4 sm:p-5">
  <h2 class="font-display text-lg text-foam-100">{t(locale, 'features.pending')}</h2>
  <p class="mt-1 text-xs text-foam-500">{t(locale, 'features.pendingNote')}</p>
  <ul class="mt-3 space-y-1.5 text-sm text-foam-300">
    {#each PENDING as key (key)}
      <li class="flex items-start gap-2"><Icon name="clock" size={14} className="mt-1 shrink-0 text-foam-500" />{t(locale, key)}</li>
    {/each}
  </ul>
</section>
