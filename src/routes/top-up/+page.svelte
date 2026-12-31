<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, numberFormat } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import RewardList from '#lib/components/RewardList.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let tu = $derived(data.topUp ?? {});
  const text = (value: any) => display(value, locale).text;
  const fmt = (value: number, digits = 0) => numberFormat(locale, digits, digits).format(value);
  let first = $state(true);
  let rate = $derived(tu.coreToCrystal ? tu.coreToCrystal.gain / tu.coreToCrystal.cost : 1);
  const received = (pack: any) => pack.base + (first ? pack.firstBonus : pack.bonus);
  const pulls = (pack: any) => (tu.crystalPerKey ? (received(pack) * rate) / tu.crystalPerKey : 0);
  let cards = $derived([{ label: 'tu.monthCard', ...tu.monthCard }, { label: 'tu.pass', ...tu.pass }] as const);
  let title = $derived(t(locale, 'nav.topUp'));
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="recruit" microLabel={t(locale, 'domain.recruit.micro')} {title} description={t(locale, 'tu.subtitle')} />

<SectionNav
  paged
  items={[
    { id: 'tiers', label: t(locale, 'tu.packs') },
    { id: 'cards', label: t(locale, 'tu.cards') },
    { id: 'packs', label: t(locale, 'tu.giftPacks') },
    { id: 'events', label: t(locale, 'tu.events') },
    ...(tu.limits?.length ? [{ id: 'limits', label: t(locale, 'tu.limits') }] : [])
  ]}
  label={t(locale, 'common.onThisPage')}
/>

{#snippet gift(pack: any)}
  <div class="tile">
    {#if r2Src(pack.artSrc)}<img src={r2Src(pack.artSrc)} alt="" width="1326" height="667" loading="lazy" decoding="async" class="mb-2 h-auto w-full rounded-md" />{/if}
    <h4 class="text-sm font-semibold text-foam-100"><a href={pack.path} class="hover:text-crimson-300"><RubyText text={text(pack.name) ?? `#${pack.id}`} /></a></h4>
    <div class="mt-2"><RewardList rewards={pack.contents} {locale} /></div>
  </div>
{/snippet}

<div class="parts space-y-6">
  <section id="tiers" class="anchor-target">
    <div class="mb-3 flex flex-wrap items-center gap-3">
      <h2 class="section-title grow">{t(locale, 'tu.packs')} · <RubyText text={text(tu.currency)} /></h2>
      <label class="tap-room ml-auto flex items-center gap-2 text-sm text-foam-200"><input type="checkbox" class="check-box" bind:checked={first} />{t(locale, 'tu.firstToggle')}</label>
    </div>
    {#if text(tu.currencyDescription)}<p class="mb-2 text-xs italic text-foam-500"><RubyText text={text(tu.currencyDescription)} /></p>{/if}
    <div class="panel overflow-x-auto p-0">
      <table class="table-stack w-full text-sm">
        <thead class="tear-head text-2xs uppercase tracking-wide text-foam-500">
          <tr>
            <th class="p-3 text-left">{t(locale, 'tu.priceCny')}</th>
            <th class="p-3 text-left">{t(locale, 'tu.priceOther')}*</th>
            <th class="p-3 text-right">{t(locale, 'tu.base')}</th>
            <th class="p-3 text-right">{first ? t(locale, 'tu.first') : t(locale, 'tu.later')}</th>
            <th class="p-3 text-right">{t(locale, 'tu.total')}</th>
            <th class="p-3 text-right">{t(locale, 'tu.pulls')}</th>
            <th class="p-3 text-right">{t(locale, 'tu.perPull')}</th>
          </tr>
        </thead>
        <tbody class="tabular-nums">
          {#each tu.packs ?? [] as pack (pack.id)}
            <tr class="grid-cols-12 border-b border-hull-700/40 last:border-0">
              <td class="p-3 font-medium text-foam-100 max-sm:col-span-4" data-label={t(locale, 'tu.priceCny')}>¥{pack.priceCny}{#if pack.name}<span class="block text-2xs font-normal text-foam-500"><RubyText text={text(pack.name)} /></span>{/if}</td>
              <td class="p-3 text-foam-400 max-sm:col-span-4" data-label="{t(locale, 'tu.priceOther')}*">{pack.priceOther != null ? `$${fmt(pack.priceOther / 100, 2)}` : '—'}</td>
              <td class="p-3 text-right text-foam-300 max-sm:order-2 max-sm:col-span-3 max-sm:text-left" data-label={t(locale, 'tu.base')}>{fmt(pack.base)}</td>
              <td class="p-3 text-right text-brass-300 max-sm:order-2 max-sm:col-span-3 max-sm:text-left" data-label={t(locale, first ? 'tu.first' : 'tu.later')}>+{fmt(first ? pack.firstBonus : pack.bonus)}</td>
              <td class="p-3 text-right font-medium text-foam-100 max-sm:order-2 max-sm:col-span-3 max-sm:text-left" data-label={t(locale, 'tu.total')}>{fmt(received(pack))}</td>
              <td class="p-3 text-right text-foam-200 max-sm:order-2 max-sm:col-span-3" data-label={t(locale, 'tu.pulls')}>{fmt(pulls(pack), 1)}</td>
              <td class="p-3 text-right text-foam-400 max-sm:order-1 max-sm:col-span-4" data-label={t(locale, 'tu.perPull')}>{pulls(pack) ? fmt(pack.priceCny / pulls(pack), 2) : '—'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    {#if tu.coreToCrystal && tu.crystalPerKey}
      <p class="mt-2 text-xs text-foam-400"><RubyText text={tf(locale, 'tu.conversion', { 0: text(tu.currency) ?? '', 1: tu.coreToCrystal.gain / tu.coreToCrystal.cost, 2: text(tu.crystal) ?? '', 3: tu.crystalPerKey, 4: text(tu.key) ?? '' })} />
        <RubyText text={tf(locale, 'tu.direct', { 0: text(tu.crystal) ?? '', 1: tu.crystalPerPull.character, 2: tu.crystalPerPull.tidemark })} /></p>
    {/if}
    <p class="mt-1 text-xs text-foam-500">* <RubyText text={t(locale, 'tu.otherNote')} /></p>
  </section>

  <section id="cards" class="anchor-target">
    <h2 class="section-title mb-3"><RubyText text={t(locale, 'tu.cards')} /></h2>
    <div class="grid gap-3 lg:grid-cols-2">
      {#each cards as card, index (card.label)}
        <div class="panel map-card p-4 sm:p-5">
          <ContourLines />
          {#if r2Src(card.artSrc)}<img class="card-scene" src={r2Src(card.artSrc)} alt="" width="1326" height="667" loading="lazy" decoding="async" />{/if}
          <span class="map-card-number numeral top-3 h-6 text-[1.5rem] leading-none" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <p class="pr-12 text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, card.label)}</p>
          <h3 class="mt-1 font-display text-base text-foam-100"><RubyText text={text(card.name) ?? ''} /></h3>
          <span class="chip chip-ember mt-2 text-2xs">{t(locale, 'tu.noPrice')}</span>
          {#if card.tiers}
            <p class="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-foam-400">
              {t(locale, 'tu.passTiers')}
              {#each card.tiers as tier (tier.path)}
                <a href={tier.path} class="chip hover:border-crimson-500/50 hover:text-crimson-300">{#if r2Src(tier.iconSrc)}<img src={r2Src(tier.iconSrc)} alt="" width="179" height="126" loading="lazy" decoding="async" class="mr-1 h-6 w-auto" />{/if}<RubyText text={text(tier.name) ?? ''} /></a>
              {/each}
            </p>
          {/if}
          <p class="mt-3 whitespace-pre-line text-sm leading-6 text-foam-300"><RubyText text={text(card.rules) ?? ''} /></p>
          {#if card.note}<p class="mt-3 text-xs text-foam-500"><RubyText text={text(card.note)} /></p>{/if}
          {#if card.tiers}<p class="mt-3 text-xs text-foam-500"><RubyText text={t(locale, 'tu.passNote')} /></p>{/if}
        </div>
      {/each}
    </div>
  </section>

  <section id="packs" class="anchor-target">
    <h2 class="section-title mb-1">{t(locale, 'tu.giftPacks')}</h2>
    <p class="mb-3 text-xs text-foam-400"><RubyText text={t(locale, 'tu.giftNote')} /></p>
    <div class="panel overflow-hidden p-4 sm:p-5">
      {#if r2Src(tu.firstGift?.artSrc)}<img class="card-scene" src={r2Src(tu.firstGift?.artSrc)} alt="" width="2561" height="1080" loading="lazy" decoding="async" />{/if}
      <h3 class="font-display text-base text-foam-100"><RubyText text={text(tu.firstGift?.name) ?? ''} /></h3>
      <p class="mt-1 text-sm text-foam-300"><RubyText text={text(tu.firstGift?.text) ?? ''} /></p>
      <div class="mt-3 grid gap-3 lg:grid-cols-3">{#each tu.firstGift?.days ?? [] as pack (pack.id)}{@render gift(pack)}{/each}</div>
      <p class="mt-4 whitespace-pre-line text-xs leading-5 text-foam-400"><RubyText text={text(tu.firstGift?.rules)} /></p>
    </div>
    <div class="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{#each tu.giftPacks ?? [] as pack (pack.id)}{@render gift(pack)}{/each}</div>
  </section>

  <section id="events" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'tu.events')}</h2>
    <div class="grid gap-3 lg:grid-cols-2">
      {#each [tu.cumulative, tu.rebate].filter(Boolean) as event (event.name.key)}
        <div class="panel overflow-hidden p-4 sm:p-5">
          {#if r2Src(event.artSrc)}<img class="card-scene" src={r2Src(event.artSrc)} alt="" width="2560" height="1080" loading="lazy" decoding="async" />{/if}
          <h3 class="font-display text-base text-foam-100"><RubyText text={text(event.name) ?? ''} /></h3>
          <p class="mt-1 text-sm leading-6 text-foam-200"><RubyText text={text(event.text) ?? ''} /></p>
          <p class="mt-3 whitespace-pre-line text-xs leading-5 text-foam-400"><RubyText text={(text(event.rules) ?? '').replace('{0}', t(locale, 'tu.noPeriod'))} /></p>
        </div>
      {/each}
    </div>
    {#if tu.refund}
      <p class="mt-3 text-xs leading-5 text-foam-400"><strong class="text-foam-200"><RubyText text={text(tu.refund.name) ?? ''} /></strong> — <RubyText text={text(tu.refund.text) ?? ''} /></p>
    {/if}
  </section>

  {#if tu.limits?.length}
    <section id="limits" class="anchor-target">
      <h2 class="section-title mb-3">{t(locale, 'tu.limits')}</h2>
      <div class="panel overflow-x-auto p-0">
        <table class="w-full text-sm">
          <thead class="tear-head text-2xs uppercase tracking-wide text-foam-500">
            <tr><th class="p-3 text-left">{t(locale, 'tu.age')}</th><th class="p-3 text-right">{t(locale, 'tu.single')}</th><th class="p-3 text-right">{t(locale, 'tu.monthly')}</th></tr>
          </thead>
          <tbody class="tabular-nums">
            {#each tu.limits as limit (limit.id)}
              <tr class="border-b border-hull-700/40 last:border-0">
                <td class="p-3 text-foam-100">{limit.ageMin}–{limit.ageMax}</td>
                {#if !limit.single && !limit.monthly}
                  <td colspan="2" class="p-3 text-right text-crimson-300">{t(locale, 'tu.noTopUp')}</td>
                {:else}
                  <td class="p-3 text-right text-foam-300">¥{limit.single}</td>
                  <td class="p-3 text-right text-foam-300">¥{limit.monthly}</td>
                {/if}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p class="mt-2 text-xs text-foam-500">{t(locale, 'tu.limitsNote')}</p>
    </section>
  {/if}

  <p class="flex items-start gap-2 text-xs text-foam-500"><Icon name="info" size={14} className="mt-0.5 shrink-0" />{t(locale, 'tu.source')}</p>
</div>
