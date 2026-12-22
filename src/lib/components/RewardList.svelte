<script lang="ts">
  /**
   * Rewards as a line of chips. `max` and `chance` are set where the amount or the drop itself varies.
   * Many rewards that share one chance ("one of 18 pieces of equipment") fold into one chip.
   */
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatAmount, formatChance, rarityStyle } from '#lib/format';
  import { r2Src } from '#lib/assets';

  let { rewards = [], locale }: { rewards?: any[]; locale: Locale } = $props();

  const FOLD = 8;
  const alike = (reward: any) => (reward.chance ? `${reward.chance}|${reward.num}|${reward.max ?? ''}` : null);
  let groups = $derived.by(() => {
    const found = new Map<string | null, any[]>();
    for (const reward of rewards) found.set(alike(reward), [...(found.get(alike(reward)) ?? []), reward]);
    return found;
  });
  const folded = (reward: any) => alike(reward) !== null && groups.get(alike(reward))!.length >= FOLD;
  let single = $derived(rewards.filter((reward) => !folded(reward)));
  let pools = $derived([...groups.values()].filter((group) => folded(group[0])));
</script>

{#snippet chip(reward: any)}
  {@const icon = r2Src(reward.iconSrc)}
  <li class="min-w-0 max-w-full">
    <svelte:element
      this={reward.path ? 'a' : 'span'}
      href={reward.path ?? undefined}
      class="reward-chip {reward.rareLevel ? 'reward-chip-rarity' : ''} {reward.path ? 'hover:border-crimson-500/50 hover:text-crimson-300' : ''}"
      style={rarityStyle(reward.rareLevel)}
    >
      {#if icon}<img src={icon} alt="" width="24" height="24" loading="lazy" decoding="async" class="reward-icon" />{/if}
      <span class="truncate">{display(reward.name, locale).text ?? `#${reward.id ?? '?'}`}</span>
      {@render amounts(reward)}
    </svelte:element>
  </li>
{/snippet}

{#snippet amounts(reward: any)}
  {#if reward.num}<span class="reward-num">{formatAmount(reward, locale)}</span>{/if}
  {#if reward.chance}<span class="reward-chance" title={t(locale, 'drops.chance')}>{formatChance(reward.chance, locale)}</span>{/if}
{/snippet}

{#if rewards.length}
  <div class="min-w-0 space-y-1.5">
    {#if single.length}
      <ul class="flex flex-wrap gap-1.5">
        {#each single as reward, index (index)}{@render chip(reward)}{/each}
      </ul>
    {/if}
    {#each pools as pool (pool[0].id)}
      <details class="group">
        <summary class="reward-chip w-fit cursor-pointer list-none hover:border-crimson-500/50 hover:text-crimson-300 [&::-webkit-details-marker]:hidden">
          <span class="transition-transform group-open:rotate-90" aria-hidden="true">›</span>
          <span>{tf(locale, 'drops.anyOf', { n: pool.length })}</span>
          {@render amounts(pool[0])}
        </summary>
        <ul class="mt-1.5 flex flex-wrap gap-1.5">
          {#each pool as reward, index (index)}{@render chip({ ...reward, num: null, chance: null })}{/each}
        </ul>
      </details>
    {/each}
  </div>
{/if}
