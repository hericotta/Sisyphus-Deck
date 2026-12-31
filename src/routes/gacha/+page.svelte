<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber, numberFormat } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import GachaCalculator from '#lib/components/GachaCalculator.svelte';
  import GachaSimulator from '#lib/components/GachaSimulator.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  const RARES = ['5', '4', '3'] as const;
  const UP_RARES = ['5', '4'] as const;
  const nameOf = (entry: any) => display(entry.name, locale).text ?? `#${entry.id}`;
  const CURVE_TITLE = { character: 'nav.characters', tidemark: 'nav.tidemarks', new: 'gacha.new' } as const;
  const costText = (cost: any) => `${display(cost.name, locale).text} ×${formatNumber(cost.num, locale)}`;
  const pct = (value: number, digits = 1) => `${numberFormat(locale, digits, digits).format(value * 100)}%`;
  // Pull number by which the chance of having hit a 5★ first reaches each mark.
  const MARKS = [0.25, 0.5, 0.75, 0.9];
  const reachBy = (curve: any, mark: number) => curve.pulls.find((row: any) => row.cumulative >= mark)?.pull ?? curve.hard;
  // Rows worth listing: the flat stretch as one row, then every pull where the rate changes.
  const curveRows = (curve: any) => curve.pulls.filter((row: any, index: number) => index === 0 || row.chance !== curve.pulls[index - 1].chance);

  // Limited banners repeat the standard pools. When a banner's pool is exactly
  // the union of earlier banners' pools, its list is folded and names them.
  const memberIds = (banner: any) => new Set(RARES.flatMap((rare) => (banner.pools[rare] ?? []).map((m: any) => `${rare}:${m.id}`)));
  let coveredBy = $derived.by(() => {
    const out: Record<string, any[]> = {};
    data.banners.forEach((banner: any, index: number) => {
      const own = memberIds(banner);
      if (!own.size) return;
      const parts = data.banners.slice(0, index).filter((other: any) => [...memberIds(other)].every((id) => own.has(id)));
      const union = new Set(parts.flatMap((other: any) => [...memberIds(other)]));
      if (parts.length && union.size === own.size) {
        // Prefer one identical earlier banner over a list of parts.
        const same = parts.find((other: any) => memberIds(other).size === own.size);
        out[banner.id] = same ? [same] : parts;
      }
    });
    return out;
  });

  let calculator = $state<ReturnType<typeof GachaCalculator>>();
  let bar = $state<ReturnType<typeof SectionNav>>();
  function calculate(count: Parameters<NonNullable<typeof calculator>['take']>[0]) {
    calculator?.take(count);
    bar?.go('gacha-calc');
    document.getElementById('gacha-calc')?.scrollIntoView();
  }
</script>

<svelte:head><title>{t(locale, 'gacha.title')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="recruit" microLabel={t(locale, 'domain.recruit.micro')} title={t(locale, 'gacha.title')} description={t(locale, 'gacha.subtitle')} />

<SectionNav
  bind:this={bar}
  paged
  items={[...data.newBanners.map((banner: any) => ({ id: `banner-${banner.id}`, label: nameOf(banner) })), { id: 'banner-limited', label: t(locale, 'gacha.limited') }, { id: 'banner-test2', label: t(locale, 'gacha.test2') }, ...(data.odds.length ? [{ id: 'gacha-sim', label: t(locale, 'gsim.title') }, { id: 'gacha-calc', label: t(locale, 'gcalc.title') }, { id: 'gacha-odds', label: t(locale, 'gacha.odds.title') }] : [])]}
  label={t(locale, 'common.onThisPage')}
/>

{#snippet memberLink(member: any, size = 26)}
  <a href={member.path} class="reward-chip py-1 pl-1 hover:border-crimson-500/50 hover:text-crimson-300">
    <Portrait src={member.image} {size} rarity={member.rare} icon={member.path.startsWith('/tidemarks') ? 'cards' : 'users'} />
    <RubyText text={display(member.name, locale).text ?? `#${member.id}`} />
  </a>
{/snippet}

{#snippet pools(banner: any)}
  <div class="mt-4 grid clear-left gap-3 lg:grid-cols-3">
    {#each RARES as rare (rare)}
      {@const members = banner.pools[rare] ?? []}
      {@const rate = display(banner.rates?.[rare], locale).text}
      <div class="tile">
        <p class="text-xs font-semibold text-brass-300"><RubyText text={tf(locale, 'gacha.pool', { rare })} /></p>
        {#if rate}<p class="mt-1 text-2xs leading-4 text-foam-500"><RubyText text={rate} /></p>{/if}
        {#if members.length}
          <ul class="mt-2 flex flex-wrap gap-1.5">
            {#each members as member (member.path)}
              <li>{@render memberLink(member)}</li>
            {/each}
          </ul>
        {:else}
          <p class="mt-2 text-2xs text-foam-500">—</p>
        {/if}
      </div>
    {/each}
  </div>
{/snippet}

{#snippet rules(text: string)}
  <details class="fold clear-left mt-4 rounded-lg border border-hull-600/60 bg-hull-900/30 px-3 py-2">
    <summary class="cursor-pointer text-xs text-foam-300"><RubyText text={t(locale, 'gacha.rules')} /></summary>
    <p class="mt-2 max-w-3xl whitespace-pre-line text-sm leading-6 text-foam-300"><RubyText {text} /></p>
  </details>
{/snippet}

{#snippet art(banner: any)}
  {#if r2Src(banner.artSrc)}<img src={r2Src(banner.artSrc)} alt="" width="310" height="123" loading="lazy" decoding="async" class="mb-3 aspect-[310/123] h-24 w-auto rounded-md bg-hull-800 object-cover object-[50%_8%] sm:float-left sm:mb-2 sm:mr-4" />{/if}
{/snippet}

{#snippet tickets(banner: any)}
  <div class="mt-3 flex flex-wrap items-center gap-1.5 text-xs sm:gap-2">
    {#if banner.pity5}<span class="pity-ticket ticket-red"><RubyText text={tf(locale, 'gacha.pity5', { n: banner.pity5 })} /></span>{/if}
    {#if banner.pity4}<span class="pity-ticket pity-ticket-gold"><RubyText text={tf(locale, 'gacha.pity4', { n: banner.pity4 })} /></span>{/if}
    {#if banner.costItem}
      <span class="chip"><RubyText text={t(locale, 'gacha.cost')} />: <RubyText text={costText(banner.costItem)} />{#if banner.costCrystal}{' / '}<RubyText text={costText(banner.costCrystal)} />{/if}</span>
    {/if}
    {#if banner.firstTen}<span class="chip"><RubyText text={t(locale, 'gacha.firstTen')} />: <RubyText text={costText(banner.firstTen)} /></span>{/if}
    {#if banner.discountedTens}<span class="chip"><RubyText text={tf(locale, 'gacha.tenDiscount', { n: banner.discountedTens })} /></span>{/if}
    {#if banner.lasts}<span class="chip"><RubyText text={tf(locale, 'gacha.lasts', { n: banner.lasts })} /></span>{/if}
    {#if banner.sharedWith}<span class="chip"><RubyText text={tf(locale, 'gacha.sharedPity', { name: display(banner.sharedWith, locale).text ?? '' })} /></span>{/if}
  </div>
{/snippet}

{#snippet freePick(pick: any)}
  <div class="mt-4 flex flex-wrap items-center gap-2">
    <span class="text-xs font-semibold text-brass-300"><RubyText text={tf(locale, 'gacha.freePick', { n: pick.after })} /></span>
    {#each pick.members as member (member.id)}{@render memberLink(member)}{/each}
  </div>
{/snippet}

<div class="parts grid grid-cols-1 content-start gap-5 3xl:grid-cols-2">
  {#each data.newBanners as banner, index (banner.id)}
    {@const desc = display(banner.description, locale).text}
    <!-- An odd one out takes the whole width, so no gap is left beside it. -->
    <section id={`banner-${banner.id}`} class="panel map-card anchor-target p-4 sm:p-5 {!index && data.newBanners.length % 2 ? '3xl:col-span-2' : ''}">
      <ContourLines />
      <span class="map-card-number numeral" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      {@render art(banner)}
      <div class="flex flex-wrap items-center gap-2 pr-10 sm:pr-16">
        <Icon name="ticket" size={18} className="text-brass-300" />
        <h2 class="font-display text-lg text-foam-100"><RubyText text={nameOf(banner)} /></h2>
        <span class="chip"><RubyText text={display(banner.group, locale).text ?? ''} /></span>
        <span class="chip"><RubyText text={t(locale, 'gacha.noDate')} /></span>
      </div>
      {#each UP_RARES as rare (rare)}
        {@const members = banner.pools[rare].filter((member: any) => member.up)}
        {#if members.length}
          <div class="mt-3 flex flex-wrap items-center gap-2">
            <span class="text-xs font-semibold text-brass-300"><RubyText text={tf(locale, 'gacha.upShare', { rare, rate: pct(rare === '5' ? banner.upRate : banner.upRate4, 0) })} /></span>
            {#each members as member (member.path)}{@render memberLink(member, rare === '5' ? 44 : 26)}{/each}
          </div>
        {/if}
      {/each}
      {@render tickets(banner)}
      {#if banner.freePick}{@render freePick(banner.freePick)}{/if}
      {#if desc}{@render rules(desc)}{/if}
      {#if banner.upRate}
        <details class="fold mt-2 rounded-lg border border-hull-600/60 bg-hull-900/30 px-3 py-2">
          <summary class="cursor-pointer text-xs text-foam-300"><RubyText text={t(locale, 'gacha.showPools')} /></summary>
          {@render pools(banner)}
        </details>
      {:else if banner.pools[5].length}
        {@render pools(banner)}
      {/if}
    </section>
  {/each}

  <section id="banner-limited" class="panel anchor-target p-4 sm:p-5 3xl:col-span-2">
    <div class="flex flex-wrap items-center gap-2">
      <Icon name="ticket" size={18} className="text-brass-300" />
      <h2 class="font-display text-lg text-foam-100"><RubyText text={t(locale, 'gacha.limited')} /></h2>
      {#each data.limited.kinds as kind (kind.key)}<span class="chip"><RubyText text={display(kind, locale).text ?? ''} /></span>{/each}
      <span class="chip"><RubyText text={t(locale, 'gacha.limitedNone')} /></span>
    </div>
    <p class="mt-3 max-w-3xl text-sm leading-6 text-foam-300"><RubyText text={t(locale, 'gacha.limitedDesc')} /></p>
    <h3 class="mt-4 text-sm font-semibold text-brass-300"><RubyText text={display(data.limited.name, locale).text ?? ''} /></h3>
    <dl class="mt-2 grid gap-3 text-sm leading-6 sm:grid-cols-2 xl:grid-cols-4">
      <div class="tile"><dt class="text-xs font-semibold text-foam-400"><RubyText text={t(locale, 'gacha.limited.earn')} /></dt><dd class="text-foam-200"><RubyText text={display(data.limited.text, locale).text ?? ''} /></dd></div>
      <div class="tile"><dt class="text-xs font-semibold text-foam-400"><RubyText text={t(locale, 'gacha.limited.use')} /></dt><dd class="text-foam-200"><RubyText text={t(locale, 'gacha.limited.useText')} /></dd></div>
      {#if data.limited.leftover}
        {@const { points, reward } = data.limited.leftover}
        <div class="tile">
          <dt class="text-xs font-semibold text-foam-400"><RubyText text={t(locale, 'gacha.limited.end')} /></dt>
          <dd class="text-foam-200"><RubyText text={tf(locale, 'gacha.limited.endText', { n: points })} /> <a href={reward.path} class="link whitespace-nowrap"><RubyText text={costText(reward)} /></a></dd>
        </div>
      {/if}
      {#if data.limited.keptPity}
        <div class="tile"><dt class="text-xs font-semibold text-foam-400"><RubyText text={t(locale, 'gacha.limited.pity')} /></dt><dd class="text-foam-200"><RubyText text={tf(locale, 'gacha.limited.pityText', { n: data.limited.keptPity })} /></dd></div>
      {/if}
    </dl>
    <p class="mt-3 text-xs leading-5 text-foam-400"><RubyText text={t(locale, 'gacha.limited.unknown')} /></p>
  </section>

  <section id="banner-test2" class="anchor-target 3xl:col-span-2">
    <h2 class="section-title mb-1">{t(locale, 'gacha.test2')}</h2>
    <p class="mb-3 text-xs text-foam-400"><RubyText text={t(locale, 'gacha.test2Desc')} /></p>
    <div class="grid grid-cols-1 content-start gap-4 3xl:grid-cols-2">
      {#each data.banners as banner (banner.id)}
        {@const desc = display(banner.description, locale).text}
        <article id={`banner-${banner.id}`} class="panel anchor-target p-4 sm:p-5">
          {@render art(banner)}
          <div class="flex flex-wrap items-center gap-2">
            <Icon name="ticket" size={18} className="text-brass-300" />
            <h3 class="font-display text-lg text-foam-100"><RubyText text={nameOf(banner)} /></h3>
            <span class="chip">{banner.kind === 'tidemark' ? t(locale, 'nav.tidemarks') : t(locale, 'nav.characters')}</span>
          </div>
          {@render tickets(banner)}
          {#if desc}{@render rules(desc)}{/if}
          {#if banner.featured.length}
            <div class="mt-4 flex flex-wrap items-center gap-2">
              <span class="text-xs font-semibold text-brass-300">{t(locale, 'gacha.featured')}</span>
              {#each banner.featured as member (member.id)}{@render memberLink(member)}{/each}
            </div>
          {/if}
          {#if banner.firstFixed}
            <div class="mt-4 flex flex-wrap items-center gap-2">
              <span class="text-xs font-semibold text-brass-300"><RubyText text={t(locale, 'gacha.firstFixed')} /></span>
              {@render memberLink(banner.firstFixed)}
            </div>
          {/if}
          {#if banner.freePick}{@render freePick(banner.freePick)}{/if}
          {#if coveredBy[banner.id]}
            <details class="fold clear-left mt-4 rounded-lg border border-hull-600/60 bg-hull-900/30 px-3 py-2">
              <summary class="cursor-pointer text-xs text-foam-300">
                <RubyText text={tf(locale, 'gacha.samePool', { names: coveredBy[banner.id].map(nameOf).join(' + ') })} />
              </summary>
              {@render pools(banner)}
            </details>
          {:else}
            {@render pools(banner)}
          {/if}
        </article>
      {/each}
    </div>
  </section>

  {#if data.odds.length}
    <section id="gacha-sim" class="anchor-target">
      <h2 class="section-title mb-1">{t(locale, 'gsim.title')}</h2>
      <p class="mb-3 text-xs text-foam-400"><RubyText text={t(locale, 'gsim.desc')} /></p>
      <GachaSimulator banners={data.newBanners} test2={data.banners} odds={data.odds} {locale} onuse={calculate} />
    </section>

    <section id="gacha-calc" class="anchor-target">
      <h2 class="section-title mb-1">{t(locale, 'gcalc.title')}</h2>
      <p class="mb-3 text-xs text-foam-400"><RubyText text={t(locale, 'gcalc.desc')} /></p>
      <GachaCalculator bind:this={calculator} banners={data.newBanners} test2={data.banners} odds={data.odds} {locale} />
    </section>

    <section id="gacha-odds" class="anchor-target">
      <h2 class="section-title mb-1">{t(locale, 'gacha.odds.title')}</h2>
      <p class="mb-3 text-xs text-foam-400"><RubyText text={t(locale, 'gacha.odds.desc')} /></p>
      <div class="grid gap-4 lg:grid-cols-2">
        {#each data.odds as curve (curve.id)}
          <div class="panel p-4">
            <div class="flex flex-wrap items-center gap-2">
              <h3 id="odds-{curve.id}" class="font-display text-base text-foam-100"><RubyText text={t(locale, CURVE_TITLE[curve.id as keyof typeof CURVE_TITLE])} /></h3>
              {#if curve.id !== 'new'}<span class="chip">{t(locale, 'gacha.test2')}</span>{/if}
            </div>
            <p class="mt-0.5 text-2xs text-foam-500"><RubyText text={curve.banners.map((banner: any) => display(banner.name, locale).text).filter(Boolean).join(' · ')} /></p>
            <dl class="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-3">
              <div><dt class="text-foam-500"><RubyText text={t(locale, 'gacha.odds.base')} /></dt><dd class="text-foam-100 tabular-nums">{pct(curve.base)}</dd></div>
              <div><dt class="text-foam-500">{t(locale, 'gacha.odds.soft')}</dt><dd class="text-foam-100 tabular-nums">{curve.softStart ? tf(locale, 'gacha.odds.softValue', { n: curve.softStart, step: pct(curve.step) }) : t(locale, 'gacha.odds.none')}</dd></div>
              <div><dt class="text-foam-500">{t(locale, 'gacha.odds.hard')}</dt><dd class="text-foam-100 tabular-nums">{curve.hard}</dd></div>
              <div><dt class="text-foam-500">{t(locale, 'gacha.odds.expected')}</dt><dd class="text-brass-300 tabular-nums">{numberFormat(locale, 1, 1).format(curve.expected)}</dd></div>
              <div><dt class="text-foam-500">{t(locale, 'gacha.odds.rate')}</dt><dd class="text-foam-100 tabular-nums">{pct(curve.rate, 2)}</dd></div>
              <div><dt class="text-foam-500">{t(locale, 'gacha.odds.median')}</dt><dd class="text-foam-100 tabular-nums">{curve.median}</dd></div>
            </dl>
            <p class="mt-3 text-2xs font-semibold uppercase tracking-wide text-foam-500"><RubyText text={t(locale, 'gacha.odds.reach')} /></p>
            <ul class="mt-1 flex flex-wrap gap-x-1 gap-y-1.5 text-xs">
              {#each MARKS as mark, step (mark)}
                <li class="flex items-center gap-1">{#if step}<span class="chevrons" aria-hidden="true"></span>{/if}<span class="chip">{pct(mark, 0)} · {tf(locale, 'gacha.odds.byPull', { n: reachBy(curve, mark) })}</span></li>
              {/each}
            </ul>
            <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users scroll it) -->
            <div class="mt-3 max-h-72 overflow-y-auto rounded border border-hull-600/50" role="region" aria-labelledby="odds-{curve.id}" tabindex="0">
              <table class="w-full text-xs tabular-nums">
                <thead class="sticky top-0 bg-hull-850 text-2xs uppercase tracking-wide text-foam-500">
                  <tr><th class="p-2 text-left">{t(locale, 'gacha.odds.pull')}</th><th class="p-2 text-right">{t(locale, 'gacha.odds.chance')}</th><th class="p-2 text-right">{t(locale, 'gacha.odds.cumulative')}</th></tr>
                </thead>
                <tbody>
                  {#each curveRows(curve) as row (row.pull)}
                    <tr class="border-t border-hull-700/40">
                      <td class="p-2 text-foam-200">{row.pull === 1 && curve.softStart ? `1–${curve.softStart - 1}` : row.pull === 1 ? `1–${curve.hard - 1}` : row.pull}</td>
                      <td class="p-2 text-right text-foam-100">{pct(row.chance)}</td>
                      <td class="p-2 text-right text-foam-400">{pct(row.pull === 1 ? (curve.pulls[(curve.softStart ?? curve.hard) - 2]?.cumulative ?? row.cumulative) : row.cumulative)}</td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          </div>
        {/each}
      </div>
    </section>
  {/if}
</div>
