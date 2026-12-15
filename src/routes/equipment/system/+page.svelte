<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber, rarityLabel, rarityStyle } from '#lib/format';
  import { formatAttributeType } from '#lib/attribute-registry';
  import { equipmentPositionLabel } from '#lib/enum-display';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import EquipmentTabs from '#lib/components/EquipmentTabs.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import StatTables from '#lib/components/StatTables.svelte';
  import StatTable from '#lib/components/StatTable.svelte';
  import Icon from '#lib/components/Icon.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let sys = $derived(data.system);
  const text = (value: any) => display(value, locale).text;
  const cap = (value: string | null | undefined) => (value ? value.charAt(0).toUpperCase() + value.slice(1) : '');
  const pct = (permille: number) => `${formatNumber(permille / 10, locale)}%`;
  // Unnamed attributes (#14, #15) keep their id so two of them in one slot stay distinguishable.
  const attrName = (type: number) => {
    const attr = formatAttributeType(type, 0, locale);
    return attr.known ? attr.label : `${attr.label} #${type}`;
  };

  // Rule 4 carries a {0}% the tables do not define: show X instead of a raw placeholder.
  let rules = $derived(
    (text(sys?.rules) ?? '')
      .replace(/\{0\}/g, 'X')
      .split('\n')
      .map((line) => line.replace(/^\s*\d+\.\s*/, '').trim())
      .filter(Boolean)
  );
  let qualities: any[] = $derived(sys?.qualities ?? []);
  let floatMin = $derived(Math.min(...(sys?.subFloat ?? [[1000]]).map((pair: number[]) => pair[0])));
  let floatMax = $derived(Math.max(...(sys?.subFloat ?? [[1000]]).map((pair: number[]) => pair[0])));

  // EXP per level for each quality, shown in the table dialog.
  // Main stat pool per slot, shown for one quality at a time (default: highest).
  let mainPool = $derived(sys?.mainPool ?? null);
  let mainRare = $state<number | null>(null);
  let activeRare = $derived(mainRare ?? (qualities.length ? qualities[qualities.length - 1].rare : null));
  let activeQuality = $derived(qualities.find((q) => q.rare === activeRare) ?? null);
  const mainValue = (type: number) => mainPool?.values.find((row: any) => row.rare === activeRare && row.type === type) ?? null;

  let expTabs = $derived(qualities.map((q) => ({ id: String(q.rare), label: rarityLabel(q.star), count: q.expSteps.length })));
  const expRows = (q: any) => {
    let total = 0;
    return q.expSteps.map((need: number, index: number) => ({ level: `+${index} → +${index + 1}`, need, total: (total += need) }));
  };
  let expColumns = $derived([
    { field: 'level', label: t(locale, 'equipment.levelCol') },
    { field: 'need', label: t(locale, 'equipment.expCol') },
    { field: 'total', label: t(locale, 'equipment.expTotal') }
  ]);
</script>

<svelte:head><title>{t(locale, 'equipment.systemTitle')} · {t(locale, 'site.subtitle')}</title></svelte:head>

{#snippet tabs()}<EquipmentTabs {locale} current="system" />{/snippet}
<PageHeader domain="crew" microLabel={t(locale, 'domain.crew.micro')} title={t(locale, 'equipment.systemTitle')} description={t(locale, 'equipment.systemDesc')} {tabs} />

{#if sys}
  <SectionNav
    label={t(locale, 'common.onThisPage')}
    items={[
      { id: 'eq-rules', label: t(locale, 'equipment.rules') },
      { id: 'eq-qualities', label: t(locale, 'equipment.qualities'), count: qualities.length },
      ...(mainPool ? [{ id: 'eq-mains', label: t(locale, 'equipment.mainPool'), count: mainPool.positions.length }] : []),
      { id: 'eq-subs', label: t(locale, 'equipment.subPool'), count: sys.subAttrs.length },
      { id: 'eq-materials', label: t(locale, 'equipment.materials'), count: sys.materials.length },
      ...(sys.recommend ? [{ id: 'eq-recommend', label: t(locale, 'equipment.recommend') }] : [])
    ]}
  />

  <div class="space-y-6">
    {#if rules.length}
      <section id="eq-rules" class="panel anchor-target p-4 sm:p-5">
        <h2 class="section-title mb-3">{t(locale, 'equipment.rules')}</h2>
        <ol class="list-decimal space-y-1.5 pl-5 text-sm leading-6 text-foam-300 marker:text-foam-500">
          {#each rules as line, index (index)}<li>{line}</li>{/each}
        </ol>
        <p class="mt-3 flex items-start gap-1.5 text-xs text-foam-500"><Icon name="info" size={13} className="mt-0.5 shrink-0" />{t(locale, 'equipment.rulesNote')}</p>
      </section>
    {/if}

    <section id="eq-qualities" class="anchor-target">
      <div class="mb-2 flex items-center justify-between gap-2">
        <h2 class="section-title">{t(locale, 'equipment.qualities')}</h2>
        <StatTables tabs={expTabs} label={t(locale, 'equipment.expTable')} {locale}>
          {#snippet content(tab)}
            {@const q = qualities.find((item) => String(item.rare) === tab)}
            {#if q}<StatTable rows={expRows(q)} columns={expColumns} caption={t(locale, 'equipment.expTable')} {locale} />{/if}
          {/snippet}
        </StatTables>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <caption class="sr-only">{t(locale, 'equipment.qualities')}</caption>
          <thead>
            <tr>
              <th>{t(locale, 'equipment.quality')}</th>
              <th>{t(locale, 'equipment.maxLevel')}</th>
              <th>{t(locale, 'equipment.subInit')}</th>
              <th>{t(locale, 'equipment.subRatio')}</th>
              <th>{t(locale, 'equipment.mainRand')}</th>
              <th>{t(locale, 'equipment.totalExp')}</th>
              <th>{t(locale, 'equipment.baseExp')}</th>
            </tr>
          </thead>
          <tbody>
            {#each qualities as q (q.rare)}
              {@const weightTotal = q.subInit.weights.reduce((sum: number, pair: number[]) => sum + pair[1], 0)}
              <tr>
                <td class="whitespace-nowrap"><span class="chip-rarity-text" style={rarityStyle(q.star)}>{rarityLabel(q.star)}</span> <span class="text-foam-400">{cap(text(q.color))}</span></td>
                <td>+{q.maxLevel}</td>
                <td class="whitespace-nowrap">
                  {q.subInit.weights.map((pair: number[]) => `${pair[0]} (${Math.round((pair[1] / (weightTotal || 1)) * 100)}%)`).join(' · ')}
                </td>
                <td>{pct(q.subRatio)}</td>
                <td>{pct(q.mainRand.min)}–{pct(q.mainRand.max)}</td>
                <td>{formatNumber(q.totalExp, locale)}</td>
                <td>{q.baseExp === null ? '—' : formatNumber(q.baseExp, locale)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>

    {#if mainPool}
      <section id="eq-mains" class="anchor-target">
        <div class="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h2 class="section-title">{t(locale, 'equipment.mainPool')}</h2>
          <div class="flex flex-wrap gap-1" role="group" aria-label={t(locale, 'equipment.quality')}>
            {#each qualities as q (q.rare)}
              <button type="button" class="chip text-2xs {q.rare === activeRare ? 'chip-gold' : ''}" aria-pressed={q.rare === activeRare} onclick={() => (mainRare = q.rare)}>
                <span class="chip-rarity-text" style={rarityStyle(q.star)}>{rarityLabel(q.star)}</span>
              </button>
            {/each}
          </div>
        </div>
        <p class="mb-2 text-xs text-foam-500">{tf(locale, 'equipment.mainPoolNote', { max: activeQuality?.maxLevel ?? '?' })}</p>
        <div class="table-wrap">
          <table class="data-table">
            <caption class="sr-only">{t(locale, 'equipment.mainPool')}</caption>
            <thead><tr><th>{t(locale, 'equipment.position')}</th><th>{t(locale, 'equipment.mainStats')}</th></tr></thead>
            <tbody>
              {#each mainPool.positions as slot (slot.position)}
                <tr>
                  <td class="whitespace-nowrap align-top text-foam-100">{equipmentPositionLabel(locale, slot.position)}</td>
                  <td>
                    <ul class="flex flex-wrap gap-1.5">
                      {#each slot.types as type (type)}
                        {@const row = mainValue(type)}
                        <li class="rounded-md border border-hull-600/60 bg-hull-900/40 px-2 py-1 text-xs" data-main-pool={type}>
                          <span class="text-foam-300">{attrName(type)}</span>
                          {#if row}<span class="ml-1 tabular-nums text-foam-100">{formatAttributeType(type, row.base, locale).value} → {formatAttributeType(type, row.max, locale).value}</span>{/if}
                        </li>
                      {/each}
                    </ul>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </section>
    {/if}

    <section id="eq-subs" class="anchor-target">
      <h2 class="section-title mb-1">{t(locale, 'equipment.subPool')}</h2>
      <p class="mb-2 text-xs text-foam-500">{tf(locale, 'equipment.subPoolNote', { min: pct(floatMin), max: pct(floatMax) })}</p>
      <div class="table-wrap">
        <table class="data-table">
          <caption class="sr-only">{t(locale, 'equipment.subPool')}</caption>
          <thead>
            <tr>
              <th>{t(locale, 'attr.unknown')}</th>
              {#each qualities as q (q.rare)}<th class="whitespace-nowrap"><span class="chip-rarity-text" style={rarityStyle(q.star)}>{rarityLabel(q.star)}</span></th>{/each}
              <th>{t(locale, 'equipment.chance')}</th>
            </tr>
          </thead>
          <tbody>
            {#each sys.subAttrs as sub (sub.type)}
              <tr>
                <td class="whitespace-nowrap text-foam-100">{attrName(sub.type)}</td>
                {#each qualities as q (q.rare)}
                  <td>{formatAttributeType(sub.type, Math.round((sub.value * q.subRatio) / 1000), locale).value}</td>
                {/each}
                <td>{sub.share === null ? '—' : `${formatNumber(Math.round(sub.share * 1000) / 10, locale)}%`}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>

    <section id="eq-materials" class="anchor-target">
      <h2 class="section-title mb-2">{t(locale, 'equipment.materials')}</h2>
      <ul class="grid gap-2 sm:grid-cols-3">
        {#each sys.materials as material (material.id)}
          <li>
            <svelte:element this={material.path ? 'a' : 'div'} href={material.path} class="panel-flat flex items-center justify-between gap-2 p-3 {material.path ? 'hover:border-brass-500/40' : ''}">
              <span class="text-sm text-foam-100">{text(material.name) ?? `#${material.id}`}</span>
              <span class="chip chip-gold text-2xs tabular-nums">+{formatNumber(material.exp, locale)} EXP</span>
            </svelte:element>
          </li>
        {/each}
      </ul>
    </section>

    {#if sys.recommend}
      <details id="eq-recommend" class="panel anchor-target group p-4 sm:p-5">
        <summary class="flex cursor-pointer list-none items-center justify-between gap-2">
          <h2 class="section-title">{t(locale, 'equipment.recommend')}</h2>
          <Icon name="chevron-down" size={16} className="text-foam-500 transition-transform group-open:rotate-180" />
        </summary>
        <p class="mt-2 text-xs text-foam-500">{t(locale, 'equipment.recommendHint')}</p>
        <div class="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div>
            <h3 class="mb-2 text-xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'equipment.recMain')}</h3>
            <dl class="grid gap-1.5 sm:grid-cols-2">
              {#each sys.recommend.main as slot (slot.position)}
                <div class="flex flex-wrap items-center gap-1.5 rounded-md border border-hull-600/60 bg-hull-900/40 px-2.5 py-1.5">
                  <dt class="mr-1 text-xs text-foam-400">{equipmentPositionLabel(locale, slot.position)}</dt>
                  {#each slot.types as type (type)}<dd class="chip text-2xs">{attrName(type)}</dd>{/each}
                </div>
              {/each}
            </dl>
          </div>
          <div class="space-y-4">
            <div>
              <h3 class="mb-2 text-xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'equipment.recSub')}</h3>
              <div class="flex flex-wrap gap-1.5">{#each sys.recommend.sub as type (type)}<span class="chip chip-ember text-2xs">{attrName(type)}</span>{/each}</div>
            </div>
            <div>
              <h3 class="mb-2 text-xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'equipment.recSuits')}</h3>
              <ul class="space-y-1.5">
                {#each sys.recommend.suits as suit, index (index)}
                  <li class="flex items-center justify-between gap-2 text-sm">
                    {#if suit.path}<a href={suit.path} class="link">{text(suit.name) ?? `#${suit.id}`}</a>{:else}<span>{text(suit.name) ?? `#${suit.id}`}</span>{/if}
                    {#if suit.pieces}<span class="chip text-2xs">{tf(locale, 'equipment.pcs', { n: suit.pieces })}</span>{/if}
                  </li>
                {/each}
              </ul>
            </div>
          </div>
        </div>
      </details>
    {/if}
  </div>
{:else}
  <EmptyState icon="sword" title={t(locale, 'common.noData')} />
{/if}
