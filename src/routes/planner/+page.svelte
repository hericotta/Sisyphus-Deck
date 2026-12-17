<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber, rarityStyle } from '#lib/format';
  import { cardSrc, r2Src } from '#lib/assets';
  import { addCosts, expToItems, fullPlan, levelCosts, skillCosts, sortedEntries, type PlanState } from '#lib/planner';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import RangePair from '#lib/components/RangePair.svelte';
  import Icon from '#lib/components/Icon.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  const text = (value: any) => display(value, locale).text;
  let title = $derived(t(locale, 'nav.planner'));
  type Kind = 'hero' | 'tidemark';
  // Entries are keyed "hero:3001" / "tidemark:300101".
  let byKey = $derived(
    new Map<string, any>([
      ...data.heroes.map((hero: any) => [`hero:${hero.id}`, { ...hero, kind: 'hero' }] as [string, any]),
      ...(data.tidemarks ?? []).map((card: any) => [`tidemark:${card.id}`, { ...card, kind: 'tidemark' }] as [string, any])
    ])
  );

  type Entry = { key: string; open: boolean; plan: PlanState };
  const STORAGE_KEY = 'planner.v1';
  let tab = $state<Kind>('hero');

  // Clamp a stored plan to the character's current data (tables can change).
  function sanitize(upgrade: any, plan: any): PlanState {
    const base = fullPlan(upgrade);
    const clamp = (value: any, min: number, max: number, fallback: number) =>
      Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
    const maxLevel = base.levelTo;
    const levelFrom = clamp(plan?.levelFrom, 1, maxLevel, 1);
    return {
      levelFrom,
      levelTo: clamp(plan?.levelTo, levelFrom, maxLevel, maxLevel),
      skillFrom: upgrade.skills.map((skill: any, i: number) => clamp(plan?.skillFrom?.[i], 1, skill.max, 1)),
      skillTo: upgrade.skills.map((skill: any, i: number) => clamp(plan?.skillTo?.[i], 1, skill.max, skill.max)),
      majorFrom: clamp(plan?.majorFrom, 0, base.majorTo, 0),
      majorTo: clamp(plan?.majorTo, 0, base.majorTo, base.majorTo),
      minorFrom: clamp(plan?.minorFrom, 0, base.minorTo, 0),
      minorTo: clamp(plan?.minorTo, 0, base.minorTo, base.minorTo)
    };
  }

  function load(): Entry[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
      return (Array.isArray(saved) ? saved : [])
        // Older saves stored only character ids.
        .map((entry: any) => ({ key: typeof entry?.key === 'string' ? entry.key : `hero:${entry?.id}`, plan: entry?.plan }))
        .filter((entry: any) => byKey.has(entry.key))
        .map((entry: any) => ({ key: entry.key, open: false, plan: sanitize(byKey.get(entry.key).upgrade, entry.plan) }));
    } catch {
      return [];
    }
  }

  let entries = $state<Entry[]>([]);
  let loaded = $state(false);
  $effect(() => {
    if (!loaded) {
      entries = load();
      loaded = true;
    }
  });
  $effect(() => {
    if (!loaded) return;
    const snapshot = JSON.stringify(entries.map((entry) => ({ key: entry.key, plan: entry.plan })));
    try {
      localStorage.setItem(STORAGE_KEY, snapshot);
    } catch {
      /* storage full or blocked: the plan just isn't kept */
    }
  });

  let chosen = $derived(new Set(entries.map((entry) => entry.key)));
  function toggle(key: string) {
    if (chosen.has(key)) entries = entries.filter((entry) => entry.key !== key);
    else entries = [...entries, { key, open: true, plan: fullPlan(byKey.get(key).upgrade) }];
  }
  let pickList = $derived(tab === 'hero' ? data.heroes.map((hero: any) => `hero:${hero.id}`) : (data.tidemarks ?? []).map((card: any) => `tidemark:${card.id}`));

  // Totals: EXP is pooled per EXP-item set before it is converted, so leftover
  // EXP from one character is not rounded up separately for each.
  function costOf(entry: Entry) {
    const upgrade = byKey.get(entry.key).upgrade;
    const level = levelCosts(upgrade, entry.plan.levelFrom, entry.plan.levelTo);
    const sum = addCosts(new Map(level.sum), [...skillCosts(upgrade, entry.plan)]);
    return { sum, exp: level.exp, breaks: level.breaks, expItems: upgrade.expItems ?? [] };
  }
  let costs = $derived(entries.map((entry) => ({ key: entry.key, ...costOf(entry) })));
  let total = $derived.by(() => {
    const sum = new Map<string, number>();
    const expPools = new Map<string, { items: any; exp: number }>();
    for (const cost of costs) {
      addCosts(sum, [...cost.sum]);
      const sig = JSON.stringify(cost.expItems);
      const pool = expPools.get(sig) ?? { items: cost.expItems, exp: 0 };
      pool.exp += cost.exp;
      expPools.set(sig, pool);
    }
    for (const pool of expPools.values()) addCosts(sum, [...expToItems(pool.exp, pool.items)]);
    return sum;
  });
  // Every EXP-item set ranks ahead of other items (character records first).
  let expItems = $derived([...new Map(costs.flatMap((cost) => cost.expItems).map((item: any) => [item[0], item])).values()]);
  function list(sum: Map<string, number>) {
    return sortedEntries(sum, expItems, data.materials).map(([key, num]) => {
      const ref = data.materials[key];
      return { key, num, name: text(ref?.name) ?? (key === 'cree' ? 'Cree' : `#${key}`), path: ref?.path ?? null, rare: ref?.rare ?? null, icon: r2Src(ref?.iconSrc) };
    });
  }
  let totalList = $derived(list(total));
  let fromTo = $derived({ fromLabel: t(locale, 'planner.from'), toLabel: t(locale, 'planner.to') });
  const SKILL_LABEL: Record<number, 'characters.normalAttack' | 'characters.skill'> = { 1: 'characters.normalAttack', 2: 'characters.skill' };
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="crew" microLabel={t(locale, 'domain.crew.micro')} {title} description={t(locale, 'mplan.subtitle')} />

<div class="space-y-6">
  <section aria-labelledby="mp-pick">
    <h2 id="mp-pick" class="section-title mb-1">{t(locale, 'mplan.pick')}</h2>
    <p class="mb-3 text-xs text-foam-400">{t(locale, 'mplan.pickDesc')}</p>
    <div class="mb-3 flex gap-2" role="tablist">
      {#each [['hero', 'nav.characters'], ['tidemark', 'nav.tidemarks']] as [id, label] (id)}
        <button type="button" role="tab" aria-selected={tab === id} class="chip-option" onclick={() => (tab = id as Kind)}>{t(locale, label as any)}</button>
      {/each}
    </div>
    <ul class="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
      {#each pickList as key (key)}
        {@const item = byKey.get(key)}
        {@const src = cardSrc(item.card)}
        {@const on = chosen.has(key)}
        <li>
          <button
            type="button"
            aria-pressed={on}
            onclick={() => toggle(key)}
            class="flex w-full flex-col items-center gap-1 rounded-lg border p-2 text-center transition {on ? 'border-brass-400 bg-brass-500/15' : 'border-hull-600/60 bg-hull-900/40 hover:border-hull-500'}"
          >
            <span class="relative grid h-12 w-12 place-items-center overflow-hidden rounded-full border border-hull-600/70 bg-hull-900/60 text-foam-500" style={rarityStyle(item.rare)}>
              {#if src}<img {src} alt="" loading="lazy" class="h-full w-full object-cover object-top" />{:else}<Icon name={item.kind === 'hero' ? 'users' : 'layers'} size={16} />{/if}
              {#if on}<span class="absolute inset-0 grid place-items-center bg-hull-950/50 text-brass-200"><Icon name="check" size={18} /></span>{/if}
            </span>
            <span class="line-clamp-2 text-xs leading-4 text-foam-100">{text(item.name)}</span>
          </button>
        </li>
      {/each}
    </ul>
  </section>

  <section aria-labelledby="mp-total">
    <div class="mb-3 flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="mp-total" class="section-title">{t(locale, 'mplan.total')}</h2>
      {#if entries.length}
        <button type="button" class="btn-ghost text-xs" onclick={() => (entries = [])}>{t(locale, 'mplan.clear')}</button>
      {/if}
    </div>
    {#if !entries.length}
      <p class="panel p-4 text-sm text-foam-400">{t(locale, 'mplan.empty')}</p>
    {:else}
      <div class="panel p-4">
        <p class="mb-3 text-xs text-foam-400">{tf(locale, 'mplan.summary', { n: entries.length })}</p>
        {#if totalList.length}
          <ul class="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2">
            {#each totalList as mat (mat.key)}
              <li>
                <svelte:element this={mat.path ? 'a' : 'div'} href={mat.path ?? undefined} class="mat-tile" style={rarityStyle(mat.rare)}>
                  <span class="flex items-start gap-1.5">{#if mat.icon}<img src={mat.icon} alt="" loading="lazy" decoding="async" class="-ml-0.5 h-8 w-8 shrink-0 object-contain" />{/if}<span class="line-clamp-2 text-xs leading-4 text-foam-200">{mat.name}</span></span>
                  <span class="mt-auto font-display text-base tabular-nums text-foam-50">×{formatNumber(mat.num, locale)}</span>
                </svelte:element>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="text-xs text-foam-500">{t(locale, 'planner.none')}</p>
        {/if}
      </div>
    {/if}
  </section>

  {#if entries.length}
    <section aria-labelledby="mp-each" class="space-y-2">
      <h2 id="mp-each" class="section-title mb-1">{t(locale, 'mplan.each')}</h2>
      {#each entries as entry, index (entry.key)}
        {@const hero = byKey.get(entry.key)}
        {@const upgrade = hero.upgrade}
        {@const cost = costs[index]}
        <article class="panel p-0">
          <div class="flex items-center gap-2 p-3">
            <button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-left" aria-expanded={entry.open} onclick={() => (entry.open = !entry.open)}>
              <Icon name="chevron-down" size={14} className="shrink-0 text-foam-400 transition {entry.open ? '' : '-rotate-90'}" />
              <span class="truncate font-semibold text-foam-100">{text(hero.name)}</span>
              {#if hero.kind === 'tidemark'}<span class="chip shrink-0">{t(locale, 'mplan.tidemark')}</span>{/if}
              <span class="shrink-0 text-2xs text-foam-400">Lv.{entry.plan.levelFrom} → {entry.plan.levelTo} · {tf(locale, 'planner.ascensions', { n: cost?.breaks ?? 0 })}</span>
            </button>
            <a href={hero.path} class="shrink-0 text-xs text-brass-300 hover:text-brass-200">{t(locale, 'mplan.detail')}</a>
            <button type="button" class="shrink-0 rounded p-1 text-foam-400 hover:text-crimson-300" aria-label={tf(locale, 'mplan.remove', { name: text(hero.name) ?? '' })} onclick={() => toggle(entry.key)}><Icon name="x" size={14} /></button>
          </div>
          {#if entry.open}
            <div class="planner-grid border-t border-hull-700/50 p-3">
              <RangePair id="mp-{entry.key.replace(':', '-')}-level" label={t(locale, 'common.level')} min={1} max={upgrade.maxLevel} bind:from={entry.plan.levelFrom} bind:to={entry.plan.levelTo} {...fromTo} />
              {#each upgrade.skills as skill, i (skill.slot)}
                <RangePair
                  id="mp-{entry.key.replace(':', '-')}-skill-{skill.slot}"
                  label={SKILL_LABEL[skill.slot] ? t(locale, SKILL_LABEL[skill.slot]) : `#${skill.slot}`}
                  min={1}
                  max={skill.max}
                  bind:from={entry.plan.skillFrom[i]}
                  bind:to={entry.plan.skillTo[i]}
                  {...fromTo}
                />
              {/each}
              {#if upgrade.major.length}
                <RangePair id="mp-{entry.key.replace(':', '-')}-major" label={t(locale, 'planner.major')} min={0} max={upgrade.major.length} bind:from={entry.plan.majorFrom} bind:to={entry.plan.majorTo} {...fromTo} />
              {/if}
              {#if upgrade.minor.length}
                <RangePair id="mp-{entry.key.replace(':', '-')}-minor" label={t(locale, 'planner.minor')} min={0} max={upgrade.minor.length} bind:from={entry.plan.minorFrom} bind:to={entry.plan.minorTo} {...fromTo} />
              {/if}
            </div>
          {/if}
        </article>
      {/each}
    </section>
  {/if}
  <p class="text-2xs leading-4 text-foam-500">{t(locale, 'mplan.note')}</p>
</div>
