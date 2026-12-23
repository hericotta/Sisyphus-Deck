<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, numberFormat } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';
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
  let title = $derived(t(locale, 'nav.topUp'));
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="recruit" microLabel={t(locale, 'domain.recruit.micro')} {title} description={t(locale, 'tu.subtitle')} />

<div class="space-y-6">
  <section>
    <div class="mb-3 flex flex-wrap items-center gap-3">
      <h2 class="section-title grow">{t(locale, 'tu.packs')} · <RubyText text={text(tu.currency)} /></h2>
      <label class="ml-auto flex items-center gap-2 text-sm text-foam-200"><input type="checkbox" class="check-box" bind:checked={first} />{t(locale, 'tu.firstToggle')}</label>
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
              <td class="p-3 font-medium text-foam-100 max-sm:col-span-4" data-label={t(locale, 'tu.priceCny')}>¥{pack.priceCny}</td>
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
      <p class="mt-2 text-xs text-foam-400"><RubyText text={tf(locale, 'tu.conversion', { 0: text(tu.currency) ?? '', 1: tu.coreToCrystal.gain / tu.coreToCrystal.cost, 2: text(tu.crystal) ?? '', 3: tu.crystalPerKey })} /></p>
    {/if}
    <p class="mt-1 text-xs text-foam-500">* <RubyText text={t(locale, 'tu.otherNote')} /></p>
  </section>

  <section class="grid gap-3 sm:grid-cols-3">
    <div class="panel map-card p-4">
      <ContourLines />
      <span class="map-card-number numeral top-3 h-6 text-[1.5rem] leading-none" aria-hidden="true">01</span>
      <p class="pr-12 text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'tu.monthCard')}</p>
      <p class="mt-1 font-display text-base text-foam-100">{(tu.monthCard?.names ?? []).map(text).filter(Boolean).join(' / ')}</p>
      <span class="chip chip-ember mt-2 text-2xs">{t(locale, 'tu.notInData')}</span>
      <p class="mt-2 text-xs leading-5 text-foam-400"><RubyText text={t(locale, 'tu.monthCardStatus')} /></p>
    </div>
    <div class="panel map-card p-4">
      <ContourLines />
      <span class="map-card-number numeral top-3 h-6 text-[1.5rem] leading-none" aria-hidden="true">02</span>
      <p class="pr-12 text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'tu.pass')}</p>
      <p class="mt-1 font-display text-base text-foam-100"><RubyText text={text(tu.pass?.name)} /></p>
      <span class="chip chip-ember mt-2 text-2xs">{t(locale, 'tu.notInData')}</span>
      <p class="mt-2 text-xs leading-5 text-foam-400"><RubyText text={t(locale, 'tu.passStatus')} /></p>
    </div>
    <div class="panel map-card p-4">
      <ContourLines />
      <span class="map-card-number numeral top-3 h-6 text-[1.5rem] leading-none" aria-hidden="true">03</span>
      <p class="pr-12 text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'tu.status')}</p>
      <p class="mt-1 font-display text-base text-foam-100">{t(locale, 'tu.giftPacks')}</p>
      <span class="chip chip-ember mt-2 text-2xs">{t(locale, 'tu.notInData')}</span>
      <p class="mt-2 text-xs leading-5 text-foam-400"><RubyText text={t(locale, 'tu.giftPacksStatus')} /></p>
    </div>
  </section>

  {#if tu.limits?.length}
    <section>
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
