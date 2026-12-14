<script lang="ts">
  import { t, tf, type Locale, type TranslationKey } from '#lib/i18n';
  import { display, formatNumber } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';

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
        sections[sections.length - 1].items.push(line.replace(/^·\s*/, '').replace(/<\/?b>/g, ''));
      }
    }
    return sections;
  }

  let activeMode = $state('normal');
  let mode = $derived((deck.modes ?? []).find((m: any) => m.id === activeMode) ?? deck.modes?.[0]);
  let rules = $derived(parseRules(txt(mode?.rules)));

  const unitsOf = (side: string, described: boolean) =>
    (deck.units ?? []).filter((u: any) => u.side === side && Boolean(u.role || u.brief) === described);
  const commandersOf = (side: string, tier: number) => (deck.commanders ?? []).filter((c: any) => c.side === side && c.tier === tier);
  const favorKey = (type: number) => `deck.eventFavor${type}` as TranslationKey;
</script>

<svelte:head><title>{pageTitle} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader domain="systems" microLabel={t(locale, 'domain.systems.micro')} title={pageTitle} description={t(locale, 'deck.subtitle')} />

<div class="space-y-6">
  {#if gameTitle}<p class="font-display text-base text-brass-300">{gameTitle}</p>{/if}

  <!-- Sides -->
  <section class="grid gap-3 md:grid-cols-2" aria-label={t(locale, 'deck.sides')}>
    {#each SIDES as side (side)}
      {@const info = deck.sides?.[side]}
      <div class="panel p-4">
        <div class="flex items-center gap-2">
          <Icon name={side === 'def' ? 'shield' : 'skull'} size={18} className={side === 'def' ? 'text-brass-300' : 'text-ember-300'} />
          <h2 class="font-display text-lg text-foam-100">{txt(info?.name)}</h2>
          <span class="chip">{txt(info?.role)}</span>
        </div>
        <p class="mt-2 text-sm text-foam-300"><span class="text-foam-500">{t(locale, 'deck.goal')}:</span> {txt(info?.goal)}</p>
      </div>
    {/each}
  </section>

  <!-- Modes + rules -->
  <section class="panel p-4 sm:p-5" aria-labelledby="deck-rules">
    <h2 id="deck-rules" class="font-display text-lg text-foam-100">{t(locale, 'deck.rules')}</h2>
    <div class="mt-3 flex flex-wrap gap-2" role="tablist" aria-label={t(locale, 'deck.modes')}>
      {#each deck.modes ?? [] as m (m.id)}
        <button
          type="button"
          role="tab"
          aria-selected={activeMode === m.id}
          class="rounded-md border px-3 py-1.5 text-left text-sm transition {activeMode === m.id ? 'border-brass-500/60 bg-brass-500/10 text-brass-300' : 'border-hull-600/60 text-foam-300 hover:border-brass-500/40'}"
          onclick={() => (activeMode = m.id)}
        >
          <span class="block font-medium">{txt(m.name)}</span>
          <span class="block text-2xs text-foam-500">{txt(m.sub)}</span>
        </button>
      {/each}
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      {#each rules as section, i (i)}
        <div>
          {#if section.title}<h3 class="text-sm font-semibold text-brass-300">{section.title}</h3>{/if}
          <ul class="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-6 text-foam-300 marker:text-foam-500">
            {#each section.items as item, j (j)}<li>{item}</li>{/each}
          </ul>
        </div>
      {/each}
    </div>
  </section>

  <!-- Cards -->
  {#each SIDES as side (side)}
    {@const described = unitsOf(side, true)}
    {@const extra = unitsOf(side, false)}
    <section class="panel p-4 sm:p-5" aria-labelledby={`cards-${side}`}>
      <h2 id={`cards-${side}`} class="font-display text-lg text-foam-100">
        {t(locale, 'deck.cards')} · {txt(deck.sides?.[side]?.name)}
        <span class="chip ml-1 align-middle text-2xs">{formatNumber(described.length + extra.length, locale)}</span>
      </h2>
      <ul class="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {#each described as unit (unit.id)}
          <li class="rounded-lg border border-hull-600/60 bg-hull-900/40 p-3">
            <div class="flex flex-wrap items-baseline gap-2">
              {#if unit.path}
                <a href={unit.path} class="font-medium text-foam-100 hover:text-brass-300">{txt(unit.name)}</a>
              {:else}
                <span class="font-medium text-foam-100">{txt(unit.name)}</span>
              {/if}
              {#if unit.role}<span class="chip text-2xs">{txt(unit.role)}</span>{/if}
            </div>
            {#if unit.brief}<p class="mt-1.5 text-sm leading-6 text-foam-400">{txt(unit.brief)}</p>{/if}
            <dl class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foam-400">
              <div class="flex gap-1"><dt class="text-foam-500">{t(locale, 'deck.cost')}</dt><dd class="text-brass-300">{formatNumber(unit.cost, locale)}</dd></div>
              {#if unit.cdSec}<div class="flex gap-1"><dt class="text-foam-500">{t(locale, 'deck.cooldown')}</dt><dd>{tf(locale, 'deck.seconds', { n: formatNumber(unit.cdSec, locale) })}</dd></div>{/if}
              {#if unit.hp}<div class="flex gap-1"><dt class="text-foam-500">{t(locale, 'deck.hp')}</dt><dd>{formatNumber(unit.hp, locale)}</dd></div>{/if}
              {#if unit.stormCost !== null}<div class="text-foam-500">{tf(locale, 'deck.stormCost', { n: formatNumber(unit.stormCost, locale) })}</div>{/if}
            </dl>
          </li>
        {/each}
      </ul>
      {#if extra.length}
        <h3 class="mt-4 text-sm font-semibold text-foam-300">{t(locale, 'deck.newCards')}</h3>
        <ul class="mt-2 flex flex-wrap gap-2">
          {#each extra as unit (unit.id)}
            <li class="reward-chip">
              {#if unit.path}<a href={unit.path} class="hover:text-brass-300">{txt(unit.name)}</a>{:else}{txt(unit.name)}{/if}
              <span class="text-brass-300">· {formatNumber(unit.cost, locale)}</span>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  {/each}

  <!-- Commander skills -->
  <section class="panel p-4 sm:p-5" aria-labelledby="deck-cmd">
    <h2 id="deck-cmd" class="font-display text-lg text-foam-100">{t(locale, 'deck.commanders')}</h2>
    <p class="mt-1 text-xs text-foam-500">{t(locale, 'deck.commandersNote')}</p>
    <div class="mt-4 space-y-5">
      {#each deck.tiers ?? [] as tier (tier.tier)}
        <div>
          <h3 class="text-sm font-semibold text-brass-300">{txt(tier.name)}</h3>
          <p class="text-xs text-foam-500">{txt(tier.sub)}</p>
          <div class="mt-2 grid gap-3 lg:grid-cols-2">
            {#each SIDES as side (side)}
              <div>
                <p class="text-xs font-medium uppercase tracking-wide {side === 'def' ? 'text-brass-400' : 'text-ember-300'}">{txt(deck.sides?.[side]?.commandTitle)}</p>
                <ul class="mt-1.5 space-y-1.5">
                  {#each commandersOf(side, tier.tier) as cmd (cmd.id)}
                    <li class="text-sm leading-6"><span class="font-medium text-foam-100">{txt(cmd.name)}</span> <span class="text-foam-400">— {txt(cmd.description)}</span></li>
                  {/each}
                </ul>
              </div>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  </section>

  <div class="grid gap-6 lg:grid-cols-2">
    <!-- Events -->
    <section class="panel p-4 sm:p-5" aria-labelledby="deck-events">
      <h2 id="deck-events" class="font-display text-lg text-foam-100">{t(locale, 'deck.events')}</h2>
      <ul class="mt-3 space-y-2">
        {#each deck.events ?? [] as event (event.id)}
          <li class="text-sm leading-6">
            <span class="font-medium text-foam-100">{txt(event.name)}</span>
            {#if event.type >= 1 && event.type <= 3}<span class="chip ml-1 text-2xs {event.type === 2 ? 'chip-ember' : event.type === 1 ? 'chip-gold' : ''}">{t(locale, favorKey(event.type))}</span>{/if}
            <p class="text-foam-400">{txt(event.description)}</p>
          </li>
        {/each}
      </ul>
    </section>

    <div class="space-y-6">
      <!-- Rewards -->
      <section class="panel p-4 sm:p-5" aria-labelledby="deck-rewards">
        <h2 id="deck-rewards" class="font-display text-lg text-foam-100">{t(locale, 'deck.rewards')}</h2>
        <ul class="mt-3 space-y-1.5 text-sm text-foam-300">
          {#each deck.rewards ?? [] as reward (reward.id)}
            <li class="flex items-start gap-2"><Icon name="gift" size={14} className="mt-1 shrink-0 text-brass-300" />{txt(reward.text)}</li>
          {/each}
        </ul>
      </section>

      <!-- Presets -->
      <section class="panel p-4 sm:p-5" aria-labelledby="deck-presets">
        <h2 id="deck-presets" class="font-display text-lg text-foam-100">{t(locale, 'deck.presets')}</h2>
        <ul class="mt-3 space-y-3">
          {#each deck.presets ?? [] as preset (preset.id)}
            <li>
              <p class="text-sm font-medium {preset.side === 'def' ? 'text-brass-300' : 'text-ember-300'}">{txt(preset.name)} <span class="text-xs text-foam-500">· {txt(deck.sides?.[preset.side]?.name)}</span></p>
              <ul class="mt-1 flex flex-wrap gap-1.5">
                {#each preset.units as unit (unit.id)}
                  <li class="reward-chip text-xs">{#if unit.path}<a href={unit.path} class="hover:text-brass-300">{txt(unit.name)}</a>{:else}{txt(unit.name)}{/if}</li>
                {/each}
              </ul>
            </li>
          {/each}
        </ul>
      </section>
    </div>
  </div>
</div>
