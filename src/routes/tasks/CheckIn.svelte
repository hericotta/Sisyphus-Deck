<script lang="ts">
  /** The two sign-in calendars: what each day gives. */
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatAmount, formatNumber } from '#lib/format';
  import Portrait from '#lib/components/Portrait.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { calendars, locale }: { calendars: { novice: any[]; monthly: any[] }; locale: Locale } = $props();
  const text = (value: any) => display(value, locale).text ?? '';
  // Making up a missed day costs more the later the day is, by the same step every time.
  let prices = $derived(calendars.monthly.map((entry) => entry.makeUp?.num ?? 0));
</script>

{#snippet days(list: any[])}
  <ol class="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
    {#each list as entry (entry.day)}
      <li class="panel-flat flex flex-col items-center gap-1.5 p-2 text-center" class:border-brass-500={entry.extra.length}>
        <span class="text-2xs text-foam-400">{tf(locale, 'tasks.day', { day: entry.day })}</span>
        {#each [...entry.rewards, ...entry.extra] as reward (reward.id)}
          <a href={reward.path} class="flex w-full flex-col items-center gap-1 hover:text-crimson-300">
            <Portrait src={reward.iconSrc} size={40} rarity={reward.rareLevel} icon="package" />
            <span class="line-clamp-2 text-2xs leading-4"><RubyText text={text(reward.name)} /></span>
            <span class="text-xs font-semibold tabular-nums text-brass-300">{formatAmount(reward, locale)}</span>
          </a>
        {/each}
      </li>
    {/each}
  </ol>
{/snippet}

<h3 class="mb-2 text-sm font-medium text-foam-200">{t(locale, 'rt.cat.noviceLogin')}</h3>
{@render days(calendars.novice)}
<h3 class="mt-5 mb-1 text-sm font-medium text-foam-200">{t(locale, 'tasks.checkIn.month')}</h3>
<p class="mb-2 max-w-3xl text-xs leading-5 text-foam-400">
  <RubyText text={tf(locale, 'tasks.checkIn.makeUp', { item: text(calendars.monthly[0]?.makeUp?.name), first: prices[0], step: prices[1] - prices[0], days: prices.length, last: formatNumber(prices.at(-1) ?? 0, locale) })} />
</p>
{@render days(calendars.monthly)}
