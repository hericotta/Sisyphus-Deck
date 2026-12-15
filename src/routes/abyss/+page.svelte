<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import RewardList from '#lib/components/RewardList.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import ShowMore from '#lib/components/ShowMore.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let towers: any[] = $derived(data.abyss?.towers ?? []);
  let upcoming: any[] = $derived(data.abyss?.upcoming ?? []);
  let pageTitle = $derived(display(data.abyss?.title, locale).text ?? t(locale, 'nav.abyss'));

  // Each tower splits stages / supports / star rewards into tabs to keep the page short.
  let towerTab = $state<Record<string, string>>({});
  function tabsOf(tower: any) {
    return [
      { id: 'stages', label: t(locale, 'abyss.stages'), count: tower.stages.length },
      ...(tower.buffs.length ? [{ id: 'supports', label: t(locale, 'abyss.supports'), count: tower.buffs.length }] : []),
      ...(tower.progress.length ? [{ id: 'progress', label: t(locale, 'abyss.progress'), count: tower.progress.length }] : [])
    ];
  }

  const STAGE_LIMIT = 4;
  let allStages = $state<Record<string, boolean>>({});

  const EFFECT_TONE: Record<string, string> = { Output: 'chip-ember', Survive: 'chip-gold', Control: '' };
</script>

<svelte:head><title>{pageTitle} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader domain="modes" microLabel={t(locale, 'domain.modes.micro')} title={pageTitle} description={t(locale, 'abyss.subtitle')} />

<SectionNav
  items={[
    ...towers.map((tower) => ({ id: `tower-${tower.id}-s`, label: display(tower.name, locale).text ?? `#${tower.id}`, count: tower.stages.length })),
    ...(upcoming.length ? [{ id: 'abyss-upcoming', label: t(locale, 'abyss.upcoming'), count: upcoming.length }] : [])
  ]}
  label={t(locale, 'common.onThisPage')}
/>

<div class="space-y-6">
  {#each towers as tower (tower.id)}
    {@const detail = display(tower.detail, locale).text}
    {@const tab = towerTab[tower.id] ?? 'stages'}
    <section id={`tower-${tower.id}-s`} class="panel anchor-target p-4 sm:p-5" aria-labelledby={`tower-${tower.id}`}>
      <div class="flex flex-wrap items-center gap-2">
        <Icon name="skull" size={18} className="text-brass-300" />
        <h2 id={`tower-${tower.id}`} class="font-display text-lg text-foam-100">{display(tower.name, locale).text}</h2>
        {#if tower.typeLabel}<span class="chip">{display(tower.typeLabel, locale).text}</span>{/if}
      </div>
      {#if display(tower.description, locale).text}<p class="mt-1 text-sm text-foam-300">{display(tower.description, locale).text}</p>{/if}
      {#if detail}<p class="mt-2 text-sm leading-6 text-foam-400">{detail}</p>{/if}

      <div class="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label={display(tower.name, locale).text}>
        {#each tabsOf(tower) as item (item.id)}
          <button type="button" role="tab" aria-selected={tab === item.id} class="chip {tab === item.id ? 'chip-ember' : ''}" onclick={() => (towerTab[tower.id] = item.id)}>
            {item.label}<span class="ml-1 tabular-nums opacity-70">{item.count}</span>
          </button>
        {/each}
      </div>
      {#if tab === 'stages'}
      <ol class="mt-3 grid gap-3 lg:grid-cols-2">
        {#each allStages[tower.id] ? tower.stages : tower.stages.slice(0, STAGE_LIMIT) as stage (stage.id)}
          <li class="rounded-lg border border-hull-600/60 bg-hull-900/40 p-3">
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              {#if stage.path}
                <a href={stage.path} class="font-medium text-foam-100 hover:text-brass-300">{display(stage.name, locale).text ?? `#${stage.index}`}</a>
              {:else}
                <span class="font-medium text-foam-100">{display(stage.name, locale).text ?? `#${stage.index}`}</span>
              {/if}
              <div class="flex flex-wrap gap-1.5 text-2xs">
                {#if stage.recommendedLevel}<span class="chip">{t(locale, 'abyss.recommended')}: {stage.recommendedLevel}</span>{/if}
                <span class="chip chip-gold">{t(locale, 'abyss.buffSlots')}: {stage.buffSlots}</span>
              </div>
            </div>
            <p class="mt-2 text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'abyss.goals')}</p>
            <ul class="mt-1 space-y-0.5 text-xs text-foam-300">
              {#each stage.goals as goal, index (index)}
                <li class="flex items-start gap-1.5"><Icon name="star" size={12} className="mt-0.5 shrink-0 text-brass-300" />{display(goal.text, locale).text}</li>
              {/each}
            </ul>
            {#if stage.enemies.length}
              <p class="mt-2 text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'abyss.enemies')}</p>
              <ul class="mt-1 flex flex-wrap gap-1.5">
                {#each stage.enemies as enemy (enemy.id)}
                  <li><a href={enemy.path} class="reward-chip hover:border-brass-500/50 hover:text-brass-300">{display(enemy.name, locale).text ?? `#${enemy.id}`}</a></li>
                {/each}
              </ul>
            {/if}
          </li>
        {/each}
      </ol>
      <ShowMore bind:expanded={() => allStages[tower.id] ?? false, (v) => (allStages[tower.id] = v)} total={tower.stages.length} limit={STAGE_LIMIT} {locale} />
      {:else if tab === 'supports'}
        <p class="mt-3 text-xs text-foam-500">{t(locale, 'abyss.supportsNote')}</p>
        <ul class="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {#each tower.buffs as buff (buff.id)}
            <li class="rounded-lg border border-hull-600/60 bg-hull-900/40 p-3">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="font-medium text-foam-100">{display(buff.name, locale).text}</span>
                {#if buff.effect}<span class={`chip text-2xs ${EFFECT_TONE[buff.effectKey] ?? ''}`}>{display(buff.effect, locale).text}</span>{/if}
                {#if buff.condition}<span class="chip text-2xs">{display(buff.condition, locale).text}</span>{/if}
              </div>
              <p class="mt-1 text-xs leading-5 text-foam-300">{display(buff.description, locale).text}</p>
            </li>
          {/each}
        </ul>
      {:else}
        <ul class="mt-3 divide-y divide-hull-600/50 rounded-lg border border-hull-600/70 bg-hull-900/40">
          {#each tower.progress as step (step.stars)}
            <li class="grid gap-2 p-3 sm:grid-cols-[7rem_minmax(0,1fr)] sm:items-center">
              <span class="flex items-center gap-1 text-sm font-semibold text-brass-300"><Icon name="star" size={14} />{tf(locale, 'abyss.stars', { n: formatNumber(step.stars, locale) })}</span>
              <RewardList rewards={step.rewards} {locale} />
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  {/each}

  {#if upcoming.length}
    <section id="abyss-upcoming" class="panel anchor-target p-4 sm:p-5">
      <h2 class="font-display text-lg text-foam-100">{t(locale, 'abyss.upcoming')}</h2>
      <p class="mt-1 text-xs text-foam-500">{t(locale, 'abyss.upcomingNote')}</p>
      {#each upcoming as route (route.id)}
        <div class="mt-3 rounded-lg border border-hull-600/60 bg-hull-900/40 p-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-medium text-foam-100">{display(route.name, locale).text}</span>
            {#if route.typeLabel}<span class="chip">{display(route.typeLabel, locale).text}</span>{/if}
          </div>
          {#if display(route.detail, locale).text}<p class="mt-1 text-sm leading-6 text-foam-400">{display(route.detail, locale).text}</p>{/if}
        </div>
      {/each}
    </section>
  {/if}
</div>
