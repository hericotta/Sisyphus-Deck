<script lang="ts">
  import { t, type Locale, type TranslationKey } from '#lib/i18n';
  import { formatNumber } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);

  const CARDS: { href: string; label: TranslationKey; desc: TranslationKey; icon: string; count?: string }[] = [
    { href: '/abyss', label: 'nav.abyss', desc: 'features.abyss', icon: 'skull', count: 'abyss' },
    { href: '/deck-battle', label: 'nav.deckBattle', desc: 'features.deck', icon: 'shield', count: 'deck' },
    { href: '/life', label: 'nav.life', desc: 'features.life', icon: 'home', count: 'life' },
    { href: '/stages', label: 'nav.stages', desc: 'features.stages', icon: 'map' },
    { href: '/tasks', label: 'nav.tasks', desc: 'features.tasks', icon: 'list-check', count: 'tasks' },
    { href: '/achievements', label: 'nav.achievements', desc: 'features.achievements', icon: 'trophy', count: 'achievements' },
    { href: '/gacha', label: 'nav.gacha', desc: 'features.gacha', icon: 'star', count: 'gacha' },
    { href: '/recipes', label: 'nav.recipes', desc: 'features.recipes', icon: 'flask' }
  ];
  const PENDING: TranslationKey[] = ['features.tdgame', 'features.resdungeon'];
</script>

<svelte:head><title>{t(locale, 'features.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader domain="systems" microLabel={t(locale, 'domain.systems.micro')} title={t(locale, 'features.title')} description={t(locale, 'features.subtitle')} />

<ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
  {#each CARDS as card (card.href)}
    <li>
      <a href={card.href} class="panel group flex h-full flex-col p-4 hover:border-brass-500/50">
        <span class="flex items-center gap-2">
          <Icon name={card.icon} size={18} className="text-brass-300" />
          <span class="font-display text-base text-foam-100 group-hover:text-brass-300">{t(locale, card.label)}</span>
          {#if card.count && data.counts?.[card.count]}<span class="chip ml-auto text-2xs">{formatNumber(data.counts[card.count], locale)}</span>{/if}
        </span>
        <span class="mt-2 text-sm leading-6 text-foam-400">{t(locale, card.desc)}</span>
        <span class="mt-auto flex items-center gap-1 pt-3 text-xs text-brass-300">{t(locale, 'features.open')}<Icon name="arrow-right" size={14} /></span>
      </a>
    </li>
  {/each}
</ul>

<section class="panel mt-6 p-4 sm:p-5">
  <h2 class="font-display text-lg text-foam-100">{t(locale, 'features.pending')}</h2>
  <p class="mt-1 text-xs text-foam-500">{t(locale, 'features.pendingNote')}</p>
  <ul class="mt-3 space-y-1.5 text-sm text-foam-300">
    {#each PENDING as key (key)}
      <li class="flex items-start gap-2"><Icon name="clock" size={14} className="mt-1 shrink-0 text-foam-500" />{t(locale, key)}</li>
    {/each}
  </ul>
</section>
