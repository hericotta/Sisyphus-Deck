<script lang="ts">
  import { withLang } from '#lib/link-language';
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import { replaceState } from '$app/navigation';
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber, levelText, rarityStyle } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import { balance, cleanPlan, farmRuns, fullPlan, planCost, spend, type Floor, type PlanCost, type PlanState } from '#lib/planner';
  import { cleanAmount, loadFloors, loadOwned, loadPlans, OWNED_LIMIT, saveFloors, saveOwned, savePlans } from '#lib/planner-store';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import RangePair from '#lib/components/RangePair.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  const text = (value: any) => display(value, locale).text;
  const number = (value: number) => formatNumber(value, locale);
  let title = $derived(t(locale, 'nav.planner'));
  type Kind = 'hero' | 'tidemark';
  // Entries are keyed "hero:3001" / "tidemark:300101".
  let byKey = $derived(
    new Map<string, any>([
      ...data.heroes.map((hero: any) => [`hero:${hero.id}`, { ...hero, kind: 'hero' }] as [string, any]),
      ...data.tidemarks.map((card: any) => [`tidemark:${card.id}`, { ...card, kind: 'tidemark' }] as [string, any])
    ])
  );

  type Entry = { key: string; open: boolean; plan: PlanState };
  let tab = $state<Kind>('hero');
  let entries = $state<Entry[]>([]);
  let owned = $state<Record<string, number>>({});
  /** Dungeon id → the highest floor to count on; none = all of them. */
  let topFloor = $state<Record<string, string>>({});
  let loaded = $state(false);

  onMount(() => {
    entries = loadPlans()
      .filter(({ key }) => byKey.has(key))
      .map(({ key, plan }) => ({ key, open: false, plan: cleanPlan(byKey.get(key).upgrade, plan) }));
    owned = Object.fromEntries(loadOwned());
    topFloor = loadFloors();
    // /planner?add=hero:5001,hero:5004 comes from the comparison page.
    const added = (page.url.searchParams.get('add') ?? '').split(',').filter((key) => byKey.has(key));
    for (const key of new Set(added)) if (!chosen.has(key)) toggle(key);
    if (page.url.search) queueMicrotask(() => replaceState(withLang(page.url.pathname, locale), {}));
    loaded = true;
  });
  $effect(() => {
    if (loaded) savePlans($state.snapshot(entries) as Entry[]);
  });
  $effect(() => {
    if (loaded) saveOwned(stock);
  });
  $effect(() => {
    if (loaded) saveFloors($state.snapshot(topFloor));
  });

  // The last change that took something away can be taken back.
  let undo = $state.raw<{ note: string; entries: Entry[]; owned: Record<string, number> } | null>(null);
  function remember(note: string) {
    undo = { note, entries: $state.snapshot(entries) as Entry[], owned: $state.snapshot(owned) };
  }
  function takeBack() {
    if (!undo) return;
    entries = undo.entries;
    owned = undo.owned;
    undo = null;
  }

  let chosen = $derived(new Set(entries.map((entry) => entry.key)));
  const nameOf = (key: string) => text(byKey.get(key)?.name) ?? key;
  function toggle(key: string) {
    if (chosen.has(key)) {
      remember(tf(locale, 'mplan.removed', { name: nameOf(key) }));
      entries = entries.filter((entry) => entry.key !== key);
    } else {
      undo = null;
      entries = [...entries, { key, open: entries.length === 0, plan: fullPlan(byKey.get(key).upgrade) }];
    }
  }
  function clear() {
    remember(t(locale, 'mplan.cleared'));
    entries = [];
  }
  function finish(entry: Entry, cost: PlanCost) {
    remember(tf(locale, 'mplan.finished', { name: nameOf(entry.key) }));
    owned = Object.fromEntries(spend(cost, stock));
    entries = entries.filter((other) => other.key !== entry.key);
  }

  let pickList = $derived(tab === 'hero' ? data.heroes.map((hero: any) => `hero:${hero.id}`) : data.tidemarks.map((card: any) => `tidemark:${card.id}`));

  let stock = $derived(new Map(Object.entries(owned).filter(([, amount]) => amount > 0)));
  let costs = $derived(entries.map((entry) => planCost(byKey.get(entry.key).upgrade, entry.plan)));
  let total = $derived(balance(costs, stock));

  const material = (key: string) => {
    const ref = data.materials[key];
    return { key, name: text(ref?.name) ?? `#${key}`, path: ref?.path ?? null, rare: ref?.rare ?? null, icon: r2Src(ref?.iconSrc) };
  };
  /** Cree first, then by rarity and id. */
  const rank = (key: string) => (key === 'cree' ? -1 : (data.materials[key]?.rare ?? 0));
  const inOrder = (keys: Iterable<string>) => [...keys].sort((a, b) => rank(a) - rank(b) || Number(a) - Number(b));
  let items = $derived(inOrder(total.items.keys()).map((key) => ({ ...material(key), ...total.items.get(key)! })));
  let tidemarkExp = $derived(new Set(data.tidemarks.flatMap((card: any) => (card.upgrade.expItems ?? []).map(([key]: [string, number]) => key))));
  let enough = $derived(items.filter((item) => !item.missing).length + total.exp.filter((pool) => !pool.missing.size).length);
  let kinds = $derived(items.length + total.exp.length);

  // Missing materials by the resource dungeon that drops them; the others have no fixed place.
  let missing = $derived(new Map<string, number>([...total.exp.flatMap((pool) => [...pool.missing]), ...items.filter((item) => item.missing).map((item) => [item.key, item.missing] as [string, number])]));
  let places = $derived(
    [
      ...data.dungeons.map((dungeon: any) => ({
        id: String(dungeon.id),
        name: text(dungeon.name),
        note: text(dungeon.subtitle),
        path: dungeon.path as string | null,
        floors: dungeon.floors as (Floor & { level: number })[],
        keys: [...missing.keys()].filter((key) => data.materials[key]?.dungeon === dungeon.id)
      })),
      { id: 'copies', name: t(locale, 'items.from.duplicate'), note: null, path: null, floors: [], keys: [...missing.keys()].filter((key) => data.materials[key]?.duplicate) }
    ]
      .filter((place) => place.keys.length)
      .map((place) => ({ ...place, farm: place.floors.length ? farmRuns(reachable(place), needsAt(place.id)) : null }))
  );
  const topOf = (place: { id: string; floors: Floor[] }) => place.floors.find((floor) => floor.index === topFloor[place.id])?.index ?? place.floors.at(-1)?.index ?? '';
  const reachable = (place: { id: string; floors: Floor[] }) => place.floors.slice(0, place.floors.findIndex((floor) => floor.index === topOf(place)) + 1);
  /** What a dungeon has to give: its missing materials, and each EXP pool as one need. */
  const needsAt = (id: string) => {
    const here = (key: string) => String(data.materials[key]?.dungeon) === id;
    return [
      ...items.filter((item) => here(item.key)).map((item) => ({ id: item.key, amount: item.missing, items: [[item.key, 1]] as [string, number][] })),
      ...total.exp.filter((pool) => pool.items.some(([key]) => here(key))).map((pool) => ({ id: pool.id, amount: Math.max(0, pool.exp - pool.stock), items: pool.items }))
    ];
  };
  let vigor = $derived(text(data.vigor) ?? '');
  let farmTotal = $derived(places.reduce((sum, { farm }) => ({ runs: sum.runs + (farm?.total ?? 0), cost: sum.cost + (farm?.cost ?? 0) }), { runs: 0, cost: 0 }));
  const nameOfNeed = (id: string) => (data.materials[id] ? material(id).name : t(locale, tidemarkExp.has(id.split(',')[0]) ? 'mplan.expTidemark' : 'mplan.expHero'));

  /** What one entry costs, as chips. */
  function costChips(cost: PlanCost) {
    const own = balance([cost], new Map());
    return [
      ...inOrder(own.items.keys()).map((key) => ({ ...material(key), num: own.items.get(key)!.need })),
      ...own.exp.flatMap((pool) => [...pool.missing].map(([key, num]) => ({ ...material(key), num })))
    ];
  }
  let navItems = $derived([
    { id: 'plan-pick', label: t(locale, 'mplan.pick') },
    ...(entries.length ? [{ id: 'plan-goals', label: t(locale, 'mplan.each'), count: entries.length }] : []),
    { id: 'plan-total', label: t(locale, 'mplan.total') },
    ...(places.length ? [{ id: 'plan-farm', label: t(locale, 'mplan.farm') }] : [])
  ]);

  // The missing materials as plain text, for a note or a chat.
  let listText = $derived(
    [
      `${title}: ${entries.map((entry) => `${nameOf(entry.key)} ${levelText(entry.plan.levelFrom, locale)} → ${entry.plan.levelTo}`).join(', ')}`,
      `${t(locale, 'mplan.missing')}:`,
      ...[...missing].map(([key, num]) => `- ${material(key).name} ×${number(num)}`)
    ].join('\n')
  );
  let copied = $state<{ list: string; ok: boolean } | null>(null);
  let copyField = $state<HTMLTextAreaElement>();
  async function copyList() {
    const list = listText;
    try {
      await navigator.clipboard.writeText(list);
      copied = { list, ok: true };
    } catch {
      copied = { list, ok: false }; // not allowed: the text is shown for copying by hand
      await tick();
      copyField?.select();
    }
  }

  let fromTo = $derived({ fromLabel: t(locale, 'planner.from'), toLabel: t(locale, 'planner.to') });
  const SKILL_LABEL: Record<number, 'characters.normalAttack' | 'characters.skill'> = { 1: 'characters.normalAttack', 2: 'characters.skill' };
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="crew" microLabel={t(locale, 'domain.crew.micro')} {title} description={t(locale, 'mplan.subtitle')} />

<SectionNav items={navItems} label={t(locale, 'common.onThisPage')} />

{#snippet picture(item: ReturnType<typeof material>, size: number)}
  {#if item.icon}<img src={item.icon} alt="" width={size} height={size} loading="lazy" decoding="async" class="shrink-0 object-contain" style="width:{size}px;height:{size}px" />{/if}
{/snippet}

{#snippet stockField(item: ReturnType<typeof material>)}
  <label class="flex items-center gap-1.5 text-2xs text-foam-400">
    {t(locale, 'mplan.owned')}
    <input
      class="input h-8 min-w-0 flex-1 px-2 text-right tabular-nums"
      type="number"
      inputmode="numeric"
      min="0"
      max={OWNED_LIMIT}
      placeholder="0"
      aria-label={tf(locale, 'mplan.ownedOf', { name: item.name })}
      value={owned[item.key] || ''}
      oninput={(event) => (owned[item.key] = cleanAmount(event.currentTarget.valueAsNumber))}
    />
  </label>
{/snippet}

<div class="space-y-6">
  <section id="plan-pick" class="anchor-target" aria-labelledby="mp-pick">
    <h2 id="mp-pick" class="section-title mb-1"><RubyText text={t(locale, 'mplan.pick')} /></h2>
    <p class="mb-3 text-xs text-foam-400">{t(locale, 'mplan.pickDesc')}</p>
    <div class="chip-row mb-3" role="radiogroup" aria-labelledby="mp-pick">
      {#each [['hero', 'nav.characters'], ['tidemark', 'nav.tidemarks']] as const as [id, label] (id)}
        <label class="chip-option"><input type="radio" name="kind" value={id} bind:group={tab} /><span><RubyText text={t(locale, label)} /></span></label>
      {/each}
    </div>
    <ul class="grid grid-cols-4 gap-1.5 sm:grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] sm:gap-2">
      {#each pickList as key (key)}
        {@const item = byKey.get(key)}
        {@const on = chosen.has(key)}
        <li>
          <button
            type="button"
            aria-pressed={on}
            onclick={() => toggle(key)}
            class="pick-tile h-full w-full px-1 py-2 text-center sm:px-2"
          >
            <span class="relative inline-grid overflow-hidden rounded-md">
              <Portrait src={item.image} size={56} rarity={item.rare} icon={item.kind === 'hero' ? 'users' : 'cards'} />
              {#if on}<span class="absolute inset-0 grid place-items-center bg-hull-950/50 text-foam-100"><Icon name="check" size={18} /></span>{/if}
            </span>
            <span class="line-clamp-3 text-xs leading-4 text-foam-100"><RubyText text={text(item.name)} /></span>
          </button>
        </li>
      {/each}
    </ul>
  </section>

  <div role="status">
    {#if undo}
      <p class="panel-flat flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm text-foam-200">
        <span class="min-w-0 flex-1 basis-48"><RubyText text={undo.note} /></span>
        <button type="button" class="btn h-8 text-xs" onclick={takeBack}>{t(locale, 'mplan.undo')}</button>
      </p>
    {/if}
  </div>

  {#if entries.length}
    <section id="plan-goals" aria-labelledby="mp-each" class="anchor-target space-y-2">
      <div class="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="mp-each" class="section-title grow">{t(locale, 'mplan.each')}</h2>
        <button type="button" class="btn btn-ghost h-8 text-xs" onclick={clear}>{t(locale, 'mplan.clear')}</button>
      </div>
      {#each entries as entry, index (entry.key)}
        {@const hero = byKey.get(entry.key)}
        {@const upgrade = hero.upgrade}
        {@const cost = costs[index]}
        <article class="panel p-0">
          <div class="flex items-center gap-2 p-3">
            <button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-left" aria-expanded={entry.open} onclick={() => (entry.open = !entry.open)}>
              <Icon name="chevron-down" size={14} className="shrink-0 text-foam-400 transition {entry.open ? '' : '-rotate-90'}" />
              <Portrait src={hero.image} size={32} rarity={hero.rare} icon={hero.kind === 'hero' ? 'users' : 'cards'} />
              <span class="min-w-0">
                <span class="block truncate font-semibold text-foam-100"><RubyText text={text(hero.name)} /></span>
                <span class="block truncate text-2xs text-foam-400">{hero.kind === 'tidemark' ? `${t(locale, 'mplan.tidemark')} · ` : ''}{levelText(entry.plan.levelFrom, locale)} → {entry.plan.levelTo} · {tf(locale, 'planner.ascensions', { n: cost?.breaks ?? 0 })}</span>
              </span>
            </button>
            <a href={hero.path} class="shrink-0 text-xs link">{t(locale, 'mplan.detail')}</a>
            <button type="button" class="shrink-0 rounded p-2 text-foam-400 hover:text-crimson-300" aria-label={tf(locale, 'mplan.remove', { name: text(hero.name) ?? '' })} onclick={() => toggle(entry.key)}><Icon name="x" size={14} /></button>
          </div>
          {#if entry.open && cost}
            {@const id = `mp-${entry.key.replace(':', '-')}`}
            <div class="space-y-3 border-t border-hull-700/50 p-3">
              <div class="planner-grid">
                <RangePair id="{id}-level" label={t(locale, 'common.level')} min={1} max={upgrade.maxLevel} bind:from={entry.plan.levelFrom} bind:to={entry.plan.levelTo} {...fromTo} />
                {#each upgrade.skills as skill, i (skill.slot)}
                  <RangePair
                    id="{id}-skill-{skill.slot}"
                    label={SKILL_LABEL[skill.slot] ? t(locale, SKILL_LABEL[skill.slot]) : `#${skill.slot}`}
                    min={1}
                    max={skill.max}
                    bind:from={entry.plan.skillFrom[i]}
                    bind:to={entry.plan.skillTo[i]}
                    {...fromTo}
                  />
                {/each}
                {#if upgrade.major.length}
                  <RangePair id="{id}-major" label={t(locale, 'planner.major')} min={0} max={upgrade.major.length} bind:from={entry.plan.majorFrom} bind:to={entry.plan.majorTo} {...fromTo} />
                {/if}
                {#if upgrade.minor.length}
                  <RangePair id="{id}-minor" label={t(locale, 'planner.minor')} min={0} max={upgrade.minor.length} bind:from={entry.plan.minorFrom} bind:to={entry.plan.minorTo} {...fromTo} />
                {/if}
              </div>
              <ul class="flex flex-wrap gap-1.5" aria-label={tf(locale, 'mplan.costOf', { name: text(hero.name) ?? '' })}>
                {#each costChips(cost) as mat (mat.key)}
                  <li class="reward-chip reward-chip-rarity" style={rarityStyle(mat.rare)}>{@render picture(mat, 20)}<span><RubyText text={mat.name} /></span><span class="reward-num">×{number(mat.num)}</span></li>
                {:else}
                  <li class="text-xs text-foam-500">{t(locale, 'planner.none')}</li>
                {/each}
              </ul>
              <button type="button" class="btn h-8 text-xs" onclick={() => finish(entry, cost)}><Icon name="check" size={13} />{t(locale, 'mplan.finish')}</button>
            </div>
          {/if}
        </article>
      {/each}
    </section>
  {/if}

  <section id="plan-total" class="anchor-target" aria-labelledby="mp-total">
    <div class="mb-1 flex flex-wrap items-center justify-between gap-2">
      <h2 id="mp-total" class="section-title grow">{t(locale, 'mplan.total')}</h2>
      {#if missing.size}<button type="button" class="btn btn-ghost h-8 text-xs" onclick={copyList}><Icon name="clipboard" size={13} />{t(locale, 'mplan.copy')}</button>{/if}
    </div>
    <div role="status">
      {#if copied && copied.list === listText}
        <p class="mb-2 text-xs {copied.ok ? 'text-tide-400' : 'text-foam-300'}"><RubyText text={t(locale, copied.ok ? 'mplan.copied' : 'mplan.copyByHand')} /></p>
        {#if !copied.ok}<textarea bind:this={copyField} class="input mb-3 h-32 py-2 text-xs" readonly value={copied.list} aria-label={t(locale, 'mplan.copy')}></textarea>{/if}
      {/if}
    </div>
    {#if !entries.length}
      <p class="panel map-card mt-3 p-4 text-sm text-foam-400"><ContourLines />{t(locale, 'mplan.empty')}</p>
    {:else if !kinds}
      <p class="panel mt-3 p-4 text-sm text-foam-400">{t(locale, 'planner.none')}</p>
    {:else}
      <p class="mb-3 text-xs text-foam-400">{tf(locale, 'mplan.summary', { n: entries.length })} {t(locale, 'mplan.ownedHint')} <strong class="font-semibold text-foam-200">{tf(locale, 'mplan.enough', { n: enough, total: kinds })}</strong></p>
      <div class="space-y-3">
        {#each total.exp as pool (pool.id)}
          {@const done = !pool.missing.size}
          <div class="panel p-3 sm:p-4">
            <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
              <h3 class="font-semibold text-foam-100"><RubyText text={t(locale, tidemarkExp.has(pool.items[0][0]) ? 'mplan.expTidemark' : 'mplan.expHero')} /></h3>
              <p class="tabular-nums text-foam-300">{tf(locale, 'mplan.expOf', { have: number(Math.min(pool.stock, pool.exp)), need: number(pool.exp) })}</p>
            </div>
            <progress class="progress-bar mt-2" max={pool.exp} value={Math.min(pool.stock, pool.exp)} aria-label={t(locale, 'mplan.total')}></progress>
            <ul class="mt-3 grid gap-2 sm:grid-cols-3">
              {#each pool.items as [key, worth] (key)}
                {@const item = material(key)}
                <li class="tile space-y-1.5">
                  <p class="flex items-center gap-1.5 text-xs">{@render picture(item, 24)}<a href={item.path} class="min-w-0 flex-1 truncate text-foam-100 hover:text-crimson-300"><RubyText text={item.name} /></a><span class="shrink-0 text-2xs tabular-nums text-foam-400">{number(worth)} EXP</span></p>
                  {@render stockField(item)}
                </li>
              {/each}
            </ul>
            <p class="mt-3 text-xs {done ? 'text-tide-400' : 'text-foam-300'}">
              {#if done}<Icon name="check" size={13} className="mr-1 inline-block align-[-2px]" /><RubyText text={t(locale, 'mplan.covered')} />
              {:else}{t(locale, 'mplan.missing')}: <span class="font-semibold text-foam-50">{[...pool.missing].map(([key, num]) => `${material(key).name} ×${number(num)}`).join(' + ')}</span>{/if}
            </p>
          </div>
        {/each}
        {#if items.length}
          <ul class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9.5rem),1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]">
            {#each items as item (item.key)}
              <li class="mat-tile" style={rarityStyle(item.rare)}>
                <span class="flex min-h-8 items-start gap-1.5">
                  {@render picture(item, 32)}
                  <svelte:element this={item.path ? 'a' : 'span'} href={item.path ?? undefined} class="line-clamp-3 text-xs leading-4 text-foam-100 {item.path ? 'hover:text-crimson-300' : ''}"><RubyText text={item.name} /></svelte:element>
                </span>
                <span class="mt-auto flex items-baseline justify-between gap-2">
                  <span class="font-display text-base tabular-nums text-foam-50">×{number(item.need)}</span>
                  {#if !item.missing}<span class="inline-flex items-center gap-1 text-2xs font-semibold text-tide-400"><Icon name="check" size={12} /><RubyText text={t(locale, 'mplan.covered')} /></span>
                  {:else if owned[item.key]}<span class="text-right text-2xs tabular-nums text-foam-300">{tf(locale, 'mplan.short', { n: number(item.missing) })}</span>{/if}
                </span>
                {@render stockField(item)}
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    {/if}
  </section>

  {#if places.length}
    <section id="plan-farm" class="anchor-target" aria-labelledby="mp-farm">
      <h2 id="mp-farm" class="section-title mb-1">{t(locale, 'mplan.farm')}</h2>
      <p class="mb-3 text-xs text-foam-400">{t(locale, 'mplan.farmDesc')}{#if farmTotal.runs}{' '}<strong class="font-semibold text-foam-200" data-farm-total>{tf(locale, 'mplan.farmTotal', { runs: number(farmTotal.runs), cost: number(farmTotal.cost), vigor })}</strong>{/if}</p>
      <div class="grid gap-2 lg:grid-cols-2">
        {#each places as place (place.id)}
          <div class="panel-flat news-card p-3 sm:p-4">
            <h3 class="text-sm font-semibold text-foam-100">
              {#if place.path}<a href={place.path} class="hover:text-crimson-300"><RubyText text={place.name} /></a>{:else}<RubyText text={place.name} />{/if}
              {#if place.note}<span class="ml-1 text-xs font-normal text-foam-400"><RubyText text={place.note} /></span>{/if}
            </h3>
            {#if place.farm}
              <div class="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-foam-300">
                <p class="tabular-nums">
                  {#if place.farm.total}
                    <span class="font-display text-base text-foam-50">{tf(locale, 'mplan.runs', { n: number(place.farm.total) })}</span>
                    <span class="text-foam-400">· {number(place.farm.cost)} {vigor}</span>
                    {#if place.farm.runs.length > 1}<span class="block text-2xs text-foam-400">{place.farm.runs.map(({ index, runs }: { index: string; runs: number }) => `${tf(locale, 'res.floor', { n: index })} ×${number(runs)}`).join(' · ')}</span>{/if}
                  {/if}
                  {#if place.farm.unreachable.length}<span class="block text-2xs text-crimson-300">{tf(locale, 'mplan.outOfReach', { names: place.farm.unreachable.map(nameOfNeed).join(', ') })}</span>{/if}
                </p>
                <label class="flex items-center gap-1.5 text-2xs text-foam-400">
                  {t(locale, 'mplan.topFloor')}<span class="sr-only"> (<RubyText text={place.name} />)</span>
                  <select class="select h-8 w-auto text-xs" value={topOf(place)} onchange={(event) => (topFloor[place.id] = event.currentTarget.value)}>
                    {#each place.floors as floor (floor.index)}<option value={floor.index}>{tf(locale, 'res.floor', { n: floor.index })} · {levelText(floor.level, locale)}</option>{/each}
                  </select>
                </label>
              </div>
            {/if}
            <ul class="mt-2 flex flex-wrap gap-1.5">
              {#each inOrder(place.keys) as key (key)}
                {@const item = material(key)}
                <li>
                  <svelte:element this={item.path ? 'a' : 'span'} href={item.path ?? undefined} class="reward-chip reward-chip-rarity {item.path ? 'hover:text-crimson-300' : ''}" style={rarityStyle(item.rare)}>
                    {@render picture(item, 20)}<span><RubyText text={item.name} /></span><span class="reward-num">×{number(missing.get(key) ?? 0)}</span>
                    {#if data.materials[key].stages}<span class="reward-chance">{tf(locale, 'res.floors', { n: data.materials[key].stages })}</span>{/if}
                  </svelte:element>
                </li>
              {/each}
            </ul>
          </div>
        {/each}
      </div>
    </section>
  {/if}
  <p class="text-2xs leading-4 text-foam-500"><RubyText text={t(locale, 'mplan.note')} /></p>
</div>
