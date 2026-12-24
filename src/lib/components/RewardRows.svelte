<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  /** Who gives what: stages, dungeons or enemies on the left, their rewards on the right. `first` is what only the first clear gives. */
  import { t, type Locale } from '#lib/i18n';
  import { r2Src } from '#lib/assets';
  import RewardList from './RewardList.svelte';

  type Giver = { path: string; label: string; title?: string; iconSrc?: string | null };
  let { rows, locale, inset = false }: { rows: { from: Giver[]; note?: string; first?: any[]; rewards: any[] }[]; locale: Locale; /** Inside a box of its own. */ inset?: boolean } = $props();
</script>

<ul class="{inset ? 'border-t border-hull-600/60' : 'panel-flat'} divide-y divide-hull-600/60">
  {#each rows as row, index (index)}
    <li class="grid gap-x-5 gap-y-2 p-3 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] md:items-center">
      <div class="flex min-w-0 flex-wrap items-center gap-1.5">
        {#each row.from as giver (giver.path)}
          {@const icon = r2Src(giver.iconSrc)}
          <a href={giver.path} title={giver.title} class="chip min-w-0 hover:border-crimson-400">
            {#if icon}<img src={icon} alt="" width="20" height="20" loading="lazy" decoding="async" class="-ml-1 h-5 w-5 flex-none rounded-sm object-cover" />{/if}
            <span class="truncate tabular-nums"><RubyText text={giver.label} /></span>
          </a>
        {/each}
        {#if row.note}<span class="text-2xs text-foam-500"><RubyText text={row.note} /></span>{/if}
      </div>
      {#if row.first}
        <dl class="grid gap-x-3 gap-y-2 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-baseline">
          {#each [[t(locale, 'drops.first'), row.first], [t(locale, 'drops.run'), row.rewards]] as const as [label, rewards] (label)}
            <dt class="text-2xs text-foam-500">{label}</dt>
            <dd><RewardList {rewards} {locale} /></dd>
          {/each}
        </dl>
      {:else}
        <RewardList rewards={row.rewards} {locale} />
      {/if}
    </li>
  {/each}
</ul>
