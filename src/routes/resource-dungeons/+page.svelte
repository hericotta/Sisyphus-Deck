<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import RewardList from '#lib/components/RewardList.svelte';
  import RewardRows from '#lib/components/RewardRows.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { r2Src } from '#lib/assets';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let dungeons: any[] = $derived(data.dungeons ?? []);
  /** The floor shown of each dungeon: its first until another is picked. */
  let picked = $state<Record<string, string>>({});
  const text = (value: any) => display(value, locale).text;
</script>

<svelte:head><title>{t(locale, 'nav.resDungeons')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="voyage" microLabel={t(locale, 'domain.voyage.micro')} title={t(locale, 'nav.resDungeons')} description={t(locale, 'res.subtitle')} />

<SectionNav
  label={t(locale, 'common.onThisPage')}
  items={dungeons.map((dungeon) => ({ id: `res-${dungeon.id}`, label: text(dungeon.name) ?? '', count: dungeon.stages.length }))}
  paged
/>

<div class="parts space-y-5">
  {#each dungeons as dungeon (dungeon.id)}
    <!-- Every floor of a dungeon costs the same and has the same time limit (tests/drops.test.mjs). -->
    {@const first = dungeon.stages[0]}
    {@const stage = dungeon.stages.find((entry: any) => entry.path === picked[dungeon.id]) ?? first}
    <section id={`res-${dungeon.id}`} class="panel anchor-target map-card p-4 sm:p-5" aria-labelledby={`res-${dungeon.id}-title`}>
      <ContourLines />
      {#if r2Src(dungeon.artSrc)}<img class="card-scene card-scene-side" src={r2Src(dungeon.artSrc)} alt="" width="512" height="250" loading="lazy" decoding="async" />{/if}
      <div class="flex flex-wrap items-center gap-2.5">
        <div>
          <h2 id={`res-${dungeon.id}-title`} class="font-display text-lg text-foam-100"><RubyText text={text(dungeon.name)} /></h2>
          <p class="text-xs text-foam-400"><RubyText text={text(dungeon.subtitle)} /></p>
        </div>
        <span class="chip ml-auto text-2xs {dungeon.locked ? '' : 'chip-jade'}">
          <Icon name={dungeon.locked ? 'lock' : 'check'} size={11} />{dungeon.locked ? t(locale, 'res.locked') : tf(locale, 'res.unlockLevel', { n: dungeon.unlockLevel })}
        </span>
      </div>
      {#if text(dungeon.description)}<p class="mt-2 text-sm text-foam-300"><RubyText text={text(dungeon.description)} /></p>{/if}
      <dl class="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-foam-400">
        {#if first.cost}<div class="flex items-center gap-1.5"><dt>{t(locale, 'stage.consume')}</dt><dd><RewardList rewards={[first.cost]} {locale} /></dd></div>{/if}
        {#if first.timeLimit}<div class="flex items-center gap-1.5"><dt>{t(locale, 'res.timeLimit')}</dt><dd class="tabular-nums text-foam-200">{tf(locale, 'res.seconds', { 0: first.timeLimit })}</dd></div>{/if}
        {#if dungeon.enemies.length}
          <div class="flex flex-wrap items-center gap-1.5">
            <dt>{t(locale, 'stage.monsters')}</dt>
            {#each dungeon.enemies as enemy (enemy.id)}
              <dd><a href={enemy.path} class="portrait-chip"><Portrait src={enemy.iconSrc} size={28} icon="monster" /><RubyText text={text(enemy.name)} /></a></dd>
            {/each}
          </div>
        {/if}
      </dl>

      <div class="floor-picker clear-both mt-3" role="group" aria-label={tf(locale, 'res.floors', { n: `${first.index}–${dungeon.stages.at(-1).index}` })}>
        {#each dungeon.stages as entry (entry.path)}
          <button type="button" aria-pressed={entry === stage} aria-label={tf(locale, 'res.floor', { n: entry.index })} onclick={() => (picked[dungeon.id] = entry.path)}>{entry.index}</button>
        {/each}
      </div>
      <div class="stage-stubs floor-stubs">
        <RewardRows
          {locale}
          rows={[
            {
              from: [{ path: stage.path, label: tf(locale, 'res.floor', { n: stage.index }) }],
              note: stage.recommendedLevel ? `${t(locale, 'stage.level')} ${stage.recommendedLevel}` : '',
              first: stage.rewards.first,
              rewards: stage.rewards.repeat
            }
          ]}
        />
      </div>
    </section>
  {/each}
</div>
