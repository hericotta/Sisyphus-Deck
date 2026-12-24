<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  /** How many entries of a list are ticked off and what the others still give. */
  import { onMount, type Snippet } from 'svelte';
  import { t, tf, type Locale } from '#lib/i18n';
  import { checklist } from '#lib/checklist.svelte';
  import RewardList from './RewardList.svelte';

  let {
    entries,
    hideDone = $bindable(false),
    hideable = true,
    note = '',
    locale,
    children
  }: {
    entries: { mark: string; rewards: any[] }[];
    hideDone?: boolean;
    /** Offers to hide what is ticked off; the page does it with `hideDone`. */
    hideable?: boolean;
    note?: string;
    locale: Locale;
    children?: Snippet;
  } = $props();

  onMount(() => checklist.load());

  let open = $derived(entries.filter((entry) => !checklist.done.has(entry.mark)));
  let done = $derived(entries.length - open.length);
  // The rarest rewards still to be had, added up.
  const SHOWN = 3;
  let left = $derived.by(() => {
    const sum = new Map<string, any>();
    for (const reward of open.flatMap((entry) => entry.rewards)) {
      const key = reward.path ?? String(reward.id);
      const known = sum.get(key);
      sum.set(key, { ...reward, num: (known?.num ?? 0) + (reward.num ?? 0) });
    }
    return [...sum.values()].sort((a, b) => (b.rareLevel ?? 0) - (a.rareLevel ?? 0)).slice(0, SHOWN);
  });
  let count = $derived(tf(locale, 'check.count', { n: done, total: entries.length }));
</script>

<div class="panel-flat mb-4 p-3 sm:px-4">
  <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
    <p class="digits text-sm font-medium text-foam-100">{count}</p>
    {#if hideable}
      <label class="-my-1.5 flex cursor-pointer items-center gap-2 py-1.5 text-xs text-foam-300">
        <input type="checkbox" class="check-box" bind:checked={hideDone} disabled={!checklist.ready} />{t(locale, 'check.hideDone')}
      </label>
    {/if}
    {@render children?.()}
    <button type="button" class="link-muted text-xs {done ? '' : 'max-sm:hidden sm:invisible'}" onclick={() => checklist.clear(entries.map((entry) => entry.mark))}>{t(locale, 'check.clear')}</button>
  </div>
  <progress class="progress-bar mt-2" max={entries.length} value={done} aria-label={count}></progress>
  {#if left.length}
    <div class="mt-3 flex flex-wrap items-center gap-2 text-xs text-foam-400"><RubyText text={t(locale, 'check.left')} /> <RewardList rewards={left} {locale} /></div>
  {/if}
  <p class="mt-2 text-2xs leading-4 text-foam-500"><RubyText text={note} /> {t(locale, 'check.storage')}</p>
</div>
