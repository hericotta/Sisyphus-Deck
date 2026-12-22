<script lang="ts">
  /** Rewards as a line of chips. `max` and `chance` are set where the amount or the drop itself varies. */
  import { t, type Locale } from '#lib/i18n';
  import { display, formatAmount, formatChance, rarityStyle } from '#lib/format';
  import { r2Src } from '#lib/assets';

  let { rewards = [], locale }: { rewards?: any[]; locale: Locale } = $props();
</script>

{#if rewards.length}
  <ul class="flex flex-wrap gap-1.5">
    {#each rewards as reward, index (index)}
      {@const icon = r2Src(reward.iconSrc)}
      <li class="min-w-0 max-w-full">
        <svelte:element
          this={reward.path ? 'a' : 'span'}
          href={reward.path ?? undefined}
          class="reward-chip {reward.rareLevel ? 'reward-chip-rarity' : ''} {reward.path ? 'hover:border-brass-500/50 hover:text-brass-300' : ''}"
          style={rarityStyle(reward.rareLevel)}
        >
          {#if icon}<img src={icon} alt="" width="24" height="24" loading="lazy" decoding="async" class="reward-icon" />{/if}
          <span class="truncate">{display(reward.name, locale).text ?? `#${reward.id ?? '?'}`}</span>
          {#if reward.num}<span class="reward-num">{formatAmount(reward, locale)}</span>{/if}
          {#if reward.chance}<span class="reward-chance" title={t(locale, 'drops.chance')}>{formatChance(reward.chance, locale)}</span>{/if}
        </svelte:element>
      </li>
    {/each}
  </ul>
{/if}
