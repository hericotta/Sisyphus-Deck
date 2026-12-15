<script lang="ts">
  /** One Abyss tower (a permanent route or one Rift season): stages, supports and star rewards as tabs. */
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber } from '#lib/format';
  import RewardList from './RewardList.svelte';
  import Icon from './Icon.svelte';

  let { tower, locale }: { tower: any; locale: Locale } = $props();

  let tab = $state('stages');
  let tabs = $derived([
    { id: 'stages', label: t(locale, 'abyss.stages'), count: tower.stages.length },
    ...(tower.buffs.length ? [{ id: 'supports', label: t(locale, 'abyss.supports'), count: tower.buffs.length }] : []),
    ...(tower.progress.length ? [{ id: 'progress', label: t(locale, 'abyss.progress'), count: tower.progress.length }] : [])
  ]);
  const EFFECT_TONE: Record<string, string> = { Output: 'chip-ember', Survive: 'chip-gold', Control: '' };
</script>

<div class="flex flex-wrap gap-1.5" role="tablist" aria-label={display(tower.name, locale).text}>
  {#each tabs as item (item.id)}
    <button type="button" role="tab" aria-selected={tab === item.id} class="chip {tab === item.id ? 'chip-ember' : ''}" onclick={() => (tab = item.id)}>
      {item.label}<span class="ml-1 tabular-nums opacity-70">{item.count}</span>
    </button>
  {/each}
</div>
{#if tab === 'stages'}
<ol class="mt-3 grid gap-3 lg:grid-cols-2">
  {#each tower.stages as stage (stage.id)}
    <li class="rounded-lg border border-hull-600/60 bg-hull-900/40 p-3">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        {#if stage.path}
          <a href={stage.path} class="font-medium text-foam-100 hover:text-brass-300">{display(stage.name, locale).text ?? `#${stage.index}`}</a>
        {:else}
          <span class="font-medium text-foam-100">{display(stage.name, locale).text ?? `#${stage.index}`}</span>
        {/if}
        <div class="flex flex-wrap gap-1.5 text-2xs">
          {#if stage.recommendedLevel}<span class="chip">{t(locale, 'abyss.recommended')}: {stage.recommendedLevel}</span>{/if}
          <span class="chip chip-gold">{t(locale, 'abyss.buffSlots')}: {stage.buffSlots}</span>
        </div>
      </div>
      <p class="mt-2 text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'abyss.goals')}</p>
      <ul class="mt-1 space-y-0.5 text-xs text-foam-300">
        {#each stage.goals as goal, index (index)}
          <li class="flex items-start gap-1.5"><Icon name="star" size={12} className="mt-0.5 shrink-0 text-brass-300" />{display(goal.text, locale).text}</li>
        {/each}
      </ul>
      {#if stage.enemies.length}
        <p class="mt-2 text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'abyss.enemies')}</p>
        <ul class="mt-1 flex flex-wrap gap-1.5">
          {#each stage.enemies as enemy (enemy.id)}
            <li><a href={enemy.path} class="reward-chip hover:border-brass-500/50 hover:text-brass-300">{display(enemy.name, locale).text ?? `#${enemy.id}`}</a></li>
          {/each}
        </ul>
      {/if}
    </li>
  {/each}
</ol>
{:else if tab === 'supports'}
  <p class="mt-3 text-xs text-foam-500">{t(locale, 'abyss.supportsNote')}</p>
  <ul class="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
    {#each tower.buffs as buff (buff.id)}
      <li class="rounded-lg border border-hull-600/60 bg-hull-900/40 p-3">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="font-medium text-foam-100">{display(buff.name, locale).text}</span>
          {#if buff.effect}<span class={`chip text-2xs ${EFFECT_TONE[buff.effectKey] ?? ''}`}>{display(buff.effect, locale).text}</span>{/if}
          {#if buff.condition}<span class="chip text-2xs">{display(buff.condition, locale).text}</span>{/if}
        </div>
        <p class="mt-1 text-xs leading-5 text-foam-300">{display(buff.description, locale).text}</p>
      </li>
    {/each}
  </ul>
{:else}
  <ul class="mt-3 divide-y divide-hull-600/50 rounded-lg border border-hull-600/70 bg-hull-900/40">
    {#each tower.progress as step (step.stars)}
      <li class="grid gap-2 p-3 sm:grid-cols-[7rem_minmax(0,1fr)] sm:items-center">
        <span class="flex items-center gap-1 text-sm font-semibold text-brass-300"><Icon name="star" size={14} />{tf(locale, 'abyss.stars', { n: formatNumber(step.stars, locale) })}</span>
        <RewardList rewards={step.rewards} {locale} />
      </li>
    {/each}
  </ul>
{/if}
