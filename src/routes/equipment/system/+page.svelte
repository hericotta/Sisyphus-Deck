<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber, rarityLabel, rarityStyle } from '#lib/format';
  import { formatAttributeType } from '#lib/attribute-registry';
  import { equipmentPositionLabel } from '#lib/enum-display';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import EquipmentTabs from '#lib/components/EquipmentTabs.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import StatTables from '#lib/components/StatTables.svelte';
  import StatTable from '#lib/components/StatTable.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let sys = $derived(data.system);
  let qualities: any[] = $derived(sys?.qualities ?? []);
  const text = (value: any) => display(value, locale).text;
  const percent = (share: number) => `${formatNumber(Math.round(share * 1000) / 10, locale)}%`;
  // Attributes the data gives no name keep their number, so that two of them stay apart.
  const attrName = (type: number) => {
    const attr = formatAttributeType(type, 0, locale);
    return attr.known ? attr.label : `${attr.label} #${type}`;
  };

  // Rule 4 has a {0}% that no table fills in.
  let rules = $derived(
    (text(sys?.rules) ?? '')
      .replace(/\{0\}/g, 'X')
      .split('\n')
      .map((line) => line.replace(/^\s*\d+\.\s*/, '').trim())
      .filter(Boolean)
  );

  // The main stats are shown for one rarity at a time, the highest at first.
  let chosen = $state<number | null>(null);
  let shown = $derived(qualities.find((quality) => quality.rare === chosen) ?? qualities.at(-1));
  const mainValue = (type: number) => sys.mainValues.find((row: any) => row.rare === shown.rare && row.type === type);

  const totalExp = (quality: any) => quality.expSteps.reduce((sum: number, need: number) => sum + need, 0);
  let expTabs = $derived(qualities.map((quality) => ({ id: String(quality.rare), label: rarityLabel(quality.star, locale) })));
  let expColumns = $derived([
    { field: 'level', label: t(locale, 'common.level') },
    { field: 'need', label: t(locale, 'pl.expNeeded') },
    { field: 'total', label: t(locale, 'equipment.expTotal') }
  ]);
  function expRows(quality: any) {
    let total = 0;
    return quality.expSteps.map((need: number, index: number) => ({ level: `+${index} → +${index + 1}`, need, total: (total += need) }));
  }
</script>

<svelte:head><title>{t(locale, 'equipment.systemTitle')} · {t(locale, 'site.title')}</title></svelte:head>

{#snippet tabs()}<EquipmentTabs {locale} />{/snippet}
{#snippet stars(level: number)}<span class="chip-rarity-text whitespace-nowrap" style={rarityStyle(level)}><RubyText text={rarityLabel(level, locale)} /></span>{/snippet}
{#snippet attrs(types: number[])}
  <ul class="flex flex-wrap gap-1.5">
    {#each types as type (type)}<li class="chip"><RubyText text={attrName(type)} /></li>{/each}
  </ul>
{/snippet}

<PageHeader
  domain="crew"
  microLabel={t(locale, 'domain.crew.micro')}
  title={t(locale, 'equipment.systemTitle')}
  description={t(locale, 'equipment.systemDesc')}
  tabsLabel={t(locale, 'equipment.title')}
  {tabs}
/>

{#if sys}
  <SectionNav
    label={t(locale, 'common.onThisPage')}
    items={[
      { id: 'rules', label: t(locale, 'equipment.rules') },
      { id: 'rarities', label: t(locale, 'equipment.rare') },
      { id: 'main-stats', label: t(locale, 'equipment.mainPool') },
      { id: 'sub-stats', label: t(locale, 'equipment.subPool') },
      { id: 'materials', label: t(locale, 'equipment.materials') },
      { id: 'recommended', label: t(locale, 'equipment.recommended') }
    ]}
  />

  <div class="space-y-6">
    <section id="rules" class="panel anchor-target p-4 sm:p-5">
      <h2 class="section-title mb-3"><RubyText text={t(locale, 'equipment.rules')} /></h2>
      <ol class="list-decimal space-y-1.5 pl-5 text-sm leading-6 text-foam-300 marker:text-foam-500">
        {#each rules as line, index (index)}<li><RubyText text={line} /></li>{/each}
      </ol>
      <p class="mt-3 text-xs text-foam-500"><RubyText text={t(locale, 'equipment.rulesNote')} /></p>
    </section>

    <section id="rarities" class="anchor-target">
      <div class="mb-2 flex items-center justify-between gap-2">
        <h2 class="section-title"><RubyText text={t(locale, 'equipment.rare')} /></h2>
        <StatTables tabs={expTabs} label={t(locale, 'equipment.expTable')} {locale}>
          {#snippet content(tab)}
            {@const quality = qualities.find((entry) => String(entry.rare) === tab)}
            {#if quality}<StatTable rows={expRows(quality)} columns={expColumns} caption={t(locale, 'equipment.expTable')} {locale} />{/if}
          {/snippet}
        </StatTables>
      </div>
      <div class="panel overflow-x-auto p-0">
        <table class="w-full text-xs sm:text-sm">
          <caption class="sr-only">{t(locale, 'equipment.rare')}</caption>
          <thead class="tear-head align-bottom text-2xs text-foam-500">
            <tr>
              <th class="py-3 pl-3 text-left sm:pl-4">{t(locale, 'equipment.rare')}</th>
              <th class="py-3 pl-2 text-right">{t(locale, 'equipment.maxLevel')}</th>
              <th class="py-3 pl-3 text-right">{t(locale, 'equipment.subStart')}</th>
              <th class="py-3 pl-3 text-right">{t(locale, 'equipment.totalExp')}</th>
              <th class="py-3 pr-3 pl-3 text-right sm:pr-4">{t(locale, 'equipment.baseExp')}</th>
            </tr>
          </thead>
          <tbody class="tabular-nums">
            {#each qualities as quality (quality.rare)}
              <tr class="border-b border-hull-700/40 last:border-0" data-equip-rarity={quality.star}>
                <th scope="row" class="py-2 pl-3 text-left font-medium sm:pl-4">{@render stars(quality.star)}</th>
                <td class="py-2 pl-2 text-right text-foam-100">+{quality.maxLevel}</td>
                <td class="py-2 pl-3 text-right text-foam-200">
                  {#each quality.subStart as entry (entry.count)}<span class="block whitespace-nowrap sm:ml-3 sm:inline">{entry.count} <span class="text-foam-500">({percent(entry.chance)})</span></span>{/each}
                </td>
                <td class="py-2 pl-3 text-right text-foam-200">{formatNumber(totalExp(quality), locale)}</td>
                <td class="py-2 pr-3 pl-3 text-right text-foam-200 sm:pr-4">{formatNumber(quality.baseExp, locale)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>

    <section id="main-stats" class="anchor-target">
      <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 class="section-title"><RubyText text={t(locale, 'equipment.mainPool')} /></h2>
        <fieldset class="chip-row">
          <legend class="sr-only">{t(locale, 'equipment.rare')}</legend>
          {#each qualities as quality (quality.rare)}
            <label class="chip-option"><input type="radio" name="equip-rare" value={quality.rare} checked={quality === shown} onchange={() => (chosen = quality.rare)} /><span class="chip-rarity-text" style={rarityStyle(quality.star)}><RubyText text={rarityLabel(quality.star, locale)} /></span></label>
          {/each}
        </fieldset>
      </div>
      <dl class="panel divide-y divide-hull-700/40 px-4 text-sm">
        {#each sys.mainSlots as slot (slot.position)}
          <div class="grid gap-x-4 gap-y-2 py-3 sm:grid-cols-[7rem_minmax(0,1fr)]" data-equip-slot={slot.position}>
            <dt class="text-foam-100"><RubyText text={equipmentPositionLabel(locale, slot.position)} /></dt>
            <dd class="max-w-none">
              <ul class="grid gap-x-10 gap-y-1.5 md:grid-cols-2">
                {#each slot.types as type (type)}
                  {@const row = mainValue(type)}
                  <li class="flex items-baseline justify-between gap-3" data-main-stat={type}>
                    <span class="text-foam-300"><RubyText text={attrName(type)} /></span>
                    {#if row}<span class="whitespace-nowrap tabular-nums text-foam-100">{formatAttributeType(type, row.base, locale).value} <span class="text-foam-500">→</span> {formatAttributeType(type, Math.round(row.max), locale).value}</span>{/if}
                  </li>
                {/each}
              </ul>
            </dd>
          </div>
        {/each}
      </dl>
      <p class="mt-2 text-xs leading-5 text-foam-500"><RubyText text={`${tf(locale, 'equipment.mainStatsNote', { max: shown.maxLevel })} ${t(locale, 'equipment.unnamedStats')}`} /></p>
    </section>

    <section id="sub-stats" class="anchor-target">
      <h2 class="section-title mb-2"><RubyText text={t(locale, 'equipment.subPool')} /></h2>
      <div class="panel overflow-x-auto p-0">
        <table class="w-full text-xs sm:text-sm">
          <caption class="sr-only">{t(locale, 'equipment.subPool')}</caption>
          <thead class="tear-head text-2xs text-foam-500">
            <tr>
              <th class="py-3 pl-3 text-left sm:pl-4">{t(locale, 'attr.unknown')}</th>
              {#each qualities as quality (quality.rare)}<th class="py-3 pl-2 text-right">{@render stars(quality.star)}</th>{/each}
              <th class="py-3 pr-3 pl-2 text-right sm:pr-4">{t(locale, 'drops.chance')}</th>
            </tr>
          </thead>
          <tbody class="tabular-nums">
            {#each sys.subAttrs as sub (sub.type)}
              <tr class="border-b border-hull-700/40 last:border-0" data-sub-stat={sub.type}>
                <th scope="row" class="py-2 pl-3 text-left font-normal text-foam-100 sm:pl-4"><RubyText text={attrName(sub.type)} /></th>
                {#each qualities as quality (quality.rare)}
                  <td class="py-2 pl-2 text-right text-foam-200">{formatAttributeType(sub.type, Math.round((sub.value * quality.subRatio) / 1000), locale).value}</td>
                {/each}
                <td class="py-2 pr-3 pl-2 text-right text-foam-400 sm:pr-4">{percent(sub.chance)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p class="mt-2 text-xs leading-5 text-foam-500"><RubyText text={tf(locale, 'equipment.subPoolNote', { min: sys.subRoll[0] / 10, max: sys.subRoll[1] / 10 })} /></p>
    </section>

    <section id="materials" class="anchor-target">
      <h2 class="section-title mb-2"><RubyText text={t(locale, 'equipment.materials')} /></h2>
      <ul class="grid gap-2 sm:grid-cols-3">
        {#each sys.materials as material (material.id)}
          <li>
            <a href={material.path} class="tile flex h-full items-center gap-3 hover:text-crimson-300">
              <Portrait src={material.iconSrc} icon="package" size={36} rarity={material.rareLevel} />
              <span class="min-w-0 flex-1 text-sm text-foam-100"><RubyText text={text(material.name)} /></span>
              <span class="whitespace-nowrap text-sm font-semibold tabular-nums text-brass-300">+{formatNumber(material.exp, locale)} EXP</span>
            </a>
          </li>
        {/each}
      </ul>
    </section>

    <section id="recommended" class="panel anchor-target p-4 sm:p-5">
      <h2 class="section-title"><RubyText text={t(locale, 'equipment.recommended')} /></h2>
      <p class="mt-2 text-xs leading-5 text-foam-500"><RubyText text={t(locale, 'equipment.recommendedNote')} /></p>
      <div class="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div>
          <h3 class="mb-2 text-xs font-semibold text-foam-400"><RubyText text={t(locale, 'equipment.recMain')} /></h3>
          <dl class="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {#each sys.recommended.main as slot (slot.position)}
              <div>
                <dt class="mb-1 text-xs text-foam-300"><RubyText text={equipmentPositionLabel(locale, slot.position)} /></dt>
                <dd>{@render attrs(slot.types)}</dd>
              </div>
            {/each}
          </dl>
        </div>
        <div class="space-y-5">
          <div>
            <h3 class="mb-2 text-xs font-semibold text-foam-400"><RubyText text={t(locale, 'equipment.recSub')} /></h3>
            {@render attrs(sys.recommended.sub)}
          </div>
          <div>
            <h3 class="mb-2 text-xs font-semibold text-foam-400"><RubyText text={t(locale, 'equipment.recSuits')} /></h3>
            <ul class="space-y-1.5 text-sm">
              {#each sys.recommended.suits as suit (suit.id)}
                <li class="flex items-center justify-between gap-2">
                  <a href={suit.path} class="link"><RubyText text={text(suit.name)} /></a>
                  <span class="chip"><RubyText text={t(locale, suit.pieces === 2 ? 'equipment.suit2pc' : 'equipment.suit4pc')} /></span>
                </li>
              {/each}
            </ul>
          </div>
        </div>
      </div>
    </section>
  </div>
{:else}
  <EmptyState icon="shield" title={t(locale, 'common.noData')} />
{/if}
