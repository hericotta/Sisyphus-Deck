<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  /** One Abyss tower (a permanent route or one Rift season): stages, supports and star rewards as tabs. */
  import { t, tf, type Locale } from '#lib/i18n';
  import { r2Src } from '#lib/assets';
  import { display, formatNumber } from '#lib/format';
  import { openNamedEntry } from '#lib/named-entry';
  import Icon from './Icon.svelte';
  import Portrait from './Portrait.svelte';

  let { tower, locale }: { tower: any; locale: Locale } = $props();

  let tab = $state('stages');
  let tabs = $derived([
    { id: 'stages', label: t(locale, 'abyss.stages'), count: tower.stages.length },
    ...(tower.buffs.length ? [{ id: 'supports', label: t(locale, 'abyss.supports'), count: tower.buffs.length }] : []),
    ...(tower.progress.length ? [{ id: 'progress', label: t(locale, 'abyss.progress'), count: tower.progress.length }] : [])
  ]);
  openNamedEntry((id) => {
    if (!tower.buffs.some((buff: any) => id === `support-${buff.id}`)) return false;
    tab = 'supports';
    return true;
  });
  // "Ải 01": the number stands on the stub of a ticket, the word before it stays plain text.
  const splitNumber = (label: string) => label.match(/^(.*?)\s*(\d{1,3})$/);
  const EFFECT_TONE: Record<string, string> = { Output: 'chip-ember', Survive: 'chip-gold', Control: '' };
</script>

{#snippet stageName(stage: any)}
  {@const label = display(stage.name, locale).text ?? `#${stage.index}`}
  {@const parts = splitNumber(label)}
  {#if parts}<RubyText text={parts[1]} />{' '}<span class="goal-stub ticket-red"><RubyText text={parts[2]} /></span>{:else}<RubyText text={label} />{/if}
{/snippet}

<div class="flex gap-1.5 sm:flex-wrap" role="tablist" aria-label={display(tower.name, locale).text}>
  {#each tabs as item (item.id)}
    <button type="button" role="tab" aria-selected={tab === item.id} class="plate text-xs font-medium max-sm:px-2 max-sm:leading-4 max-sm:first:shrink-0" onclick={() => (tab = item.id)}>
      {item.label}<span class="ml-1 font-normal tabular-nums">{item.count}</span>
    </button>
  {/each}
</div>
{#if tab === 'stages'}
<ol class="mt-3 grid gap-3 lg:grid-cols-2">
  {#each tower.stages as stage (stage.id)}
    <li class="tile">
      <div class="flex flex-wrap items-center justify-between gap-2">
        {#if stage.path}
          <a href={stage.path} class="inline-flex items-center gap-2 font-medium text-foam-100 hover:text-crimson-300">{@render stageName(stage)}</a>
        {:else}
          <span class="inline-flex items-center gap-2 font-medium text-foam-100">{@render stageName(stage)}</span>
        {/if}
        <div class="flex flex-wrap gap-1.5 text-2xs">
          {#if stage.recommendedLevel}<span class="chip">{t(locale, 'abyss.recommended')}: {stage.recommendedLevel}</span>{/if}
          {#if stage.buffSlots}<span class="chip chip-gold">{t(locale, 'abyss.buffSlots')}: {stage.buffSlots}</span>{/if}
        </div>
      </div>
      {#if stage.goals.length}
        <p class="mt-2 text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'abyss.goals')}</p>
        <ul class="mt-1 space-y-0.5 text-xs text-foam-300">
          {#each stage.goals as goal, index (index)}
            <li class="flex items-start gap-1.5"><Icon name="star" size={12} className="mt-0.5 shrink-0 text-brass-300" /><RubyText text={display(goal.text, locale).text} /></li>
          {/each}
        </ul>
      {/if}
      {#if stage.enemies.length}
        <p class="mt-2 text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'abyss.enemies')}</p>
        <ul class="mt-1 flex flex-wrap gap-1.5">
          {#each stage.enemies as enemy (enemy.id)}
            <li><a href={enemy.path} class="portrait-chip"><Portrait src={enemy.iconSrc} size={28} icon="monster" /><RubyText text={display(enemy.name, locale).text ?? `#${enemy.id}`} />{#if enemy.count}<span class="font-semibold tabular-nums text-brass-300">×{enemy.count}</span>{/if}</a></li>
          {/each}
        </ul>
      {/if}
    </li>
  {/each}
</ol>
{:else if tab === 'supports'}
  <p class="mt-3 text-xs text-foam-500"><RubyText text={t(locale, 'abyss.supportsNote')} /></p>
  <ul class="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4">
    {#each tower.buffs as buff (buff.id)}
      <li id="support-{buff.id}" class="tile flex items-start gap-3">
        {#if r2Src(buff.iconSrc)}<img src={r2Src(buff.iconSrc)} alt="" width="48" height="48" loading="lazy" decoding="async" class="size-12 shrink-0" />{/if}
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="font-medium text-foam-100"><RubyText text={display(buff.name, locale).text} /></span>
            {#if buff.effect}<span class={`chip text-2xs ${EFFECT_TONE[buff.effectKey] ?? ''}`}><RubyText text={display(buff.effect, locale).text} /></span>{/if}
            {#if buff.condition}<span class="chip text-2xs"><RubyText text={display(buff.condition, locale).text} /></span>{/if}
          </div>
          <p class="mt-1 text-xs leading-5 text-foam-300"><RubyText text={display(buff.description, locale).text} /></p>
        </div>
      </li>
    {/each}
  </ul>
{:else}
  <ol class="ticket-track mt-3" aria-label={t(locale, 'abyss.progress')}>
    {#each tower.progress as step (step.stars)}
      {@const starsLabel = tf(locale, 'abyss.stars', { n: formatNumber(step.stars, locale) })}
      <li class="ticket-stop">
        <div class="ticket-stop-card">
          <article class="ticket ticket-red reward-ticket" aria-label={starsLabel}>
            <span class="ticket-watermark" aria-hidden="true">ZEROERA</span>
            <p class="reward-ticket-value font-num" aria-hidden="true">{formatNumber(step.stars, locale)}<Icon name="star" size={22} /></p>
            <span class="ticket-perf" aria-hidden="true"></span>
            <span class="reward-pill mx-auto"><RubyText text={t(locale, 'common.rewards')} /></span>
            <ul class="reward-ticket-lines">
              {#each step.rewards as reward, index (index)}
                {@const label = display(reward.name, locale).text ?? `#${reward.id ?? '?'}`}
                <li>
                  {#if reward.path}<a href={reward.path}><RubyText text={label} /></a>{:else}<RubyText text={label} />{/if}
                  {#if reward.num}<span class="tabular-nums"> ×{formatNumber(reward.num, locale)}</span>{/if}
                </li>
              {/each}
            </ul>
          </article>
        </div>
        <span class="ticket-node-row" aria-hidden="true"><span class="ticket-node"></span></span>
        <span class="ticket-stop-label" aria-hidden="true">{starsLabel}</span>
      </li>
    {/each}
  </ol>
{/if}
