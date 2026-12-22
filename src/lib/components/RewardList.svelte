<script lang="ts">
  import { display, formatNumber } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import type { Locale } from '#lib/i18n';

  let { rewards = [], locale }: { rewards?: any[]; locale: Locale } = $props();
</script>

{#if rewards.length}
  <ul class="flex flex-wrap gap-1.5">
    {#each rewards as reward, index (index)}
      {@const label = display(reward.name, locale).text ?? `#${reward.id ?? '?'}`}
      {@const icon = r2Src(reward.iconSrc)}
      <li>
        {#if reward.path}
          <a href={reward.path} class="reward-chip hover:border-brass-500/50 hover:text-brass-300">
            {#if icon}<img src={icon} alt="" width="24" height="24" loading="lazy" decoding="async" class="reward-icon" />{/if}
            <span class="truncate">{label}</span>{#if reward.num}<span class="reward-num">×{formatNumber(reward.num, locale)}</span>{/if}
          </a>
        {:else}
          <span class="reward-chip">{#if icon}<img src={icon} alt="" width="24" height="24" loading="lazy" decoding="async" class="reward-icon" />{/if}<span class="truncate">{label}</span>{#if reward.num}<span class="reward-num">×{formatNumber(reward.num, locale)}</span>{/if}</span>
        {/if}
      </li>
    {/each}
  </ul>
{/if}
