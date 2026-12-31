<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import Milestones from '#lib/components/Milestones.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let game = $derived(data.game ?? {});
  const text = (value: any) => display(value, locale).text;
  const lines = (value: any) => (text(value) ?? '').split(/\n|\\n/).map((line) => line.trim()).filter(Boolean);
  let title = $derived(text(game.name) ?? t(locale, 'nav.blockGame'));
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="modes" microLabel={t(locale, 'domain.modes.micro')} {title} description={t(locale, 'bg.subtitle')} />

<div class="space-y-6">
  <section class="panel map-card p-4 sm:p-5">
    <ContourLines />
    {#if text(game.time)}<p class="leading-none"><span class="news-tag"><RubyText text={text(game.time)} /></span></p>{/if}
    {#if text(game.intro)}<p class="mt-2 font-display text-lg leading-7 text-foam-100"><RubyText text={text(game.intro)} /></p>{/if}
    <div class="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
      <div>
        {#if r2Src(game.screenSrc)}<img class="event-shot" src={r2Src(game.screenSrc)} alt="" width="512" height="292" loading="lazy" decoding="async" />{/if}
        <h2 class="text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'bg.rules')}</h2>
        <div class="mt-1 space-y-2 text-sm leading-6 text-foam-300">
          {#each lines(game.rules) as line, index (index)}<p><RubyText text={line} /></p>{/each}
        </div>
      </div>
      {#if text(game.startTip)}<div class="torn-ticket self-start"><p class="ticket ticket-edge px-5 py-4 text-balance text-sm font-semibold leading-6"><RubyText text={text(game.startTip)} /></p></div>{/if}
    </div>
    <p class="mt-4 flex items-start gap-2 text-xs text-foam-500"><Icon name="info" size={14} className="mt-0.5 shrink-0" /><RubyText text={t(locale, 'event.sourceNote')} /></p>
  </section>

  <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
    <section class="panel p-4">
      <h2 class="font-display text-base text-foam-100">{t(locale, 'bg.props')}</h2>
      <div class="mt-2 flex flex-wrap gap-1.5 text-xs">{#each game.props ?? [] as prop, index (index)}<span class="chip"><RubyText text={text(prop)} /></span>{/each}</div>
      {#if text(game.loseTip)}<p class="mt-2 text-xs leading-5 text-foam-400"><RubyText text={text(game.loseTip)} /></p>{/if}
    </section>
    <section class="panel p-4">
      <h2 class="font-display text-base text-foam-100">{t(locale, 'bg.fail')}</h2>
      <ul class="mt-2 space-y-1 text-sm text-foam-300">{#each game.fail ?? [] as item, index (index)}<li class="flex items-center gap-2"><Icon name="monster" size={12} className="text-crimson-300" /><RubyText text={text(item)} /></li>{/each}</ul>
    </section>
    <section class="panel p-4">
      <h2 class="font-display text-base text-foam-100">{t(locale, 'bg.help')}</h2>
      <ul class="mt-2 space-y-1.5 text-sm text-foam-300">
        {#each [game.rescue, game.revive] as help, index (index)}
          {#if text(help?.name)}<li><span class="chip chip-gold text-2xs"><RubyText text={text(help.name)} /></span> <span class="text-xs text-foam-400"><RubyText text={text(help.done)} /></span></li>{/if}
        {/each}
      </ul>
    </section>
    <section class="panel p-4">
      <h2 class="font-display text-base text-foam-100"><RubyText text={text(game.reward?.title)} /></h2>
      {#if text(game.reward?.text)}<p class="mt-2 text-sm leading-6 text-foam-300"><RubyText text={text(game.reward.text)} /></p>{/if}
    </section>
    <section class="panel p-4">
      <h2 class="font-display text-base text-foam-100"><RubyText text={text(game.modes?.title) ?? t(locale, 'bg.modes')} /></h2>
      <div class="mt-2 flex flex-wrap gap-1.5 text-xs">{#each game.modes?.items ?? [] as mode, index (index)}<span class="chip"><RubyText text={text(mode)} /></span>{/each}</div>
      {#if text(game.shake?.name)}<p class="mt-3 text-xs leading-5 text-foam-400"><span class="font-semibold text-foam-200"><RubyText text={text(game.shake.name)} />:</span> <RubyText text={text(game.shake.tip)} /></p>{/if}
    </section>
  </div>

  {#if game.collection?.figures?.length}
    <section class="panel p-4 sm:p-5">
      <h2 class="section-title"><RubyText text={text(game.collection.title)} /> <span class="text-sm font-normal tabular-nums text-foam-500">· {game.collection.figures.length}</span></h2>
      {#if text(game.collection.how)}<p class="mt-1 text-xs leading-5 text-foam-400"><RubyText text={text(game.collection.how)} /></p>{/if}
      <ul class="mt-3 grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))]">
        {#each game.collection.figures as figure (figure.id)}
          <li>
            <a href={figure.path} class="tile grid h-full content-start justify-items-center gap-1 p-1.5 text-center text-2xs leading-4 sm:p-2 sm:text-xs text-foam-200 transition-colors hover:border-crimson-500/50 hover:text-crimson-300">
              <img src={r2Src(figure.iconSrc)} alt="" width="171" height="256" loading="lazy" decoding="async" class="h-16 w-full object-contain sm:h-24" />
              <RubyText text={text(figure.name)} />
            </a>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  <section><Milestones items={game.milestones ?? []} {locale} /></section>
</div>
