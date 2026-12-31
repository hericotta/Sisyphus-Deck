<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, quoted } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let hunt = $derived(data.games?.hunt ?? {});
  let claw = $derived(data.games?.claw ?? {});
  let spring = $derived(data.games?.spring ?? {});
  const text = (value: any) => display(value, locale).text ?? '';
  // The rules of the claw machine come as one text with a "· " before each of them.
  const lines = (values: any[] = []) => values.flatMap((value) => text(value).split('\n')).map((line) => line.replace(/^[·・]\s*/, '').trim()).filter(Boolean);
</script>

{#snippet rules(items: string[])}
  <ul class="mt-3 space-y-2 text-sm leading-6 text-foam-300">
    {#each items as line, index (index)}<li class="flex items-start gap-2"><Icon name="check" size={14} className="mt-1 shrink-0 text-brass-300" /><span class="min-w-0"><RubyText text={line} /></span></li>{/each}
  </ul>
{/snippet}

{#snippet chips(label: string, items: any[])}
  <h4 class="mt-4 text-2xs font-semibold uppercase tracking-wide text-foam-500"><RubyText text={label} /> <span class="tabular-nums">· {items.length}</span></h4>
  <ul class="mt-1.5 flex flex-wrap gap-1.5 text-xs">{#each items as item, index (index)}<li class="chip"><RubyText text={text(item)} /></li>{/each}</ul>
{/snippet}

<svelte:head><title>{t(locale, 'nav.miniGames')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="modes" microLabel={t(locale, 'domain.modes.micro')} title={t(locale, 'nav.miniGames')} description={t(locale, 'mg.subtitle')} />

<SectionNav
  paged
  label={t(locale, 'common.onThisPage')}
  items={[
    { id: 'mg-hunt', label: text(hunt.name) },
    { id: 'mg-claw', label: t(locale, 'mg.claw') },
    { id: 'mg-spring', label: text(spring.name) }
  ]}
/>

<div class="parts space-y-8">
  <section id="mg-hunt" class="anchor-target space-y-4">
    <div class="panel map-card flow-root p-4 sm:p-5">
      <ContourLines />
      {#if r2Src(hunt.screenSrc)}<img class="event-shot" src={r2Src(hunt.screenSrc)} alt="" width="512" height="292" loading="lazy" decoding="async" />{/if}
      <p class="flex flex-wrap items-center gap-2 leading-none">
        <span class="news-tag"><RubyText text={text(hunt.time)} /></span>
        {#each hunt.tags ?? [] as tag, index (index)}<span class="chip text-2xs"><RubyText text={text(tag)} /></span>{/each}
      </p>
      <h2 class="mt-3 font-display text-2xl leading-8 text-foam-100"><RubyText text={text(hunt.name)} /></h2>
      <p class="mt-1 max-w-3xl text-base leading-7 text-foam-200"><RubyText text={text(hunt.slogan)} /></p>
      <p class="mt-1 max-w-3xl text-sm leading-6 text-foam-300"><RubyText text={text(hunt.intro)} /></p>
      <p class="mt-4 flex items-start gap-2 text-xs text-foam-500"><Icon name="info" size={14} className="mt-0.5 shrink-0" /><RubyText text={t(locale, 'mg.note')} /></p>
    </div>

    <div class="grid gap-3 lg:grid-cols-3">
      {#each hunt.sides ?? [] as side, index (index)}
        <article class="panel p-4">
          <h3 class="flex items-center gap-2 font-display text-lg text-foam-100"><Icon name={index ? 'home' : 'search'} size={18} className="text-crimson-300" /><RubyText text={text(side.name)} /></h3>
          <p class="mt-2 text-sm leading-6 text-foam-300"><RubyText text={text(side.text)} /></p>
        </article>
      {/each}
      <article class="panel p-4">
        <h3 class="flex items-center gap-2 font-display text-lg text-foam-100"><Icon name="sparkles" size={18} className="text-crimson-300" /><RubyText text={text(hunt.skills?.name)} /></h3>
        <p class="mt-2 text-sm leading-6 text-foam-300"><RubyText text={text(hunt.skills?.text)} /></p>
        <p class="mt-2 text-xs leading-5 text-foam-400"><RubyText text={text(hunt.skills?.note)} /></p>
      </article>
    </div>

    <div class="grid gap-3 lg:grid-cols-3">
      <article class="panel p-4">
        <h3 class="font-display text-base text-foam-100">{t(locale, 'mg.hunters')}</h3>
        <ul class="mt-3 space-y-3">
          {#each hunt.hunters ?? [] as hero (hero.id)}
            <li class="flex items-start gap-3">
              <Portrait src={hero.iconSrc} size={48} />
              <div class="min-w-0">
                <a href={hero.path} class="font-medium text-foam-100 hover:text-crimson-300"><RubyText text={text(hero.name)} /></a>
                <p class="text-xs leading-5 text-brass-300"><RubyText text={text(hero.skill)} /></p>
                <p class="text-xs leading-5 text-foam-400"><RubyText text={text(hero.effect)} /></p>
              </div>
            </li>
          {/each}
        </ul>
      </article>
      {#each [{ label: 'mg.maps', items: hunt.maps }, { label: 'mg.ways', items: hunt.ways }] as const as block (block.label)}
        <article class="panel p-4">
          <h3 class="font-display text-base text-foam-100">{t(locale, block.label)}</h3>
          <dl class="mt-3 space-y-3">
            {#each block.items ?? [] as entry, index (index)}
              <div>
                <dt class="text-sm font-medium text-foam-100"><RubyText text={text(entry.name)} /></dt>
                <dd class="text-xs leading-5 text-foam-400"><RubyText text={text(entry.text)} />{#if entry.more}<br /><RubyText text={text(entry.more)} />{/if}</dd>
              </div>
            {/each}
          </dl>
        </article>
      {/each}
    </div>

    <details class="fold panel p-4">
      <summary class="cursor-pointer text-sm font-semibold text-foam-200"><span><RubyText text={t(locale, 'mg.furniture')} /> <span class="font-normal tabular-nums text-foam-500">· {hunt.furniture?.length ?? 0}</span></span></summary>
      <ul class="mt-3 flex flex-wrap gap-1.5 text-xs">{#each hunt.furniture ?? [] as item, index (index)}<li class="chip"><RubyText text={text(item)} /></li>{/each}</ul>
    </details>
  </section>

  <section id="mg-claw" class="anchor-target">
    <h2 class="section-title mb-3"><RubyText text={text(claw.name)} /></h2>
    <div class="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <article class="panel self-start p-4 sm:p-5">
        <h3 class="font-display text-base text-foam-100">{t(locale, 'bg.rules')}</h3>
        {@render rules(lines(claw.rules))}
      </article>
      <div>
        <h3 class="mb-2 text-sm font-semibold text-foam-200"><RubyText text={t(locale, 'mg.prizes')} /> <span class="tabular-nums text-foam-500">· {claw.prizes?.length ?? 0}</span></h3>
        <ul class="grid gap-2 sm:grid-cols-2">
          {#each claw.prizes ?? [] as prize (prize.id)}
            <li class="tile flex flex-col p-3.5">
              <p class="font-medium text-foam-100"><RubyText text={text(prize.name)} /></p>
              <p class="mt-1 text-xs leading-5 text-foam-400"><RubyText text={text(prize.description)} /></p>
              {#if prize.owner}
                <div class="mt-auto flex items-start gap-2.5 pt-3">
                  <Portrait src={prize.owner.iconSrc} size={36} />
                  <p class="min-w-0 text-xs leading-5">
                    <a href={prize.owner.path} class="font-semibold text-foam-200 hover:text-crimson-300"><RubyText text={text(prize.owner.name)} /></a><br />
                    <span class="italic text-foam-400"><RubyText text={quoted(text(prize.line), locale)} /></span>
                  </p>
                </div>
              {:else}<p class="mt-auto pt-3 leading-none"><span class="chip text-2xs"><RubyText text={text(prize.label)} /></span></p>{/if}
            </li>
          {/each}
        </ul>
      </div>
    </div>
  </section>

  <section id="mg-spring" class="anchor-target">
    <h2 class="section-title mb-3"><RubyText text={text(spring.name)} /></h2>
    {#if r2Src(spring.artSrc)}<img class="event-key" src={r2Src(spring.artSrc)} alt="" width="2560" height="1080" loading="lazy" decoding="async" />{/if}
    <div class="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm leading-6 text-foam-300">
      <span class="news-tag"><RubyText text={text(spring.time)} /></span>
      <p class="min-w-0"><RubyText text={lines(spring.intro).join(' · ')} /></p>
    </div>
    <div class="mb-3 grid items-start gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <article class="panel p-4 sm:p-5">
        <h3 class="font-display text-lg text-foam-100"><RubyText text={text(spring.main?.name)} /></h3>
        <p class="mt-1 text-sm leading-6 text-foam-300"><RubyText text={text(spring.main?.note)} /></p>
        <div class="mt-3 overflow-x-auto">
          <table class="table-stack w-full text-sm">
            <thead class="tear-head text-2xs uppercase tracking-wide text-foam-500">
              <tr>
                <th class="p-2 text-left">{t(locale, 'mg.stages')}</th>
                {#each ['normal', 'hard'] as mode (mode)}<th class="p-2 text-left"><RubyText text={text(spring.main?.modes[mode])} /></th>{/each}
              </tr>
            </thead>
            <tbody>
              {#each spring.main?.stages ?? [] as stage (stage.no)}
                <tr class="grid-cols-1 border-b border-hull-700/40 last:border-0">
                  <td class="p-2 font-medium text-foam-100"><span class="flex gap-2"><span class="w-5 shrink-0 text-right tabular-nums text-brass-300">{stage.no}</span><span><RubyText text={text(stage.name)} /></span></span></td>
                  {#each ['normal', 'hard'] as mode (mode)}
                    <td class="p-2 text-foam-300" data-label={text(spring.main?.modes[mode])}>
                      {#each stage[mode] as enemy, index (enemy.id)}{#if index}<span class="text-foam-500">{' · '}</span>{/if}<a href={enemy.path} class="hover:text-crimson-300"><RubyText text={text(enemy.name)} /></a>{/each}
                    </td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        {@render chips(t(locale, 'mg.places'), spring.main?.places ?? [])}
      </article>

      <div class="grid gap-3">
        <article class="panel overflow-hidden p-4 sm:p-5">
          {#if r2Src(spring.tasks?.artSrc)}<img class="card-scene" src={r2Src(spring.tasks?.artSrc)} alt="" width="1920" height="1080" loading="lazy" decoding="async" />{/if}
          <h3 class="font-display text-lg text-foam-100"><RubyText text={text(spring.tasks?.name)} /></h3>
          {@render rules(lines(spring.rules))}
          {#each [{ id: 'daily', label: t(locale, 'tasks.daily') }, { id: 'challenge', label: t(locale, 'mg.challenge') }] as part (part.id)}
            <h4 class="mt-4 text-2xs font-semibold uppercase tracking-wide text-foam-500">{part.label}</h4>
            <dl class="mt-1.5 grid gap-x-4 gap-y-1.5 text-sm">
              {#each spring.tasks?.[part.id] ?? [] as task (task.id)}
                <div><dt class="font-medium text-foam-100"><RubyText text={text(task.name)} /></dt><dd class="text-xs leading-5 text-foam-400"><RubyText text={text(task.text)} /></dd></div>
              {/each}
            </dl>
          {/each}
        </article>
        <article class="panel p-4 sm:p-5">
          <h3 class="font-display text-lg text-foam-100"><RubyText text={text(spring.world?.name)} /></h3>
          {@render chips(text(spring.world?.region), spring.world?.views ?? [])}
        </article>
      </div>
    </div>
    <div class="grid items-start gap-3 lg:grid-cols-2">
      <article class="panel p-4 sm:p-5">
        <h3 class="font-display text-lg text-foam-100"><RubyText text={text(spring.guard?.name)} /></h3>
        <p class="mt-1 text-sm text-foam-200"><RubyText text={text(spring.guard?.slogan)} /></p>
        {@render rules(lines(spring.guard?.rules))}
        <h4 class="mt-4 text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'bg.props')}</h4>
        <dl class="mt-1.5 grid gap-2 sm:grid-cols-2">
          {#each spring.guard?.items ?? [] as item, index (index)}
            <div class="tile px-3 py-2"><dt class="text-sm font-medium text-foam-100"><RubyText text={text(item.name)} /></dt><dd class="text-xs leading-5 text-foam-400"><RubyText text={text(item.text)} /></dd></div>
          {/each}
        </dl>
        <h4 class="mt-4 text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'mg.stages')}</h4>
        <ol class="mt-1.5 grid gap-x-4 gap-y-1 text-sm text-foam-300 sm:grid-cols-2">
          {#each spring.guard?.stages ?? [] as stage (stage.no)}<li class="flex gap-2"><span class="w-5 shrink-0 text-right tabular-nums text-brass-300">{stage.no}</span><RubyText text={text(stage.name)} /></li>{/each}
        </ol>
      </article>

      <article class="panel p-4 sm:p-5">
        <h3 class="font-display text-lg text-foam-100"><RubyText text={text(spring.night?.name)} /></h3>
        {@render rules(lines(spring.night?.rules))}
        <h4 class="mt-4 text-2xs font-semibold uppercase tracking-wide text-foam-500"><RubyText text={t(locale, 'mg.wards')} /></h4>
        {@render rules(lines(spring.night?.wards))}
      </article>

      <article class="panel overflow-hidden p-4 sm:p-5">
        {#if r2Src(spring.rings?.artSrc)}<img class="card-scene" src={r2Src(spring.rings?.artSrc)} alt="" width="1024" height="576" loading="lazy" decoding="async" />{/if}
        <h3 class="font-display text-lg text-foam-100"><RubyText text={text(spring.rings?.name)} /></h3>
        {@render rules(lines(spring.rings?.rules))}
        {@render chips(t(locale, 'mg.tiers'), spring.rings?.tiers ?? [])}
        {@render chips(t(locale, 'mg.grand'), spring.rings?.grand ?? [])}
        {@render chips(t(locale, 'mg.otherPrizes'), spring.rings?.prizes ?? [])}
      </article>

      <div class="grid gap-3">
        <article class="panel overflow-hidden p-4 sm:p-5">
          {#if r2Src(spring.riddles?.artSrc)}<img class="card-scene" src={r2Src(spring.riddles?.artSrc)} alt="" width="1024" height="576" loading="lazy" decoding="async" />{/if}
          <h3 class="font-display text-lg text-foam-100"><RubyText text={text(spring.riddles?.name)} /></h3>
          {@render rules(lines(spring.riddles?.rules))}
        </article>
        <article class="panel overflow-hidden p-4 sm:p-5">
          {#if r2Src(spring.lion?.artSrc)}<img class="card-scene" src={r2Src(spring.lion?.artSrc)} alt="" width="1920" height="1080" loading="lazy" decoding="async" />{/if}
          <h3 class="font-display text-lg text-foam-100"><RubyText text={text(spring.lion?.name)} /></h3>
          <p class="mt-1 text-xs text-brass-300"><RubyText text={text(spring.lion?.tag)} /></p>
          <p class="mt-1 text-sm leading-6 text-foam-200"><RubyText text={text(spring.lion?.slogan)} /></p>
          {@render rules(lines(spring.lion?.rules))}
          {@render chips(t(locale, 'mg.songs'), spring.lion?.songs ?? [])}
        </article>
      </div>
    </div>
  </section>
</div>
