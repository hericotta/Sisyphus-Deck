<script lang="ts">
  import { onMount } from 'svelte';
  import { t, tf, type Locale, type TranslationKey } from '#lib/i18n';
  import { display, formatNumber, levelText } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { checklist, totalsMark } from '#lib/checklist.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let totals = $derived(data.totals ?? {});
  const text = (value: any) => display(value, locale).text;
  const fmt = (value: number) => formatNumber(Math.round(value), locale);
  let targets: any[] = $derived(totals.targets ?? []);
  let categories: any[] = $derived(totals.categories ?? []);
  let recurring: any[] = $derived(totals.recurring ?? []);

  // Category toggles; everything one-time is included by default.
  let excluded = $state<Record<string, boolean>>({});
  let recurringOff = $state<Record<string, boolean>>({});
  let days = $state(0);
  // What this visitor has ticked off here, on /achievements or on /tasks no longer counts.
  onMount(() => checklist.load());
  const isDone = (item: any) => checklist.done.has(totalsMark(item.id));

  const sum = (list: any[]) => {
    const out: Record<string, number> = {};
    for (const entry of list) for (const [key, value] of Object.entries(entry.amounts ?? {})) out[key] = (out[key] ?? 0) + (value as number);
    return out;
  };
  let counted = $derived(categories.filter((category) => !excluded[category.id]).flatMap((category) => category.items));
  let oneTime = $derived(sum(counted));
  let received = $derived(sum(counted.filter(isDone)));
  let categoryLeft = $derived(Object.fromEntries(categories.map((category) => [category.id, sum(category.items.filter((item: any) => !isDone(item)))])));
  let doneIn = $derived(Object.fromEntries(categories.map((category) => [category.id, category.items.filter(isDone).length])));
  const periodsIn = (period: string, d: number) => (period === 'day' ? d : period === 'week' ? Math.floor(d / 7) : Math.floor(d / 30));
  let recurringTotal = $derived(
    sum(recurring.filter((entry) => !recurringOff[entry.id]).map((entry) => ({ amounts: Object.fromEntries(Object.entries(entry.amounts).map(([key, value]) => [key, (value as number) * periodsIn(entry.period, days || 0)])) })))
  );
  let grand = $derived(sum([...counted.filter((item) => !isDone(item)), { amounts: days > 0 ? recurringTotal : {} }]));
  const pulls = (amounts: Record<string, number>) => (amounts.keyStandard ?? 0) + (totals.crystalPerKey ? Math.floor((amounts.crystal ?? 0) / totals.crystalPerKey) : 0);

  const itemLabel = (item: any) => {
    if (item.unit === 'star') return [text(item.name), tf(locale, 'rt.stars', { 0: item.threshold })].filter(Boolean).join(' · ');
    if (item.unit === 'progress') return tf(locale, 'rt.progress', { 0: item.threshold });
    if (item.day) return tf(locale, 'rt.day', { 0: item.day });
    if (item.levels) return text(item.name);
    if (!item.name) return targets.filter((target) => item.amounts[target.id]).map((target) => text(target.name)).join(', ');
    return text(item.name);
  };
  const periodKey = (period: string) => (period === 'day' ? 'rt.perDay' : period === 'week' ? 'rt.perWeek' : 'rt.perMonth') as TranslationKey;
  const amountChips = (amounts: Record<string, number>) => targets.filter((target) => amounts?.[target.id]).map((target) => ({ id: target.id, value: amounts[target.id] }));
  const shortName = (id: string) => text(targets.find((target) => target.id === id)?.name) ?? id;
  let title = $derived(t(locale, 'nav.resourceTotals'));
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="recruit" microLabel={t(locale, 'domain.recruit.micro')} {title} description={t(locale, 'rt.subtitle')} />

<div class="space-y-6">
  <section class="grid gap-3 sm:grid-cols-3">
    {#each targets as target (target.id)}
      <div class="panel map-card p-4">
        <ContourLines />
        <p class="tape-label"><RubyText text={text(target.name)} />{#if received[target.id]} · {t(locale, 'rt.left')}{/if}</p>
        <p class="font-display text-3xl tabular-nums text-foam-100">{fmt(grand[target.id] ?? 0)}</p>
        {#if received[target.id] || days > 0}<p class="mt-1 text-xs text-foam-500"><RubyText text={t(locale, 'rt.total')} />: <span class="tabular-nums text-foam-300">{fmt(oneTime[target.id] ?? 0)}</span>{#if received[target.id]} · {t(locale, 'rt.received')}: <span class="tabular-nums text-foam-300">{fmt(received[target.id])}</span>{/if}{#if days > 0} · {t(locale, 'rt.estimate')}: <span class="tabular-nums text-foam-300">{fmt(recurringTotal[target.id] ?? 0)}</span>{/if}</p>{/if}
        {#if !oneTime[target.id] && !recurringTotal[target.id] && !Object.values(excluded).some(Boolean)}<p class="mt-1 text-xs text-crimson-300">{t(locale, 'rt.noneFree')}</p>{/if}
      </div>
    {/each}
  </section>

  {#if totals.crystalPerKey}
    <section class="panel map-card flex flex-wrap items-center gap-x-4 gap-y-1 p-4">
      <ContourLines />
      <p class="text-sm text-foam-300">{t(locale, 'rt.pulls')}</p>
      <span class="chevrons" aria-hidden="true"></span>
      <p class="title-crimson font-display text-2xl tabular-nums">≈ {fmt(pulls(grand))}</p>
      <p class="w-full text-xs text-foam-500"><RubyText text={tf(locale, 'rt.pullsNote', { 0: totals.crystalPerKey })} /></p>
    </section>
  {/if}

  <section>
    <div class="mb-1 flex flex-wrap items-center gap-2">
      <h2 class="section-title grow">{t(locale, 'rt.sources')}</h2>
      <button type="button" class="chip text-2xs" onclick={() => (excluded = {})}>{t(locale, 'rt.selectAll')}</button>
    </div>
    <p class="mb-3 text-xs text-foam-400"><RubyText text={t(locale, 'rt.markNote')} /> {t(locale, 'check.storage')}</p>
    <ul class="space-y-2">
      {#each categories as category (category.id)}
        {@const all = doneIn[category.id] === category.items.length}
        <li class="panel flex items-start gap-1 p-0">
          <label class="check-hit"><input
            type="checkbox"
            class="check-box ml-3 mt-4"
            checked={!excluded[category.id]}
            onchange={(event) => (excluded = { ...excluded, [category.id]: !(event.currentTarget as HTMLInputElement).checked })}
            aria-label={t(locale, `rt.cat.${category.id}` as TranslationKey)}
          /></label>
          <details class="fold min-w-0 flex-1">
            <summary class="flex cursor-pointer flex-wrap items-center gap-2 p-3 pl-1.5">
              <span class="min-w-0 flex-1 basis-40 font-medium text-foam-100">
                <RubyText text={t(locale, `rt.cat.${category.id}` as TranslationKey)} />
                <span class="ml-1 whitespace-nowrap text-2xs font-normal text-foam-500 tabular-nums">{doneIn[category.id] ? `${doneIn[category.id]}/` : ''}{category.items.length} {t(locale, 'rt.items')}</span>
              </span>
              <span class="ml-auto flex flex-wrap gap-1.5 text-xs">
                {#each amountChips(categoryLeft[category.id]) as chip (chip.id)}<span class="chip tabular-nums"><RubyText text={shortName(chip.id)} /> {fmt(chip.value)}</span>
                {:else}<span class="chip chip-jade"><Icon name="check" size={11} />{t(locale, 'rt.allReceived')}</span>{/each}
              </span>
            </summary>
            <div class="border-t border-hull-600/60 pl-1.5 pt-2">
              <button type="button" class="link-muted text-xs" disabled={!checklist.ready} onclick={() => checklist.markAll(category.items.map((item: any) => totalsMark(item.id)), !all)}><RubyText text={t(locale, all ? 'check.clear' : 'rt.markAll')} /></button>
            </div>
            <ul class="grid grid-cols-1 gap-x-4 pb-2 pl-1.5 pr-3 text-xs lg:grid-cols-2">
              {#each category.items as item (item.id)}
                {@const done = isDone(item)}
                <li class="flex items-start gap-2 py-1 pointer-coarse:py-2.5">
                  <label class="check-hit"><input type="checkbox" class="check-box check-done" checked={done} disabled={!checklist.ready} aria-label={tf(locale, 'rt.mark', { name: [itemLabel(item), text(item.sub), item.level && levelText(item.level, locale, 'Lv ')].filter(Boolean).join(' - ') })} onchange={(event) => checklist.mark(totalsMark(item.id), event.currentTarget.checked)} /></label>
                  <span class="min-w-0 flex-1 break-words {done ? 'line-through' : ''}">
                    {#if item.path}<a href={item.path} class="text-foam-200 hover:text-crimson-300"><RubyText text={itemLabel(item)} /></a>{:else}<span class="text-foam-200"><RubyText text={itemLabel(item)} /></span>{/if}
                    {#if text(item.sub)}<span class="text-foam-500"> · <RubyText text={text(item.sub)} /></span>{/if}
                    {#if item.level}<span class="text-foam-500" title={t(locale, 'stage.level')}> · {levelText(item.level, locale, 'Lv ')}</span>{/if}
                    {#if item.levels}<span class="text-foam-500"> · {tf(locale, 'rt.levels', { 0: item.levels })}</span>{/if}
                  </span>
                  <span class="max-w-[45%] text-right tabular-nums text-foam-400 sm:max-w-[60%]"><RubyText text={amountChips(item.amounts).map((chip) => `${fmt(chip.value)} ${shortName(chip.id)}`).join(' · ')} /></span>
                </li>
              {/each}
            </ul>
          </details>
        </li>
      {/each}
    </ul>
  </section>

  <section class="panel p-4 sm:p-5">
    <h2 class="section-title">{t(locale, 'rt.recurring')}</h2>
    <p class="mt-1 text-sm text-foam-400">{t(locale, 'rt.recurringNote')}</p>
    <label class="mt-3 flex items-center gap-2 text-sm text-foam-200">
      {t(locale, 'rt.days')}
      <input type="number" min="0" max="3650" bind:value={days} class="w-24 rounded-md border border-hull-600 bg-hull-900/60 px-2 py-1 tabular-nums" />
    </label>
    <ul class="mt-3 space-y-1.5 text-sm">
      {#each recurring as entry (entry.id)}
        <li class="flex flex-wrap items-center gap-2 pointer-coarse:py-2">
          <label class="check-hit"><input type="checkbox" class="check-box" checked={!recurringOff[entry.id]} onchange={(event) => (recurringOff = { ...recurringOff, [entry.id]: !(event.currentTarget as HTMLInputElement).checked })} aria-label={t(locale, `rt.rec.${entry.id}` as TranslationKey)} /></label>
          <span class="text-foam-200"><RubyText text={t(locale, `rt.rec.${entry.id}` as TranslationKey)} /></span>
          <span class="ml-auto tabular-nums text-foam-400"><RubyText text={amountChips(entry.amounts).map((chip) => `${fmt(chip.value)} ${shortName(chip.id)}`).join(' · ')} /> <RubyText text={t(locale, periodKey(entry.period))} /></span>
        </li>
      {/each}
    </ul>
  </section>

  <p class="flex items-start gap-2 text-xs text-foam-500"><Icon name="info" size={14} className="mt-0.5 shrink-0" /><RubyText text={t(locale, 'rt.method')} /></p>
</div>
