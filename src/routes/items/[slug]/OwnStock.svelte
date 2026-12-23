<script lang="ts">
  import { onMount } from 'svelte';
  import { t, tf, type Locale } from '#lib/i18n';
  import { cleanAmount, loadOwned, OWNED_LIMIT, saveOwned } from '#lib/planner-store';

  // The amount in stock of an upgrade material: the same number as in the planner.
  let { stockKey, name, locale }: { stockKey: string; name: string; locale: Locale } = $props();

  let amount = $state<number | null>(null);
  onMount(() => (amount = loadOwned().get(stockKey) ?? 0));

  function keep(value: number) {
    amount = cleanAmount(value);
    const owned = loadOwned();
    if (amount) owned.set(stockKey, amount);
    else owned.delete(stockKey);
    saveOwned(owned);
  }
</script>

<div class="panel-flat flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-xs text-foam-400">
  <label class="flex items-center gap-2 text-sm text-foam-200">
    {t(locale, 'mplan.owned')}
    <input
      class="input h-9 w-32 text-right tabular-nums"
      type="number"
      inputmode="numeric"
      min="0"
      max={OWNED_LIMIT}
      placeholder="0"
      aria-label={tf(locale, 'mplan.ownedOf', { name })}
      disabled={amount === null}
      value={amount || ''}
      oninput={(event) => keep(event.currentTarget.valueAsNumber)}
    />
  </label>
  <p class="min-w-0 flex-1 basis-56">{t(locale, 'items.stockNote')} <a href="/planner" class="link whitespace-nowrap">{t(locale, 'nav.planner')}</a></p>
</div>
