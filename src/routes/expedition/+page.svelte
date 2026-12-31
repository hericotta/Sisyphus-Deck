<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import Portrait from '#lib/components/Portrait.svelte';
  import Milestones from '#lib/components/Milestones.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import ListFilter from '#lib/components/ListFilter.svelte';
  import NoMatch from '#lib/components/NoMatch.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import ShowMore from '#lib/components/ShowMore.svelte';
  import ClampText from '#lib/components/ClampText.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { matchesQuery } from '#lib/search-text';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let ex = $derived(data.expedition ?? {});
  const text = (value: any) => display(value, locale).text;
  let title = $derived(text(ex.name) ?? t(locale, 'nav.expedition'));

  let query = $state('');
  let breakthroughs: any[] = $derived(ex.breakthroughs?.items ?? []);
  let shownBreakthroughs = $derived(
    breakthroughs.filter((item) => matchesQuery(`${text(item.name) ?? ''} ${text(item.description) ?? ''} ${text(item.hero?.name) ?? ''}`, query))
  );
  // Long list: first rows only until expanded or filtered.
  const LIMIT = 9;
  let allShown = $state(false);
  const ENEMY_LIMIT = 6;
  let allEnemies = $state(false);
  let visibleBreakthroughs = $derived(allShown || query ? shownBreakthroughs : shownBreakthroughs.slice(0, LIMIT));
  const lines = (value: any) => (text(value) ?? '').split(/\n|\\n/).map((line) => line.replace(/^·\s*/, '').trim()).filter(Boolean);
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="modes" microLabel={t(locale, 'domain.modes.micro')} {title} description={t(locale, 'expedition.subtitle')} />

<SectionNav
  paged
  label={t(locale, 'common.onThisPage')}
  items={[
    { id: 'ex-overview', label: t(locale, 'expedition.overview') },
    { id: 'ex-stages', label: t(locale, 'expedition.stages'), count: ex.stages?.length ?? 0 },
    { id: 'ex-challenges', label: t(locale, 'expedition.challenges'), count: ex.challenges?.length ?? 0 },
    { id: 'ex-endless', label: t(locale, 'expedition.endless') },
    { id: 'ex-rewards', label: t(locale, 'mini.title'), count: ex.milestones?.length ?? 0 },
    { id: 'ex-crew', label: t(locale, 'expedition.crew'), count: ex.crew?.length ?? 0 },
    { id: 'ex-enemies', label: t(locale, 'expedition.enemies'), count: ex.enemies?.length ?? 0 },
    { id: 'ex-map', label: t(locale, 'expedition.map'), count: ex.mapEvents?.length ?? 0 },
    { id: 'ex-breakthroughs', label: t(locale, 'expedition.breakthroughs'), count: breakthroughs.length }
  ]}
/>

<div class="parts space-y-6">
  <section id="ex-overview" class="panel anchor-target map-card p-4 sm:p-5">
    <ContourLines />
    {#if text(ex.kicker)}<p class="leading-none"><span class="news-tag"><RubyText text={text(ex.kicker)} /></span></p>{/if}
    {#if text(ex.slogan)}<p class="mt-2 font-display text-lg leading-7 text-foam-100"><RubyText text={text(ex.slogan)} /></p>{/if}
    <div class="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
      <div class="space-y-2 text-sm leading-6 text-foam-300">
        {#if r2Src(ex.screenSrc)}<img class="event-shot" src={r2Src(ex.screenSrc)} alt="" width="512" height="292" loading="lazy" decoding="async" />{/if}
        {#each lines(ex.rules) as line, index (index)}<p><RubyText text={line} /></p>{/each}
        {#if text(ex.levelRules)}<p class="text-foam-400"><RubyText text={text(ex.levelRules)} /></p>{/if}
      </div>
      <div class="torn-ticket self-start">
        <p class="ticket ticket-edge px-4 pb-2.5 pt-3.5 text-2xs font-bold uppercase tracking-wide">{t(locale, 'expedition.stars')}</p>
        <ul class="ticket ticket-edge space-y-1 px-4 pb-4 pt-3 text-sm">
          {#each ex.stars ?? [] as star (star.stars)}
            <li class="flex items-center gap-2"><span class="w-12 shrink-0"><RubyText text={'★'.repeat(star.stars)} /></span><RubyText text={text(star.condition)} /></li>
          {/each}
        </ul>
      </div>
    </div>
    <p class="mt-4 flex items-start gap-2 text-xs text-foam-500"><Icon name="info" size={14} className="mt-0.5 shrink-0" /><RubyText text={t(locale, 'event.sourceNote')} /></p>
  </section>

  <section id="ex-stages" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'expedition.stages')}</h2>
    <ol class="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-3">
      {#each ex.stages ?? [] as stage (stage.no)}
        <li class="panel overflow-hidden p-3.5">
          {#if r2Src(stage.mapSrc)}<img src={stage.mapSrc} alt="" width="2048" height="1152" loading="lazy" decoding="async" class="-mx-3.5 -mt-3.5 mb-3 aspect-video w-[calc(100%+1.75rem)] max-w-none border-b border-hull-600/60 object-cover" />{/if}
          <div class="numbered-head">
            <p class="text-2xs font-semibold uppercase tracking-wide text-foam-500">{tf(locale, 'expedition.stageNo', { 0: stage.no })}</p>
            <p class="mt-0.5 font-display text-base text-foam-100"><RubyText text={text(stage.name)} /></p>
            <span class="numeral" aria-hidden="true">{String(stage.no).padStart(2, '0')}</span>
          </div>
          {#if text(stage.intro)}<ClampText text={text(stage.intro) ?? ''} lines={2} {locale} class="mt-1.5 text-sm leading-6 text-foam-400" />{/if}
          {#if text(stage.tip)}<p class="mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-brass-300"><Icon name="info" size={12} className="mt-0.5 shrink-0" /><RubyText text={text(stage.tip)} /></p>{/if}
        </li>
      {/each}
    </ol>
  </section>

  <section id="ex-challenges" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'expedition.challenges')}</h2>
    {#if text(ex.challengeNote)}<p class="mb-3 text-sm leading-6 text-foam-400"><RubyText text={text(ex.challengeNote)} /></p>{/if}
    <div class="grid gap-4 xl:grid-cols-3">
      {#each ex.challenges ?? [] as challenge (challenge.no)}
        <article class="panel flex flex-col overflow-hidden p-4">
          {#if r2Src(challenge.mapSrc)}<img src={challenge.mapSrc} alt="" width="616" height="360" loading="lazy" decoding="async" class="-mx-4 -mt-4 mb-3 aspect-video w-[calc(100%+2rem)] max-w-none border-b border-hull-600/60 object-cover" />{/if}
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-2xs font-semibold uppercase tracking-wide text-foam-500">{tf(locale, 'expedition.challengeNo', { 0: challenge.no })}</span>
            {#if text(challenge.difficulty)}<span class="chip chip-gold ml-auto text-2xs"><RubyText text={text(challenge.difficulty)} /></span>{/if}
          </div>
          <h3 class="mt-1 font-display text-lg text-foam-100"><RubyText text={text(challenge.name)} /></h3>
          {#if text(challenge.mechanic)}<p class="mt-1 text-xs text-brass-300"><RubyText text={text(challenge.mechanic)} /></p>{/if}
          {#if text(challenge.intro)}<ClampText text={text(challenge.intro) ?? ''} {locale} class="mt-2 text-sm leading-6 text-foam-300" />{/if}
          <details class="fold mt-3 rounded-lg border border-crimson-500/30 bg-crimson-500/5 p-3">
            <summary class="cursor-pointer">
              <span class="min-w-0">
                <span class="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wide text-crimson-300"><Icon name="monster" size={12} />{t(locale, 'expedition.boss')}</span>
                <span class="block font-medium text-foam-100"><RubyText text={text(challenge.boss?.name)} /></span>
              </span>
              {#if challenge.boss?.phases?.length}<span class="ml-auto shrink-0 whitespace-nowrap text-2xs tabular-nums text-foam-500">{t(locale, 'expedition.phases')} · {challenge.boss.phases.length}</span>{/if}
            </summary>
            {#if text(challenge.boss?.quip)}<p class="mt-2 text-xs italic leading-5 text-foam-400"><RubyText text={text(challenge.boss.quip)} /></p>{/if}
            {#if text(challenge.boss?.mechanic)}<p class="mt-1.5 text-xs leading-5 text-brass-300"><RubyText text={text(challenge.boss.mechanic)} /></p>{/if}
            <ol class="mt-2 space-y-2">
              {#each challenge.boss?.phases ?? [] as phase, index (index)}
                <li class="text-xs leading-5">
                  <span class="font-semibold text-foam-200"><RubyText text={text(phase.name)} /></span>
                  <span class="block text-foam-400"><RubyText text={text(phase.text)} /></span>
                </li>
              {/each}
            </ol>
          </details>
          {#if challenge.hints?.length}
            <details class="fold mt-3 text-sm">
              <summary class="cursor-pointer text-xs font-semibold text-brass-300">{t(locale, 'expedition.hints')}</summary>
              <div class="mt-2 space-y-2 text-xs leading-5 text-foam-400">
                {#each challenge.hints as hint, index (index)}<p><RubyText text={text(hint)} /></p>{/each}
              </div>
            </details>
          {/if}
        </article>
      {/each}
    </div>
  </section>

  <section id="ex-endless" class="panel anchor-target map-card p-4 sm:p-5">
    <ContourLines />
    <div class="flex flex-wrap items-center gap-2">
      <Icon name="helm" size={18} className="text-brass-300" />
      <h2 class="font-display text-lg text-foam-100"><RubyText text={text(ex.endless?.name) ?? t(locale, 'expedition.endless')} /></h2>
    </div>
    <div class={r2Src(ex.endless?.mapSrc) ? 'mt-3 grid items-start gap-4 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]' : ''}>
    {#if r2Src(ex.endless?.mapSrc)}<img src={ex.endless.mapSrc} alt="" width="616" height="360" loading="lazy" decoding="async" class="w-full rounded-md border border-hull-600/60" />{/if}
    <div>
    <ul class="space-y-1.5 text-sm leading-6 text-foam-300">
      {#each lines(ex.endless?.rules) as line, index (index)}
        <li class="flex items-start gap-2"><Icon name="check" size={14} className="mt-1 shrink-0 text-brass-300" /><RubyText text={line} /></li>
      {/each}
    </ul>
    <div class="mt-3 flex flex-wrap gap-1.5 text-2xs">
      {#each [ex.endless?.unlock, ex.endless?.attempts, ex.endless?.reset] as note, index (index)}
        {#if text(note)}<span class="chip"><RubyText text={text(note)} /></span>{/if}
      {/each}
    </div>
    </div>
    </div>
  </section>

  <section id="ex-rewards" class="anchor-target"><Milestones items={ex.milestones ?? []} {locale} /></section>

  <section id="ex-crew" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'expedition.crew')}</h2>
    <ul class="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
      {#each ex.crew ?? [] as member (member.heroId)}
        <li class="panel flex flex-col p-3.5">
          <div class="flex items-center gap-2.5">
            <Portrait src={member.iconSrc} size={44} />
            <div class="min-w-0">
              <a href={member.path} class="-my-1 inline-block py-1 font-display text-base text-foam-100 hover:text-crimson-300"><RubyText text={text(member.name)} /></a>
              {#if text(member.title)}<span class="block text-2xs font-semibold uppercase tracking-wide text-brass-300"><RubyText text={text(member.title)} /></span>{/if}
            </div>
          </div>
          {#if text(member.description)}<ClampText text={text(member.description) ?? ''} {locale} class="mt-1.5 text-sm leading-6 text-foam-400" />{/if}
        </li>
      {/each}
    </ul>
    {#if text(ex.crewUnlock)}<p class="mt-2 flex items-center gap-1.5 text-xs text-foam-500"><Icon name="lock" size={12} /><RubyText text={text(ex.crewUnlock)} /></p>{/if}
  </section>

  <section id="ex-enemies" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'expedition.enemies')}</h2>
    <ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
      {#each allEnemies ? (ex.enemies ?? []) : (ex.enemies ?? []).slice(0, ENEMY_LIMIT) as enemy (enemy.id)}
        <li class="panel p-3.5">
          <p class="flex items-center gap-2.5 font-medium text-foam-100"><Portrait src={enemy.iconSrc} size={44} icon="monster" /><RubyText text={text(enemy.name)} /></p>
          {#if text(enemy.quip)}<p class="mt-1 text-sm italic leading-6 text-foam-400"><RubyText text={text(enemy.quip)} /></p>{/if}
          {#if text(enemy.tip)}<p class="mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-brass-300"><Icon name="info" size={12} className="mt-0.5 shrink-0" /><RubyText text={text(enemy.tip)} /></p>{/if}
          {#if enemy.phases?.length}
            <details class="fold mt-1.5 text-xs">
              <summary class="cursor-pointer text-2xs font-semibold text-foam-300">{t(locale, 'expedition.phases')} · {enemy.phases.length}</summary>
              <ul class="mt-1 space-y-1 leading-5 text-foam-400">
                {#each enemy.phases as phase, index (index)}<li><RubyText text={text(phase)} /></li>{/each}
              </ul>
            </details>
          {/if}
        </li>
      {/each}
    </ul>
    <ShowMore bind:expanded={allEnemies} total={ex.enemies?.length ?? 0} limit={ENEMY_LIMIT} {locale} />
  </section>

  <section id="ex-map" class="anchor-target">
    <h2 class="section-title mb-3">{t(locale, 'expedition.map')}</h2>
    <p class="mb-3 text-sm leading-6 text-foam-400"><RubyText text={t(locale, 'expedition.mapNote')} /></p>
    <ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {#each ex.mapEvents ?? [] as event (event.id)}
        <li class="panel p-3.5">
          <h3 class="font-medium text-foam-100"><RubyText text={text(event.name)} /></h3>
          <p class="mt-1 text-sm leading-6 text-foam-400"><RubyText text={text(event.description)} /></p>
        </li>
      {/each}
    </ul>
  </section>

  <section id="ex-breakthroughs" class="anchor-target">
    <h2 class="section-title mb-3"><RubyText text={t(locale, 'expedition.breakthroughs')} /></h2>
    <div class="panel mb-3 space-y-2 p-4 text-sm leading-6 text-foam-300">
      {#each ex.breakthroughs?.guide ?? [] as line, index (index)}<p><RubyText text={text(line)} /></p>{/each}
      <div class="flex flex-wrap items-center gap-1.5 pt-1 text-2xs">
        <span class="text-foam-500">{t(locale, 'expedition.tiers')}:</span>
        {#each ex.breakthroughs?.tiers ?? [] as tier, index (index)}<span class="chip"><RubyText text={text(tier)} /></span>{/each}
        <span class="ml-2 text-foam-500">{t(locale, 'expedition.categories')}:</span>
        {#each ex.breakthroughs?.categories ?? [] as category, index (index)}<span class="chip"><RubyText text={text(category)} /></span>{/each}
      </div>
    </div>
    <div class="mb-3"><ListFilter bind:value={query} placeholder={t(locale, 'expedition.filter')} shown={shownBreakthroughs.length} total={breakthroughs.length} /></div>
    <ul class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
      {#each visibleBreakthroughs as item (item.id)}
        <li class="tile">
          <div class="flex flex-wrap items-center gap-2">
            {#if item.iconSrc}<Portrait src={item.iconSrc} size={40} />{/if}
            <span class="min-w-0 font-medium text-foam-100"><RubyText text={text(item.name)} /></span>
            {#if item.hero}<a href={item.hero.path} class="chip chip-ember ml-auto text-2xs">{t(locale, 'expedition.crewOnly')}: <RubyText text={text(item.hero.name)} /></a>{/if}
          </div>
          <p class="mt-1 text-xs leading-5 text-foam-400"><RubyText text={text(item.description)} /></p>
        </li>
      {:else}
        <li class="col-span-full"><NoMatch {locale} {query} onreset={() => (query = '')} /></li>
      {/each}
    </ul>
    {#if !query}<ShowMore bind:expanded={allShown} total={breakthroughs.length} limit={LIMIT} {locale} />{/if}
  </section>
</div>
