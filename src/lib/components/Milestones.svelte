<script lang="ts">
  /** What a mini-game hands out in the main game: one line per goal. */
  import { t, tf, type Locale } from '#lib/i18n';
  import RewardList from './RewardList.svelte';

  type Milestone = { kind: 'wave' | 'daily' | 'challenge' | 'clear'; need: number | null; rewards: unknown[] };
  let { items, locale }: { items: Milestone[]; locale: Locale } = $props();
</script>

<h2 class="section-title mb-3">{t(locale, 'mini.title')}</h2>
<ul class="panel divide-y divide-hull-700/40 p-0">
  {#each items as item, index (index)}
    <li class="grid items-center gap-2 px-4 py-2.5 text-sm sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
      <span class="text-foam-200">{tf(locale, `mini.${item.kind}`, { n: item.need ?? '' })}</span>
      <RewardList rewards={item.rewards} {locale} />
    </li>
  {/each}
</ul>
