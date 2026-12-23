<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  /** What a mini-game hands out in the main game: one line per goal. */
  import { t, tf, type Locale } from '#lib/i18n';
  import RewardList from './RewardList.svelte';

  type Milestone = { kind: 'wave' | 'daily' | 'challenge' | 'clear'; need: number | null; rewards: unknown[] };
  let { items, locale }: { items: Milestone[]; locale: Locale } = $props();
</script>

<h2 class="section-title mb-3"><RubyText text={t(locale, 'mini.title')} /></h2>
<ul class="panel divide-y divide-hull-700/40 p-0">
  {#each items as item, index (index)}
    <li class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 px-4 py-2.5 text-sm sm:grid-cols-[minmax(0,18rem)_auto_minmax(0,1fr)] sm:gap-4">
      <span class="col-span-2 flex items-center gap-3 text-foam-200 sm:col-span-1">
        <span class="goal-stub ticket-red" aria-hidden="true">{item.need ?? ''}</span>
        <RubyText text={tf(locale, `mini.${item.kind}`, { n: item.need ?? '' })} />
      </span>
      <span class="chevrons" aria-hidden="true"></span>
      <RewardList rewards={item.rewards} {locale} />
    </li>
  {/each}
</ul>
