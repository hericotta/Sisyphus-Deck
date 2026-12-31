<script lang="ts">
  import { t, tf, type Locale, type TranslationKey } from '#lib/i18n';
  import { display, formatNumber } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import Portrait from '#lib/components/Portrait.svelte';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import RewardList from '#lib/components/RewardList.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import ListFilter from '#lib/components/ListFilter.svelte';
  import ShowMore from '#lib/components/ShowMore.svelte';
  import NoMatch from '#lib/components/NoMatch.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { openNamedEntry } from '#lib/named-entry';
  import { matchesQuery } from '#lib/search-text';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let deck: any = $derived(data.deck ?? {});
  let pageTitle = $derived(t(locale, 'nav.deckBattle'));
  let gameTitle = $derived((display(deck.title, locale).text ?? '').replace(/\n/g, ' · '));

  const SIDES = ['def', 'atk'] as const;
  const txt = (value: any) => display(value, locale).text;

  // Rules text uses <b>Heading</b> lines followed by "· item" lines.
  function parseRules(text: string | null | undefined) {
    const sections: { title: string; items: string[] }[] = [];
    for (const raw of (text ?? '').split('\n')) {
      const line = raw.trim();
      if (!line) continue;
      const heading = line.match(/^<b>(.*)<\/b>$/);
      if (heading) sections.push({ title: heading[1], items: [] });
      else {
        if (!sections.length) sections.push({ title: '', items: [] });
        sections[sections.length - 1].items.push(line.replace(/^[·・]\s*/, '').replace(/<\/?b>/g, ''));
      }
    }
    return sections;
  }

  let activeMode = $state('normal');
  let mode = $derived((deck.modes ?? []).find((m: any) => m.id === activeMode) ?? deck.modes?.[0]);
  let rules = $derived((mode?.rules ?? []).flatMap((part: any) => parseRules(txt(part))));

  // Card list: one filterable, sortable grid so it scales as cards are added.
  let cardQuery = $state('');
  let cardSide = $state<'all' | 'def' | 'atk'>('all');
  let cardSort = $state<'cost' | 'hp' | 'name'>('cost');
  const unitText = (u: any) => [txt(u.name), txt(u.role), txt(u.brief), u.name?.zh, u.role?.zh].join(' ');
  const UNIT_LIMIT = 9;
  let allUnitsShown = $state(false);
  let allUnits: any[] = $derived(deck.units ?? []);
  let shownUnits: any[] = $derived(
    allUnits
      .filter((u) => (cardSide === 'all' || u.side === cardSide) && matchesQuery(unitText(u), cardQuery))
      .slice()
      .sort((a, b) =>
        cardSort === 'hp'
          ? (b.hp ?? 0) - (a.hp ?? 0) || a.cost - b.cost
          : cardSort === 'name'
            ? String(txt(a.name)).localeCompare(String(txt(b.name)), locale)
            : a.cost - b.cost || a.id - b.id
      )
  );
  // What Scarlet Tide Storm changes about a card, with the unit of the number.
  const STORM: Record<string, [label: TranslationKey, unit?: TranslationKey]> = {
    cost: ['deck.cost'], hp: ['deck.hp'], atk: ['deck.atk'], cdSec: ['deck.cooldown', 'deck.seconds'], initCdSec: ['deck.initCooldown', 'deck.seconds'],
    moveSec: ['deck.move', 'deck.secondsPerTile'], chargeSec: ['deck.charge', 'deck.secondsPerTile']
  };
  const stormText = (change: { field: string; value: number }) => {
    const [label, unit] = STORM[change.field];
    const n = formatNumber(change.value, locale);
    return `${t(locale, label)} ${unit ? tf(locale, unit, { n }) : n}`;
  };
  let cmdQuery = $state('');
  const cmdMatches = (c: any) => matchesQuery([txt(c.name), txt(c.description), txt(c.tag), c.name?.zh].join(' '), cmdQuery);

  let sections = $derived([
    { id: 'deck-rules', label: t(locale, 'deck.rules') },
    { id: 'deck-cards', label: t(locale, 'deck.cards'), count: allUnits.length },
    { id: 'deck-cmd', label: t(locale, 'deck.commanders'), count: (deck.commanders ?? []).length },
    { id: 'deck-events', label: t(locale, 'deck.events'), count: (deck.events ?? []).length },
    { id: 'deck-rewards', label: t(locale, 'deck.rewards') },
    { id: 'deck-presets', label: t(locale, 'deck.presets'), count: (deck.presets ?? []).length }
  ]);
  // Commander skills: one side at a time.
  let cmdSide = $state<'def' | 'atk'>('def');
  const commandersOf = (side: string, type: string) =>
    (deck.commanders ?? []).filter((c: any) => c.side === side && c.type === type && cmdMatches(c));
  let bar: SectionNav | undefined = $state();
  openNamedEntry((id) => {
    const [kind, number] = id.split('-');
    const has = (list: any[] | undefined) => (list ?? []).find((entry) => String(entry.id) === number);
    if (kind === 'card' && has(deck.units)) {
      cardQuery = '';
      cardSide = 'all';
      allUnitsShown = true;
      return true;
    }
    if (kind === 'command' && has(deck.commanders)) {
      cmdQuery = '';
      cmdSide = has(deck.commanders).side;
      return true;
    }
    return kind === 'event' && Boolean(has(deck.events));
  }, () => bar);
  const favorKey = (type: number) => `deck.eventFavor${type}` as TranslationKey;
</script>

<svelte:head><title>{pageTitle} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="modes" microLabel={t(locale, 'domain.modes.micro')} title={pageTitle} description={t(locale, 'deck.subtitle')} />

<SectionNav bind:this={bar} items={sections} label={t(locale, 'common.onThisPage')} paged />

<div class="parts space-y-6">
  <div id="deck-rules" class="anchor-target space-y-6">
  {#if gameTitle}<p class="font-display text-base text-brass-300"><RubyText text={gameTitle} /></p>{/if}

  <!-- Sides -->
  <section class="versus" aria-label={t(locale, 'deck.sides')}>
    {#each SIDES as side (side)}
      {@const info = deck.sides?.[side]}
      <div class="versus-side map-card">
        <ContourLines />
        <div class="versus-side-head flex flex-wrap items-center gap-x-2 gap-y-1">
          <Icon name={side === 'def' ? 'shield' : 'monster'} size={18} />
          <h2 class="font-display text-lg"><RubyText text={txt(info?.name)} /></h2>
          <span class="chip"><RubyText text={txt(info?.role)} /></span>
        </div>
        <p class="mt-2 text-sm">{t(locale, 'deck.goal')}: <span class="font-semibold"><RubyText text={txt(info?.goal)} /></span></p>
      </div>
    {/each}
    <span class="versus-mark" data-word="VS" aria-hidden="true"></span>
  </section>

  <!-- Modes + rules -->
  <section class="panel p-4 sm:p-5" aria-labelledby="deck-rules-h">
    {#if r2Src(deck.screenSrc)}<img class="event-shot" src={r2Src(deck.screenSrc)} alt="" width="512" height="292" loading="lazy" decoding="async" />{/if}
    <h2 id="deck-rules-h" class="section-title">{t(locale, 'deck.rules')}</h2>
    <div class="mt-3 flex flex-wrap gap-2" role="tablist" aria-label={t(locale, 'deck.modes')}>
      {#each deck.modes ?? [] as m (m.id)}
        <button
          type="button"
          role="tab"
          aria-selected={activeMode === m.id}
          class="plate text-left text-sm"
          onclick={() => (activeMode = m.id)}
        >
          <span class="block font-medium"><RubyText text={txt(m.name)} /></span>
          <span class="block text-2xs"><RubyText text={txt(m.sub)} /></span>
        </button>
      {/each}
    </div>
    <div class="clear-both grid items-start gap-3 pt-4 lg:grid-cols-2">
      {#each rules as section, i (`${activeMode}-${i}`)}
        {#if section.title}
          <details class="fold rounded-lg border border-hull-600/60 bg-hull-900/40 px-3 py-2" open={i < 2}>
            <summary class="cursor-pointer text-sm font-semibold text-brass-300"><RubyText text={section.title} /><span class="text-2xs font-normal tabular-nums text-foam-500">{section.items.length}</span></summary>
            <ul class="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-6 text-foam-300 marker:text-foam-500">
              {#each section.items as item, j (j)}<li><RubyText text={item} /></li>{/each}
            </ul>
          </details>
        {:else}
          <ul class="list-disc space-y-1 pl-5 text-sm leading-6 text-foam-300 marker:text-foam-500">
            {#each section.items as item, j (j)}<li><RubyText text={item} /></li>{/each}
          </ul>
        {/if}
      {/each}
    </div>
    {#if deck.emotes?.items?.length}
      <h3 class="sub-head mt-4">{t(locale, 'deck.emotes')}</h3>
      <p class="mt-1 text-xs leading-5 text-foam-400"><RubyText text={tf(locale, 'deck.emotesNote', { n: deck.emotes.perMatch, s: deck.emotes.cooldownSec })} /></p>
      <ul class="mt-2 flex flex-wrap gap-1.5 text-xs">
        {#each deck.emotes.items as emote (emote.id)}
          <li class="reward-chip py-1 pl-1"><Portrait src={emote.iconSrc} size={34} round /><RubyText text={txt(emote.name)} /></li>
        {/each}
      </ul>
    {/if}
  </section>
  </div>

  <!-- Cards -->
  <section id="deck-cards" class="panel anchor-target p-4 sm:p-5" aria-labelledby="deck-cards-h">
    <h2 id="deck-cards-h" class="section-title">{t(locale, 'deck.cards')}</h2>
    <div class="mt-3 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
      <ListFilter bind:value={cardQuery} placeholder={t(locale, 'deck.filterPlaceholder')} shown={shownUnits.length} total={allUnits.length} />
      <div class="flex flex-wrap items-center gap-2">
        <div class="flex flex-wrap gap-1.5" role="group" aria-label={t(locale, 'deck.sides')}>
          {#each [['all', t(locale, 'common.all')], ['def', txt(deck.sides?.def?.name)], ['atk', txt(deck.sides?.atk?.name)]] as [id, label] (id)}
            <button
              type="button"
              aria-pressed={cardSide === id}
              class="plate text-xs font-medium"
              onclick={() => (cardSide = id as typeof cardSide)}>{label}</button
            >
          {/each}
        </div>
        <label class="flex items-center gap-1.5 text-xs text-foam-500">
          {t(locale, 'common.sort')}
          <select class="input h-8 w-auto py-0 pr-7 text-xs" bind:value={cardSort}>
            <option value="cost">{t(locale, 'deck.sortCost')}</option>
            <option value="hp">{t(locale, 'deck.sortHp')}</option>
            <option value="name">{t(locale, 'deck.sortName')}</option>
          </select>
        </label>
      </div>
    </div>
    {#if shownUnits.length}
      <ul class="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
        {#each allUnitsShown || cardQuery ? shownUnits : shownUnits.slice(0, UNIT_LIMIT) as unit (unit.id)}
          <li id="card-{unit.id}" class="tile flex flex-col">
            <div class="flex items-center gap-2.5">
              <Portrait src={unit.iconSrc} size={48} icon={unit.side === 'def' ? 'shield' : 'monster'} />
              <div class="min-w-0">
                <p class="flex items-center gap-1.5">
                  <span class="size-2 shrink-0 rounded-full {unit.side === 'def' ? 'bg-brass-400' : 'bg-crimson-400'}" title={txt(deck.sides?.[unit.side]?.name)}></span>
                  {#if unit.path}
                    <a href={unit.path} class="font-medium text-foam-100 hover:text-crimson-300"><RubyText text={txt(unit.name)} /></a>
                  {:else}
                    <span class="font-medium text-foam-100"><RubyText text={txt(unit.name)} /></span>
                  {/if}
                </p>
                {#if unit.role}<span class="chip mt-1 text-2xs"><RubyText text={txt(unit.role)} /></span>{/if}
              </div>
            </div>
            {#if unit.brief}<p class="mt-1.5 text-sm leading-6 text-foam-400"><RubyText text={txt(unit.brief)} /></p>{:else if !unit.rules}<p class="mt-1.5 text-xs italic text-foam-500">{t(locale, 'deck.newCards')}</p>{/if}
            {#if unit.rules}
              <details class="fold mt-1.5">
                <summary class="cursor-pointer text-xs font-semibold text-brass-300">{t(locale, 'common.details')}</summary>
                <div class="mt-1 space-y-2 text-sm leading-6 text-foam-300">
                  <p><RubyText text={txt(unit.rules)} /></p>
                  {#if unit.beats || unit.fears}
                    <dl class="space-y-1">
                      {#each [[t(locale, 'deck.beats'), unit.beats], [t(locale, 'deck.fears'), unit.fears]] as [label, value] (label)}
                        {#if value}<div><dt class="text-xs font-semibold text-foam-500"><RubyText text={label} /></dt><dd><RubyText text={txt(value)} /></dd></div>{/if}
                      {/each}
                    </dl>
                  {/if}
                  {#if unit.tip}<p><RubyText text={txt(unit.tip)} /></p>{/if}
                  {#if unit.flavor}<p class="border-l-2 border-hull-600 pl-3 text-foam-400"><RubyText text={txt(unit.flavor)} /></p>{/if}
                </div>
              </details>
            {/if}
            <dl class="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-2 text-xs text-foam-400">
              <div class="flex gap-1"><dt class="text-foam-500">{t(locale, 'deck.cost')}</dt><dd class="text-brass-300">{formatNumber(unit.cost, locale)}</dd></div>
              {#if unit.cdSec}<div class="flex gap-1"><dt class="text-foam-500">{t(locale, 'deck.cooldown')}</dt><dd>{tf(locale, 'deck.seconds', { n: formatNumber(unit.cdSec, locale) })}</dd></div>{/if}
              {#if unit.hp}<div class="flex gap-1"><dt class="text-foam-500">{t(locale, 'deck.hp')}</dt><dd>{formatNumber(unit.hp, locale)}</dd></div>{/if}
              {#if unit.storm.length}<div class="flex w-full flex-wrap gap-x-1"><dt class="font-semibold text-foam-500 after:content-[':']"><RubyText text={t(locale, 'deck.storm')} /></dt><dd><RubyText text={unit.storm.map(stormText).join(' · ')} /></dd></div>{/if}
            </dl>
          </li>
        {/each}
      </ul>
      {#if !cardQuery}<ShowMore bind:expanded={allUnitsShown} total={shownUnits.length} limit={UNIT_LIMIT} {locale} />{/if}
    {:else}
      <div class="mt-3"><NoMatch {locale} query={cardQuery} onreset={() => (cardQuery = '')} /></div>
    {/if}
  </section>

  <!-- Commander skills -->
  <section id="deck-cmd" class="panel anchor-target p-4 sm:p-5" aria-labelledby="deck-cmd-h">
    <h2 id="deck-cmd-h" class="section-title">{t(locale, 'deck.commanders')}</h2>
    <p class="mt-1 text-xs text-foam-500"><RubyText text={t(locale, 'deck.commandersNote')} /></p>
    <div class="mt-3"><ListFilter bind:value={cmdQuery} placeholder={t(locale, 'deck.cmdFilterPlaceholder')} shown={(deck.commanders ?? []).filter(cmdMatches).length} total={(deck.commanders ?? []).length} /></div>
    <div class="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label={t(locale, 'deck.sides')}>
      {#each SIDES as side (side)}
        <button type="button" role="tab" aria-selected={cmdSide === side} class="plate text-xs font-medium" onclick={() => (cmdSide = side)}>
          <RubyText text={txt(deck.sides?.[side]?.commandTitle) ?? txt(deck.sides?.[side]?.name)} /><span class="ml-1 font-normal tabular-nums">{(deck.commanders ?? []).filter((c: any) => c.side === side && cmdMatches(c)).length}</span>
        </button>
      {/each}
    </div>
    <div class="mt-4 space-y-5">
      {#each deck.commanderTypes ?? [] as type (type.id)}
        <div>
          <h3 class="text-sm font-semibold text-brass-300"><RubyText text={txt(type.name)} /></h3>
          <ul class="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
            {#each commandersOf(cmdSide, type.id) as cmd (cmd.id)}
              <li id="command-{cmd.id}" class="tile flex items-start gap-2.5">
                <Portrait src={cmd.iconSrc} size={44} icon="user" />
                <div class="min-w-0 text-sm leading-5">
                  <p class="flex flex-wrap items-center gap-x-2 gap-y-1"><span class="font-medium text-foam-100"><RubyText text={txt(cmd.name)} /></span>{#if cmd.tag}<span class="chip text-2xs"><RubyText text={txt(cmd.tag)} /></span>{/if}</p>
                  <p class="mt-1 text-foam-400"><RubyText text={txt(cmd.description)} /></p>
                  {#if cmd.cdSec}<p class="mt-1 text-xs text-foam-500"><RubyText text={tf(locale, 'deck.cmdMeta', { cd: cmd.cdSec, at: cmd.unlockSec })} /></p>{/if}
                </div>
              </li>
            {:else}
              <li class="text-xs text-foam-500">—</li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
  </section>

  <div class="grid items-start gap-6 max-sm:contents lg:grid-cols-2">
    <!-- Events -->
    <section id="deck-events" class="panel anchor-target p-4 sm:p-5" aria-labelledby="deck-events-h">
      <h2 id="deck-events-h" class="section-title"><RubyText text={t(locale, 'deck.events')} /></h2>
      <ul class="mt-3 space-y-2">
        {#each deck.events ?? [] as event (event.id)}
          <li id="event-{event.id}" class="flex items-start gap-2.5 text-sm leading-5">
            <Portrait src={event.iconSrc} size={44} icon="event" />
            <div class="min-w-0">
              <span class="font-medium text-foam-100"><RubyText text={txt(event.name)} /></span>
              {#if event.type >= 1 && event.type <= 3}<span class="chip ml-1 text-2xs {event.type === 2 ? 'chip-ember' : event.type === 1 ? 'chip-gold' : ''}"><RubyText text={t(locale, favorKey(event.type))} /></span>{/if}
              <p class="text-foam-400"><RubyText text={txt(event.description)} /></p>
            </div>
          </li>
        {/each}
      </ul>
    </section>

    <!-- Rewards -->
    <section id="deck-rewards" class="panel anchor-target p-4 sm:p-5" aria-labelledby="deck-rewards-h">
      <h2 id="deck-rewards-h" class="section-title"><RubyText text={t(locale, 'deck.rewards')} /></h2>
      {#each [false, true] as once (once)}
        <h3 class="mt-4 text-sm font-semibold text-foam-200"><RubyText text={t(locale, once ? 'deck.rewardsTutorial' : 'deck.rewardsDaily')} /></h3>
        <dl class="mt-2 space-y-2.5 text-sm">
          {#each (deck.rewards ?? []).filter((entry: any) => entry.once === once) as entry (entry.id)}
            <div>
              <dt class="mb-1 text-foam-400"><RubyText text={txt(entry.goal)} /></dt>
              <dd><RewardList rewards={entry.rewards} {locale} /></dd>
            </div>
          {/each}
        </dl>
      {/each}
    </section>
  </div>

  <!-- Presets -->
  <section id="deck-presets" class="panel anchor-target p-4 sm:p-5" aria-labelledby="deck-presets-h">
    <h2 id="deck-presets-h" class="section-title">{t(locale, 'deck.presets')}</h2>
    <ul class="mt-3 grid gap-x-6 gap-y-3 md:grid-cols-2">
      {#each deck.presets ?? [] as preset (preset.id)}
        <li>
          <p class="text-sm font-medium {preset.side === 'def' ? 'text-brass-300' : 'text-ember-300'}"><RubyText text={txt(preset.name)} /> <span class="text-xs text-foam-500">· <RubyText text={txt(deck.sides?.[preset.side]?.name)} /></span></p>
          <ul class="mt-1 flex flex-wrap gap-1.5">
            {#each preset.units as unit (unit.id)}
              <li>
                <svelte:element this={unit.path ? 'a' : 'span'} href={unit.path ?? undefined} class="reward-chip py-1 pl-1 {unit.path ? 'hover:text-crimson-300' : ''}"><Portrait src={unit.iconSrc} size={26} /><RubyText text={txt(unit.name)} /></svelte:element>
              </li>
            {/each}
          </ul>
        </li>
      {/each}
    </ul>
  </section>
</div>
