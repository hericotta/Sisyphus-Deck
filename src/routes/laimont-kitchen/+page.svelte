<script lang="ts">
  import { r2Src } from '#lib/assets';
  import Portrait from '#lib/components/Portrait.svelte';
  import ChoiceList from '#lib/components/ChoiceList.svelte';
  import { t, tf, type Locale, type TranslationKey } from '#lib/i18n';
  import { display, quoted } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import RewardList from '#lib/components/RewardList.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import ShowMore from '#lib/components/ShowMore.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let lk = $derived(data.kitchen ?? {});
  const text = (value: any) => display(value, locale).text;
  const lines = (value: any) => (text(value) ?? '').split(/\n|\\n/).map((line) => line.trim()).filter(Boolean);
  const tips = (value: any) => (text(value) ?? '').split(/\s·\s|\n/).map((line) => line.trim()).filter(Boolean);
  let title = $derived(text(lk.name) ?? t(locale, 'nav.laimontKitchen'));
  let saleGoods: any[] = $derived((lk.goods ?? []).filter((good: any) => good.sale));
  let eventGoods: any[] = $derived((lk.goods ?? []).filter((good: any) => !good.mainGame));
  let otherGoods: any[] = $derived((lk.goods ?? []).filter((good: any) => good.mainGame && !good.sale));
  const ENEMY_LIMIT = 9;
  let allEnemies = $state(false);
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="modes" microLabel={t(locale, 'domain.modes.micro')} {title} description={t(locale, 'lk.subtitle')} />

<SectionNav
  paged
  label={t(locale, 'common.onThisPage')}
  items={[
    { id: 'lk-overview', label: t(locale, 'event.overview') },
    { id: 'lk-stations', label: t(locale, 'lk.stations'), count: lk.stations?.length ?? 0 },
    { id: 'lk-menu', label: t(locale, 'lk.menu') },
    { id: 'lk-shop', label: t(locale, 'lk.shop'), count: lk.goods?.length ?? 0 },
    { id: 'lk-guests', label: t(locale, 'lk.guests'), count: (lk.heroGuests?.length ?? 0) + (lk.enemyGuests?.length ?? 0) },
    { id: 'lk-story', label: t(locale, 'lk.story') }
  ]}
/>

<div class="parts space-y-6">
  <section id="lk-overview" class="panel anchor-target map-card p-4 sm:p-5">
    <ContourLines />
    {#if text(lk.time)}<p class="leading-none"><span class="news-tag"><RubyText text={text(lk.time)} /></span></p>{/if}
    {#if text(lk.slogan)}<p class="mt-2 font-display text-lg leading-7 text-foam-100"><RubyText text={text(lk.slogan)} /></p>{/if}
    <div class="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
      <div class="space-y-2 text-sm leading-6 text-foam-300">
        {#if r2Src(lk.screenSrc)}<img class="event-shot" src={r2Src(lk.screenSrc)} alt="" width="512" height="292" loading="lazy" decoding="async" />{/if}
        {#if text(lk.intro)}<p class="text-foam-200"><RubyText text={text(lk.intro)} /></p>{/if}
        {#each lines(lk.rules) as line, index (index)}<p><RubyText text={line} /></p>{/each}
      </div>
      <div class="torn-ticket self-start">
        <div class="ticket ticket-edge px-4 pb-3.5 pt-3.5">
          <p class="text-2xs font-bold uppercase tracking-wide">{t(locale, 'lk.scoring')}</p>
          <div class="mt-1.5 flex flex-wrap gap-1.5 text-2xs">{#each lk.scoring ?? [] as item, index (index)}<span class="chip"><RubyText text={text(item)} /></span>{/each}</div>
        </div>
        <div class="ticket ticket-edge px-4 pb-4 pt-3">
          <p class="text-2xs font-bold uppercase tracking-wide">{t(locale, 'lk.grades')}</p>
          <ol class="mt-1.5 space-y-1 text-sm">
            {#each [...(lk.grades ?? [])].reverse() as grade (grade.grade)}
              <li class="flex items-center gap-2"><span class="w-12 shrink-0"><RubyText text={grade.grade ? '★'.repeat(grade.grade) : '—'} /></span><RubyText text={text(grade.name)} /></li>
            {/each}
          </ol>
        </div>
      </div>
    </div>
    <p class="mt-4 flex items-start gap-2 text-xs text-foam-500"><Icon name="info" size={14} className="mt-0.5 shrink-0" /><RubyText text={t(locale, 'event.sourceNote')} /></p>
  </section>

  <section id="lk-stations" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'lk.stations')}</h2>
    <ol class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
      {#each lk.stations ?? [] as station, index (station.id)}
        <li class="panel overflow-hidden p-4">
          {#if r2Src(station.sceneSrc)}<img src={station.sceneSrc} alt="" width="2048" height="922" loading="lazy" decoding="async" class="-mx-4 -mt-4 mb-3 h-auto w-[calc(100%+2rem)] max-w-none border-b border-hull-600/60" />{/if}
          <p class="flex items-center gap-2 font-display text-base text-foam-100">
            <span class="numeral order-last ml-auto h-9 w-14 shrink-0 text-right contain-strict">{String(index + 1).padStart(2, '0')}</span><RubyText text={text(station.name)} />
          </p>
          <ul class="mt-2 space-y-1.5 text-sm leading-6 text-foam-300">
            {#each tips(station.tip) as tip, tipIndex (tipIndex)}
              <li class="flex items-start gap-2"><Icon name="check" size={14} className="mt-1 shrink-0 text-brass-300" /><RubyText text={tip} /></li>
            {/each}
          </ul>
        </li>
      {/each}
    </ol>
  </section>

  <section id="lk-menu" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'lk.menu')}</h2>
    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {#each lk.menu ?? [] as course (course.id)}
        <article class="panel p-4">
          <h3 class="font-display text-base text-foam-100"><RubyText text={text(course.name)} /></h3>
          {#each course.groups as group (group.id)}
            <p class="mt-3 text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, `lk.group.${group.id}` as TranslationKey)}</p>
            <div class="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
              {#each group.items as item (item.id)}<span class={r2Src(item.iconSrc) ? 'reward-chip py-1 pl-1' : 'chip'}>{#if r2Src(item.iconSrc)}<span class="dish"><img src={item.iconSrc} alt="" width="30" height="30" loading="lazy" decoding="async" /></span>{/if}<RubyText text={text(item.name)} /></span>{/each}
            </div>
          {/each}
        </article>
      {/each}
    </div>
  </section>

  <section id="lk-shop" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'lk.shop')}</h2>
    {#if lk.shopTabs?.length}
      <p class="mb-3 flex flex-wrap items-center gap-1.5 text-2xs"><span class="text-foam-500">{t(locale, 'lk.shopTabs')}:</span>{#each lk.shopTabs as tab, index (index)}<span class="chip"><RubyText text={text(tab)} /></span>{/each}</p>
    {/if}
    {#each [{ label: 'lk.shopMain', items: saleGoods }, { label: 'lk.shopEvent', items: eventGoods }, { label: 'lk.shopNotSold', items: otherGoods }] as block (block.label)}
      {#if block.items.length}
        <h3 class="mb-2 mt-4 text-sm font-semibold text-foam-200"><RubyText text={t(locale, block.label as TranslationKey)} /> <span class="text-foam-500 tabular-nums">· {block.items.length}</span></h3>
        <ul class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
          {#each block.items as good (good.id)}
            <li class="tile">
              {#if good.sale}
                <RewardList rewards={good.sale.rewards} {locale} />
                <p class="mt-2 flex flex-wrap gap-1.5 text-2xs"><span class="chip chip-gold">{tf(locale, 'lk.cost', { n: good.sale.cost })}</span><span class="chip"><RubyText text={tf(locale, good.sale.cycle === 'month' ? 'lk.perMonth' : 'lk.perWeek', { n: good.sale.limit })} /></span></p>
              {:else}<p class="font-medium text-foam-100"><RubyText text={text(good.name)} /></p>{/if}
              {#if text(good.description)}<p class="mt-1 text-xs leading-5 text-foam-400"><RubyText text={text(good.description)} /></p>{/if}
            </li>
          {/each}
        </ul>
      {/if}
    {/each}
    {#if text(lk.shopNote)}<p class="mt-2 flex items-center gap-1.5 text-xs text-foam-500"><Icon name="info" size={12} /><RubyText text={text(lk.shopNote)} /></p>{/if}
  </section>

  <section id="lk-guests" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'lk.guests')}</h2>
    {#if lk.tiers?.length}
      <p class="mb-3 flex flex-wrap items-center gap-1.5 text-2xs">
        <span class="text-foam-500">{t(locale, 'lk.tiers')}:</span>
        {#each lk.tiers as tier, index (index)}{#if index}<span class="text-foam-600">→</span>{/if}<span class="chip"><RubyText text={text(tier)} /></span>{/each}
      </p>
    {/if}
    <h3 class="mb-2 text-sm font-semibold text-foam-200">{t(locale, 'lk.heroGuests')} <span class="text-foam-500 tabular-nums">· {lk.heroGuests?.length ?? 0}</span></h3>
    <ul class="grid gap-2 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
      {#each lk.heroGuests ?? [] as guest (guest.id)}
        <li class="panel flex items-start gap-3 p-3.5">
          <Portrait src={guest.iconSrc} size={48} />
          <div class="min-w-0">
            {#if guest.path}<a href={guest.path} class="font-display text-base text-foam-100 hover:text-crimson-300"><RubyText text={text(guest.name)} /></a>{:else}<p class="font-display text-base text-foam-100"><RubyText text={text(guest.name)} /></p>{/if}
            <p class="mt-0.5 text-sm italic leading-5 text-foam-400"><RubyText text={quoted(text(guest.line) ?? '', locale)} /></p>
          </div>
        </li>
      {/each}
    </ul>
    <h3 class="mb-2 mt-5 text-sm font-semibold text-foam-200">{t(locale, 'lk.enemyGuests')} <span class="text-foam-500 tabular-nums">· {lk.enemyGuests?.length ?? 0}</span></h3>
    {#if text(lk.enemyGreet)}<p class="mb-2 text-sm text-brass-300"><RubyText text={text(lk.enemyGreet)} /></p>{/if}
    <ul class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
      {#each allEnemies ? (lk.enemyGuests ?? []) : (lk.enemyGuests ?? []).slice(0, ENEMY_LIMIT) as guest (guest.id)}
        <li class="tile flex items-start gap-3">
          <Portrait src={guest.iconSrc} size={44} icon="monster" />
          <div class="min-w-0">
            {#if guest.path}<a href={guest.path} class="font-medium text-foam-100 hover:text-crimson-300"><RubyText text={text(guest.name)} /></a>{:else}<p class="font-medium text-foam-100"><RubyText text={text(guest.name)} /></p>{/if}
            {#if text(guest.line)}<p class="mt-1 text-xs italic leading-5 text-foam-400"><RubyText text={text(guest.line)} /></p>{/if}
          </div>
        </li>
      {/each}
    </ul>
    <ShowMore bind:expanded={allEnemies} total={lk.enemyGuests?.length ?? 0} limit={ENEMY_LIMIT} {locale} />
  </section>

  <section id="lk-story" class="panel anchor-target p-4 sm:p-5">
    <h2 class="font-display text-lg text-foam-100">{t(locale, 'lk.story')}</h2>
    <details class="fold mt-3" open>
      <summary class="cursor-pointer text-xs font-semibold text-brass-300">{t(locale, 'lk.storyIntro')}</summary>
      <div class="mt-2 space-y-2 text-sm leading-6 text-foam-300">{#each lk.story?.intro ?? [] as line, index (index)}<p><RubyText text={text(line)} /></p>{/each}</div>
    </details>
    <details class="fold mt-3">
      <summary class="cursor-pointer text-xs font-semibold text-brass-300">{t(locale, 'lk.storyEnding')}{#if text(lk.story?.endTitle)} · <RubyText text={text(lk.story.endTitle)} />{/if}</summary>
      <div class="mt-2 space-y-2 text-sm leading-6 text-foam-300">
        {#each lk.story?.ending ?? [] as line, index (index)}<p><RubyText text={text(line)} /></p>{/each}
        {#if lk.story?.choices?.length}
          <div class="max-w-xl"><ChoiceList options={lk.story.choices.map((choice: any) => text(choice.option) ?? '')} replies={lk.story.choices.map((choice: any) => text(choice.reply))} {locale} label={t(locale, 'lk.choice')} /></div>
        {/if}
        {#if text(lk.story?.finale)}<p class="text-foam-200"><RubyText text={text(lk.story.finale)} /></p>{/if}
      </div>
    </details>
  </section>
</div>

<style>
  /* Cut-out food of every shape: shown whole, not cropped to a square. */
  .dish {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 1.875rem;
    height: 1.875rem;
  }
  .dish img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
</style>
