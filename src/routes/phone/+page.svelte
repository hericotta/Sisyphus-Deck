<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import Icon from '#lib/components/Icon.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let phone = $derived(data.phone ?? { items: [], gifts: [], heroes: [], letterDays: [], tidemarks: [] });
  const text = (value: any) => display(value, locale).text;
  let title = $derived(t(locale, 'nav.phone'));
  let heroById = $derived(new Map(phone.heroes.map((hero: any) => [hero.id, hero])));
  let giftById = $derived(new Map(phone.gifts.map((gift: any) => [gift.id, gift])));
  const heroName = (hero: any) => text(hero?.name) ?? `#${hero?.id}`;
  // Item descriptions name the character as {0}.
  const fill = (value: any) => (text(value) ?? '').replaceAll('{0}', t(locale, 'phone.theCharacter'));
  const birthday = (value: any) => (value ? (locale === 'en' ? `${value.month}/${value.day}` : locale === 'zh' ? `${value.month}月${value.day}日` : `${value.day}/${value.month}`) : '—');
  const BOND_WAYS = ['chat', 'gift', 'letter', 'date', 'theater', 'touch'] as const;
</script>

<svelte:head><title>{title} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader domain="comms" microLabel={t(locale, 'domain.comms.micro')} {title} description={t(locale, 'phone.subtitle')} />

<SectionNav
  items={[
    { id: 'ph-bond', label: t(locale, 'phone.bond') },
    { id: 'ph-gifts', label: t(locale, 'phone.gifts') },
    { id: 'ph-heroes', label: t(locale, 'phone.heroes') },
    { id: 'ph-items', label: t(locale, 'phone.items') },
    { id: 'ph-tidemarks', label: t(locale, 'phone.tidemarks') }
  ]}
  label={t(locale, 'common.onThisPage')}
/>

<div class="space-y-6">
  <section id="ph-bond" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'phone.bond')}</h2>
    <div class="panel p-4 sm:p-5">
      <ul class="grid gap-2 text-sm sm:grid-cols-2">
        {#each BOND_WAYS as way (way)}
          <li class="flex gap-2 text-foam-200"><Icon name="sparkles" size={14} className="mt-1 shrink-0 text-brass-400" />{t(locale, `phone.way.${way}` as any)}</li>
        {/each}
      </ul>
      <p class="mt-3 text-sm text-foam-300">{tf(locale, 'phone.letters', { days: phone.letterDays.join(', ') })} <a href="/story" class="text-brass-300 hover:text-brass-200">{t(locale, 'phone.lettersLink')}</a></p>
      <p class="mt-2 text-xs text-foam-500">{t(locale, 'phone.aiNote')}</p>
    </div>
  </section>

  <section id="ph-gifts" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'phone.gifts')}</h2>
    <div class="panel overflow-x-auto p-0">
      <table class="w-full min-w-[36rem] text-sm">
        <thead class="text-2xs uppercase tracking-wide text-foam-500">
          <tr class="border-b border-hull-600/60">
            <th class="p-3 text-left">{t(locale, 'phone.gift')}</th>
            <th class="p-3 text-right">{t(locale, 'phone.rare')}</th>
            <th class="p-3 text-right">{t(locale, 'phone.bondPoints')}</th>
            <th class="p-3 text-left">{t(locale, 'phone.likedBy')}</th>
          </tr>
        </thead>
        <tbody>
          {#each phone.gifts as gift (gift.id)}
            <tr class="border-b border-hull-700/40 last:border-0">
              <td class="p-3">{#if gift.path}<a href={gift.path} class="text-foam-100 hover:text-brass-300">{text(gift.name)}</a>{:else}{text(gift.name)}{/if}</td>
              <td class="p-3 text-right text-brass-300">{gift.rare ? '★'.repeat(gift.rare) : '—'}</td>
              <td class="p-3 text-right tabular-nums text-foam-200">+{gift.bond}<span class="ml-1 text-xs text-foam-500">/ +{gift.bond * 2}</span></td>
              <td class="p-3">
                <span class="flex flex-wrap gap-1">
                  {#each gift.likedBy as id (id)}
                    {@const hero = heroById.get(id) as any}
                    {#if hero}<a href={hero.path} class="chip text-2xs hover:text-brass-300">{heroName(hero)}</a>{/if}
                  {/each}
                </span>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="mt-1 text-xs text-foam-500">{t(locale, 'phone.giftNote')}</p>
  </section>

  <section id="ph-heroes" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'phone.heroes')}</h2>
    <div class="panel overflow-x-auto p-0">
      <table class="w-full min-w-[30rem] text-sm">
        <thead class="text-2xs uppercase tracking-wide text-foam-500">
          <tr class="border-b border-hull-600/60">
            <th class="p-3 text-left">{t(locale, 'nav.characters')}</th>
            <th class="p-3 text-left">{t(locale, 'phone.birthday')}</th>
            <th class="p-3 text-left">{t(locale, 'phone.liked')}</th>
          </tr>
        </thead>
        <tbody>
          {#each phone.heroes as hero (hero.id)}
            <tr class="border-b border-hull-700/40 last:border-0">
              <td class="p-3"><a href={hero.path} class="text-foam-100 hover:text-brass-300">{heroName(hero)}</a></td>
              <td class="p-3 tabular-nums text-foam-300">{birthday(hero.birthday)}</td>
              <td class="p-3 text-foam-300">{hero.liked.map((id: number) => text((giftById.get(id) as any)?.name)).filter(Boolean).join(' · ') || '—'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="mt-1 text-xs text-foam-500">{t(locale, 'phone.birthdayNote')}</p>
  </section>

  <section id="ph-items" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'phone.items')}</h2>
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {#each phone.items as item (item.id)}
        <div class="panel p-4">
          {#if item.path}<a href={item.path} class="font-display text-base text-foam-100 hover:text-brass-300">{text(item.name)}</a>{:else}<p class="font-display text-base text-foam-100">{text(item.name)}</p>{/if}
          <p class="mt-1 text-xs leading-5 text-foam-400">{fill(item.description)}</p>
        </div>
      {/each}
    </div>
  </section>

  <section id="ph-tidemarks" class="anchor-target">
    <h2 class="section-title mb-1">{t(locale, 'phone.tidemarks')}</h2>
    <p class="mb-3 text-xs text-foam-400">{t(locale, 'phone.tidemarksDesc')}</p>
    <div class="grid gap-3 lg:grid-cols-2">
      {#each phone.tidemarks as card (card.id)}
        <article class="panel p-4">
          <p class="flex flex-wrap items-baseline gap-x-2 text-xs">
            <a href={card.path} class="font-display text-sm text-foam-100 hover:text-brass-300">{text(card.name)}</a>
            {#if card.hero}<a href={card.hero.path} class="text-foam-500 hover:text-brass-300">{heroName(card.hero)}</a>{/if}
          </p>
          <blockquote class="mt-2 border-l-2 border-brass-500/50 pl-3 text-sm leading-6 text-foam-200">{text(card.open)}</blockquote>
          {#if card.topics.length}
            <ul class="mt-3 flex flex-wrap gap-1.5">
              {#each card.topics as topic, index (index)}<li class="chip text-2xs">{text(topic)}</li>{/each}
            </ul>
          {/if}
        </article>
      {/each}
    </div>
  </section>
</div>
