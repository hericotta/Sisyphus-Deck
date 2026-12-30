<script lang="ts">
  import { onMount } from 'svelte';
  import { localDay, nextBirthdays } from '#lib/birthdays';
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, quoted, rarityLabel, rarityStyle } from '#lib/format';
  import ChoiceList from '#lib/components/ChoiceList.svelte';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import ShowMore from '#lib/components/ShowMore.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let phone = $derived(data.phone ?? { items: [], gifts: [], heroes: [], letterDays: [], tidemarks: [], reactionEvents: [], reactionGeneric: [] });
  const reactionLine = (row: any) => (text(row.text) ?? '').replaceAll('{0}', t(locale, row.event === 2 ? 'react.ph.level' : 'react.ph.stage'));
  const text = (value: any) => display(value, locale).text;
  let title = $derived(t(locale, 'nav.phone'));
  let heroById = $derived(new Map(phone.heroes.map((hero: any) => [hero.id, hero])));
  let giftById = $derived(new Map(phone.gifts.map((gift: any) => [gift.id, gift])));
  // The next birthday first, by the visitor's own calendar once the page runs; no date comes last.
  let localToday = $state<string | null>(null);
  onMount(() => (localToday = localDay(new Date())));
  let heroes = $derived.by(() => {
    const soonest = nextBirthdays<any>(phone.heroes, localToday ?? data.today, phone.heroes.length);
    return [...soonest, ...phone.heroes.filter((hero: any) => !soonest.some((other) => other.id === hero.id))];
  });
  const countdown = (days: number) => (days === 0 ? t(locale, 'home.birthdayToday') : tf(locale, days === 1 ? 'home.birthdayTomorrow' : 'home.birthdayIn', { n: days }));
  const OPENER_LIMIT = 6;
  let allOpeners = $state(false);
  const heroName = (hero: any) => text(hero?.name) ?? `#${hero?.id}`;
  // Item descriptions name the character as {0}.
  const BOND_WAYS = ['chat', 'gift', 'letter', 'date', 'theater', 'touch'] as const;
  // UI.PhoneChat and UI.PhoneUgc: what costs communication points, and how dates, posts and the Story Plaza work.
  const RULES = ['points', 'dates', 'moments', 'plaza'] as const;
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="comms" microLabel={t(locale, 'domain.comms.micro')} {title} description={t(locale, 'phone.subtitle')} />

<SectionNav
  items={[
    { id: 'ph-bond', label: t(locale, 'phone.bond') },
    { id: 'ph-rules', label: t(locale, 'phone.rules') },
    { id: 'ph-gifts', label: t(locale, 'phone.gifts') },
    { id: 'ph-heroes', label: t(locale, 'phone.heroes') },
    { id: 'ph-items', label: t(locale, 'phone.items') },
    { id: 'ph-tidemarks', label: t(locale, 'phone.tidemarks') },
    { id: 'ph-reactions', label: t(locale, 'react.title') }
  ]}
  paged
  label={t(locale, 'common.onThisPage')}
/>

<div class="parts space-y-6">
  <section id="ph-bond" class="anchor-target">
    <h2 class="section-title mb-3"><RubyText text={t(locale, 'phone.bond')} /></h2>
    <div class="panel map-card p-4 sm:p-5">
      <ContourLines />
      <ul class="point-list grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {#each BOND_WAYS as way (way)}
          <li class="text-foam-200"><RubyText text={t(locale, `phone.way.${way}` as any)} /></li>
        {/each}
      </ul>
      {#if phone.tiers?.length}
        <h3 class="sub-head mt-4">{t(locale, 'phone.tiers')}</h3>
        <ol class="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {#each phone.tiers as tier (tier.level)}
            <li class="tile">
              <p class="flex items-baseline justify-between gap-2">
                <span class="font-display text-sm text-foam-100"><RubyText text={text(tier.name)} /></span>
                <span class="text-2xs tabular-nums text-foam-500">{tf(locale, 'phone.tierFrom', { level: tier.level })}</span>
              </p>
              {#if text(tier.heart)}<p class="mt-1 text-xs leading-5 text-foam-300"><RubyText text={quoted(text(tier.heart) ?? '', locale)} /></p>{/if}
            </li>
          {/each}
        </ol>
      {/if}
      <p class="mt-3 text-sm text-foam-300">{tf(locale, 'phone.letters', { days: phone.letterDays.join(', ') })} <a href="/story" class="link">{t(locale, 'phone.lettersLink')}</a></p>
      <p class="mt-2 text-xs text-foam-500"><RubyText text={t(locale, 'phone.aiNote')} /></p>
    </div>
  </section>

  <section id="ph-rules" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'phone.rules')}</h2>
    <div class="grid gap-3 md:grid-cols-2">
      {#each RULES as group (group)}
        <div class="panel p-4">
          <h3 class="sub-head"><RubyText text={t(locale, `phone.${group}`)} /></h3>
          <ul class="point-list mt-2 space-y-1.5 text-sm leading-6 text-foam-200">
            {#each [1, 2, 3] as n (n)}<li><RubyText text={t(locale, `phone.${group}.${n}` as any)} /></li>{/each}
          </ul>
          {#if group === 'plaza'}<p class="mt-2 text-xs leading-5 text-foam-500"><RubyText text={t(locale, 'phone.plazaNote')} /></p>{/if}
        </div>
      {/each}
    </div>
  </section>

  <section id="ph-gifts" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'phone.gifts')}</h2>
    <div class="panel overflow-x-auto p-0">
      <table class="table-stack w-full text-sm">
        <thead class="tear-head text-2xs uppercase tracking-wide text-foam-400">
          <tr>
            <th class="p-3 text-left">{t(locale, 'phone.gift')}</th>
            <th class="p-3 text-right">{t(locale, 'phone.rare')}</th>
            <th class="p-3 text-right">{t(locale, 'phone.bondPoints')}</th>
            <th class="p-3 text-left">{t(locale, 'phone.likedBy')}</th>
          </tr>
        </thead>
        <tbody>
          {#each phone.gifts as gift (gift.id)}
            <tr class="grid-cols-[minmax(0,1fr)_auto] border-b border-hull-700/40 last:border-0">
              <td class="p-3">
                <span class="flex items-center gap-2.5">
                  <Portrait src={gift.iconSrc} icon="gift" size={36} rarity={gift.rare} />
                  {#if gift.path}<a href={gift.path} class="text-foam-100 hover:text-crimson-300"><RubyText text={text(gift.name)} /></a>{:else}<RubyText text={text(gift.name)} />{/if}
                </span>
              </td>
              <td class="p-3 text-right max-sm:self-center"><span class="chip-rarity-text" style={rarityStyle(gift.rare)}><RubyText text={gift.rare ? rarityLabel(gift.rare, locale) : '—'} /></span></td>
              <td class="p-3 text-right tabular-nums text-foam-200" data-label={t(locale, 'phone.bondPoints')}>+{gift.bond}<span class="ml-1 text-xs text-foam-500">/ +{gift.bond * 2}</span></td>
              <td class="p-3 max-sm:order-first max-sm:row-start-2" data-label={t(locale, 'phone.likedBy')}>
                <span class="flex flex-wrap gap-1">
                  {#each gift.likedBy as id (id)}
                    {@const hero = heroById.get(id) as any}
                    {#if hero}<a href={hero.path} class="transition-opacity hover:opacity-80" title={heroName(hero)}><Portrait src={hero.iconSrc} label={heroName(hero)} size={32} /></a>{/if}
                  {/each}
                </span>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="mt-1 text-xs text-foam-500"><RubyText text={t(locale, 'phone.giftNote')} /></p>
  </section>

  <section id="ph-heroes" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'phone.heroes')}</h2>
    <div class="panel overflow-x-auto p-0">
      <table class="table-stack w-full text-sm">
        <thead class="tear-head text-2xs uppercase tracking-wide text-foam-400">
          <tr>
            <th class="p-3 text-left">{t(locale, 'nav.characters')}</th>
            <th class="p-3 text-left">{t(locale, 'phone.birthday')}</th>
            <th class="p-3 text-left">{t(locale, 'phone.liked')}</th>
          </tr>
        </thead>
        <tbody>
          {#each heroes as hero (hero.id)}
            <tr class="grid-cols-[minmax(0,1fr)_auto] border-b border-hull-700/40 last:border-0">
              <td class="p-3"><a href={hero.path} class="flex items-center gap-2.5 text-foam-100 hover:text-crimson-300"><Portrait src={hero.iconSrc} size={36} /><RubyText text={heroName(hero)} /></a></td>
              <td class="whitespace-nowrap p-3 tabular-nums text-foam-300 max-sm:text-right" data-label={t(locale, 'phone.birthday')}>{hero.date}{#if hero.days !== undefined}<span class="block text-2xs text-foam-500">{countdown(hero.days)}</span>{/if}</td>
              <td class="p-3 text-foam-300 max-sm:col-span-2" data-label={t(locale, 'phone.liked')}><RubyText text={hero.liked.map((id: number) => text((giftById.get(id) as any)?.name)).filter(Boolean).join(' · ') || '—'} /></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="mt-1 text-xs text-foam-500">{t(locale, 'phone.birthdayNote')}</p>
    {#if phone.birthdayReplies?.length}
      <h3 class="sub-head mt-4">{t(locale, 'phone.birthdayReply')}</h3>
      <ul class="mt-2 grid gap-2 lg:grid-cols-2">
        {#each phone.birthdayReplies as reply (reply.hero)}
          {@const hero = heroById.get(reply.hero) as any}
          <li class="panel-flat flex items-start gap-2.5 p-3">
            {#if hero}<Portrait src={hero.iconSrc} size={36} round />{/if}
            <div class="min-w-0">
              <p class="text-2xs text-foam-500">{#if hero}<RubyText text={heroName(hero)} />{:else}{t(locale, 'react.generic')}{/if}</p>
              <p class="mt-0.5 text-sm leading-6 text-foam-200"><RubyText text={quoted(text(reply.text) ?? '', locale)} /></p>
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <section id="ph-items" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'phone.items')}</h2>
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
      {#each phone.items as item (item.id)}
        <div class="panel flex gap-3 p-4">
          <Portrait src={item.iconSrc} icon="package" size={44} rarity={item.rareLevel} />
          <div class="min-w-0">
            {#if item.path}<a href={item.path} class="font-display text-base text-foam-100 hover:text-crimson-300"><RubyText text={text(item.name)} /></a>{:else}<p class="font-display text-base text-foam-100"><RubyText text={text(item.name)} /></p>{/if}
            <p class="mt-1 text-xs leading-5 text-foam-400"><RubyText text={text(item.description)} /></p>
          </div>
        </div>
      {/each}
    </div>
  </section>

  <section id="ph-tidemarks" class="anchor-target">
    <h2 class="section-title mb-1"><RubyText text={t(locale, 'phone.tidemarks')} /></h2>
    <p class="mb-3 text-xs text-foam-400"><RubyText text={t(locale, 'phone.tidemarksDesc')} /></p>
    <div class="grid gap-3 lg:grid-cols-2">
      {#each allOpeners ? phone.tidemarks : phone.tidemarks.slice(0, OPENER_LIMIT) as card (card.id)}
        <article class="panel p-4">
          <p class="flex flex-wrap items-baseline gap-x-2 text-xs">
            <a href={card.path} class="font-display text-sm text-foam-100 hover:text-crimson-300"><RubyText text={text(card.name)} /></a>
            {#if card.hero}<a href={card.hero.path} class="text-foam-500 hover:text-crimson-300"><RubyText text={heroName(card.hero)} /></a>{/if}
          </p>
          {#if card.scene}<p class="mt-2 text-sm italic leading-6 text-foam-300"><RubyText text={text(card.scene)} /></p>{/if}
          <!-- The opening message as an incoming bubble, then the replies to choose from. -->
          <div class="mt-3 flex gap-2">
            <Portrait src={card.iconSrc ?? card.hero?.iconSrc} size={36} round className="mt-1" />
            <div class="min-w-0">
              {#if card.hero}<p class="mb-1 text-2xs text-foam-500"><RubyText text={heroName(card.hero)} /></p>{/if}
              <p class="rounded-2xl rounded-tl-sm border border-hull-600/60 bg-hull-900/50 px-3 py-2 text-sm leading-6 text-foam-100"><RubyText text={text(card.open)} /></p>
            </div>
          </div>
          {#if card.topics.length}
            <div class="mt-3"><ChoiceList options={card.topics.map((topic: any) => text(topic) ?? '')} {locale} label={t(locale, 'phone.replyChoices')} /></div>
          {/if}
        </article>
      {/each}
    </div>
    <ShowMore bind:expanded={allOpeners} total={phone.tidemarks.length} limit={OPENER_LIMIT} {locale} />
  </section>
  <section id="ph-reactions" class="anchor-target">
    <h2 class="section-title mb-1">{t(locale, 'react.title')}</h2>
    <p class="mb-3 text-xs text-foam-400">{t(locale, 'react.phoneDesc')}</p>
    <ul class="space-y-2">
      {#each phone.reactionEvents ?? [] as ev (ev.id)}
        <li class="panel-flat p-3 sm:grid sm:grid-cols-[14rem_1fr] sm:gap-4">
          <div>
            <p class="text-sm font-semibold text-foam-100"><RubyText text={t(locale, `react.event.${ev.id}` as any)} /></p>
            <p class="mt-0.5 text-xs text-foam-400"><RubyText text={tf(locale, `react.eventDesc.${ev.id}` as any, { n: ev.param ?? '' })} /></p>
          </div>
          <div class="mt-2 space-y-1 border-t border-hull-700/50 pt-2 sm:mt-0 sm:border-0 sm:pt-0">
            <p class="text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'react.generic')}</p>
            {#each (phone.reactionGeneric ?? []).filter((row: any) => row.event === ev.id) as row, index (index)}
              <p class="text-sm leading-6 text-foam-200"><RubyText text={quoted(reactionLine(row), locale)} /></p>
            {/each}
          </div>
        </li>
      {/each}
    </ul>
    <p class="mt-2 text-xs text-foam-500">{t(locale, 'react.note')}</p>
  </section>
</div>
