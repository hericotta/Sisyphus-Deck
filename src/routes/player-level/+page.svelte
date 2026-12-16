<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let pl = $derived(data.playerLevel ?? { levels: [] });
  const text = (value: any) => display(value, locale).text;
  let title = $derived(t(locale, 'nav.playerLevel'));
  let from = $state(1);
  let to = $state(100);
  let maxLevel = $derived(pl.levels.length || 100);
  // EXP from level `from` to level `to`: the rows from..to-1 hold the EXP to reach the next level.
  let expNeeded = $derived(pl.levels.filter((row: any) => row.level >= from && row.level < to).reduce((sum: number, row: any) => sum + (row.exp ?? 0), 0));
  let staminaName = $derived(text(pl.stamina) ?? '');
</script>

<svelte:head><title>{title} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader domain="systems" microLabel={t(locale, 'domain.systems.micro')} {title} description={tf(locale, 'pl.subtitle', { stamina: staminaName })} />

<div class="space-y-6">
  <section class="panel p-4 sm:p-5">
    <h2 class="section-title mb-3">{t(locale, 'pl.calc')}</h2>
    <div class="flex flex-wrap items-end gap-3 text-sm">
      <label class="flex flex-col gap-1 text-xs text-foam-400">{t(locale, 'pl.from')}<input type="number" class="input h-9 w-24" min="1" max={maxLevel} bind:value={from} /></label>
      <label class="flex flex-col gap-1 text-xs text-foam-400">{t(locale, 'pl.to')}<input type="number" class="input h-9 w-24" min="1" max={maxLevel} bind:value={to} /></label>
      <p class="pb-2 text-foam-200">{t(locale, 'pl.expNeeded')}: <span class="font-display text-lg text-brass-300 tabular-nums">{formatNumber(expNeeded, locale)}</span></p>
    </div>
    <p class="mt-2 text-xs text-foam-500">{tf(locale, 'pl.total', { n: formatNumber(pl.totalExp ?? 0, locale) })}</p>
  </section>

  <section>
    <h2 class="section-title mb-3">{t(locale, 'pl.table')}</h2>
    <div class="panel overflow-x-auto p-0">
      <table class="w-full min-w-[28rem] text-sm tabular-nums">
        <thead class="text-2xs uppercase tracking-wide text-foam-500">
          <tr class="border-b border-hull-600/60">
            <th class="p-2.5 text-left">{t(locale, 'pl.level')}</th>
            <th class="p-2.5 text-right">{t(locale, 'pl.exp')}</th>
            <th class="p-2.5 text-right">{tf(locale, 'pl.maxStamina', { stamina: staminaName })}</th>
            <th class="p-2.5 text-right">{tf(locale, 'pl.reward', { stamina: staminaName })}</th>
          </tr>
        </thead>
        <tbody>
          {#each pl.levels as row (row.level)}
            <tr class="border-b border-hull-700/40 last:border-0 {row.level % 10 === 0 ? 'bg-hull-900/40' : ''}">
              <td class="p-2.5 text-foam-100">{row.level}</td>
              <td class="p-2.5 text-right text-foam-300">{row.exp != null ? formatNumber(row.exp, locale) : '—'}</td>
              <td class="p-2.5 text-right text-foam-300">{row.maxStamina ?? '—'}</td>
              <td class="p-2.5 text-right text-foam-300">{row.exp != null && row.staminaReward ? `+${row.staminaReward}` : '—'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="mt-2 text-xs text-foam-500">{t(locale, 'pl.note')}</p>
  </section>
</div>
