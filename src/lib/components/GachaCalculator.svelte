<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber } from '#lib/format';
  import { chanceWithin, pullsFor } from '#lib/gacha-calc';

  let { banners, odds, locale }: { banners: any[]; odds: any[]; locale: Locale } = $props();

  // Banners that have a pity curve (each curve lists the banners it covers).
  let options = $derived(
    banners
      .map((banner: any) => ({ banner, curve: odds.find((curve: any) => curve.banners.some((b: any) => b.id === banner.id)) }))
      .filter((option: any) => option.curve)
  );
  // Start on the first limited banner (the usual question), else the first one.
  const initial = (() => (banners.find((b: any) => b.upRate) ?? banners[0])?.id ?? null)();
  let bannerId = $state<number | null>(initial);
  let current = $derived(options.find((option: any) => option.banner.id === bannerId) ?? options[0] ?? null);
  let hard = $derived(current?.curve.hard ?? 1);
  let upRate = $derived<number | null>(current?.banner.upRate ?? null);

  let pity = $state(0);
  let guaranteed = $state(false);
  let target = $state(1);
  let pulls = $state(80);

  const clampInt = (value: number, min: number, max: number) => (Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : min);
  let input = $derived({
    chances: (current?.curve.pulls ?? []).map((row: any) => row.chance),
    upRate,
    pity: clampInt(pity, 0, hard - 1),
    guaranteed: Boolean(upRate) && guaranteed,
    target: clampInt(target, 1, 7)
  });
  let chance = $derived(current ? chanceWithin(input, clampInt(pulls, 0, 3000)) : 0);
  const MARKS = [0.5, 0.9];
  let plan = $derived(current ? pullsFor(input, MARKS) : null);

  const pct = (value: number) =>
    `${new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : locale === 'zh' ? 'zh-CN' : 'en-US', { maximumFractionDigits: value > 0.999 && value < 1 ? 2 : 1 }).format(value * 100)}%`;
  let keyName = $derived(display(current?.banner.costItem?.name, locale).text ?? '');
  let perPull = $derived(current?.banner.costItem?.num ?? 1);
</script>

{#if current}
  <div class="panel p-4 sm:p-5">
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <label class="flex flex-col gap-1 text-xs text-foam-400 lg:col-span-2">
        {t(locale, 'gcalc.banner')}
        <select class="calc-field" bind:value={bannerId}>
          {#each options as option (option.banner.id)}
            <option value={option.banner.id}>{display(option.banner.name, locale).text}</option>
          {/each}
        </select>
      </label>
      <label class="flex flex-col gap-1 text-xs text-foam-400">
        {tf(locale, 'gcalc.pity', { max: hard - 1 })}
        <input class="calc-field" type="number" inputmode="numeric" min="0" max={hard - 1} bind:value={pity} />
      </label>
      <label class="flex flex-col gap-1 text-xs text-foam-400">
        {t(locale, upRate ? 'gcalc.targetUp' : 'gcalc.target')}
        <input class="calc-field" type="number" inputmode="numeric" min="1" max="7" bind:value={target} />
      </label>
      <label class="flex flex-col gap-1 text-xs text-foam-400">
        {t(locale, 'gcalc.pulls')}
        <input class="calc-field" type="number" inputmode="numeric" min="0" max="3000" step="10" bind:value={pulls} />
      </label>
    </div>
    {#if upRate}
      <label class="mt-3 flex items-center gap-2 text-sm text-foam-200">
        <input type="checkbox" bind:checked={guaranteed} class="h-4 w-4 accent-[var(--color-brass-400)]" />
        {t(locale, 'gcalc.guaranteed')}
      </label>
    {/if}

    <div class="mt-4 grid gap-3 border-t border-hull-700/50 pt-4 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-6">
      <div>
        <p class="text-2xs uppercase tracking-wide text-foam-500">{tf(locale, 'gcalc.chanceIn', { n: formatNumber(clampInt(pulls, 0, 3000), locale) })}</p>
        <p class="font-display text-4xl tabular-nums text-brass-200">{pct(chance)}</p>
        <p class="mt-0.5 text-2xs text-foam-500">{formatNumber(clampInt(pulls, 0, 3000) * perPull, locale)} × {keyName}</p>
      </div>
      {#if plan}
        <dl class="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
          <div><dt class="text-2xs text-foam-500">{t(locale, 'gcalc.expected')}</dt><dd class="tabular-nums text-foam-100">{plan.expected.toFixed(1)}</dd></div>
          <div><dt class="text-2xs text-foam-500">{tf(locale, 'gcalc.for', { p: '50%' })}</dt><dd class="tabular-nums text-foam-100">{plan.marks.get(0.5) ?? '—'}</dd></div>
          <div><dt class="text-2xs text-foam-500">{tf(locale, 'gcalc.for', { p: '90%' })}</dt><dd class="tabular-nums text-foam-100">{plan.marks.get(0.9) ?? '—'}</dd></div>
          <div><dt class="text-2xs text-foam-500">{t(locale, 'gcalc.worst')}</dt><dd class="tabular-nums text-foam-100">{plan.worst}</dd></div>
        </dl>
      {/if}
    </div>
    <p class="mt-3 text-2xs leading-4 text-foam-500">{t(locale, upRate ? 'gcalc.noteUp' : 'gcalc.note')}</p>
  </div>
{/if}

<style>
  .calc-field {
    border-radius: 0.375rem;
    border: 1px solid color-mix(in srgb, var(--color-hull-600) 70%, transparent);
    background: color-mix(in srgb, var(--color-hull-900) 60%, transparent);
    padding: 0.375rem 0.5rem;
    font-size: 0.875rem;
    color: var(--color-foam-100);
  }
</style>
