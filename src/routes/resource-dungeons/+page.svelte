<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import RewardList from '#lib/components/RewardList.svelte';
  import RewardRows from '#lib/components/RewardRows.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import Portrait from '#lib/components/Portrait.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let dungeons: any[] = $derived(data.dungeons ?? []);
  const text = (value: any) => display(value, locale).text;
  const nameOf = (dungeon: any) => text(dungeon.name) ?? text(dungeon.workingName) ?? `#${dungeon.id}`;
</script>

<svelte:head><title>{t(locale, 'nav.resDungeons')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="voyage" microLabel={t(locale, 'domain.voyage.micro')} title={t(locale, 'nav.resDungeons')} description={t(locale, 'res.subtitle')} />

<p class="panel mb-4 flex items-start gap-2 border-brass-500/40 p-3 text-xs leading-5 text-foam-300">
  <Icon name="alert" size={14} className="mt-0.5 shrink-0 text-brass-300" />{t(locale, 'res.placeholderNote')}
</p>

<SectionNav
  label={t(locale, 'common.onThisPage')}
  items={dungeons.map((dungeon) => ({ id: `res-${dungeon.id}`, label: nameOf(dungeon), count: dungeon.stages.length }))}
/>

<div class="space-y-5">
  {#each dungeons as dungeon (dungeon.id)}
    <!-- Every floor of a dungeon costs the same and has the same time limit (tests/drops.test.mjs). -->
    {@const first = dungeon.stages[0]}
    <section id={`res-${dungeon.id}`} class="panel anchor-target p-4 sm:p-5" aria-labelledby={`res-${dungeon.id}-title`}>
      <div class="flex flex-wrap items-center gap-2.5">
        <Portrait src={dungeon.bossSrc} size={56} icon="skull" />
        <h2 id={`res-${dungeon.id}-title`} class="font-display text-lg text-foam-100">{nameOf(dungeon)}</h2>
        {#if !text(dungeon.name)}<span class="chip chip-missing text-2xs">{t(locale, 'res.workingName')}</span>{/if}
        <span class="chip ml-auto text-2xs {dungeon.locked ? '' : 'chip-jade'}">
          <Icon name={dungeon.locked ? 'lock' : 'check'} size={11} />{dungeon.locked ? t(locale, 'res.locked') : t(locale, 'res.open')}
        </span>
      </div>
      {#if text(dungeon.description)}<p class="mt-1 text-sm text-foam-300">{text(dungeon.description)}</p>{/if}
      <dl class="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-foam-400">
        {#if first.cost}<div class="flex items-center gap-1.5"><dt>{t(locale, 'stage.consume')}</dt><dd><RewardList rewards={[first.cost]} {locale} /></dd></div>{/if}
        {#if first.timeLimit}<div class="flex items-center gap-1.5"><dt>{t(locale, 'res.timeLimit')}</dt><dd class="tabular-nums text-foam-200">{tf(locale, 'res.seconds', { 0: first.timeLimit })}</dd></div>{/if}
        <div class="flex flex-wrap items-center gap-1.5"><dt>{t(locale, 'res.firstClear')}</dt><dd><RewardList rewards={dungeon.rewards.first} {locale} /></dd></div>
      </dl>

      <div class="mt-3">
        <RewardRows
          {locale}
          rows={dungeon.stages.map((stage: any) => ({
            from: [{ path: stage.path, label: tf(locale, 'res.floor', { n: stage.index }) }],
            note: stage.recommendedLevel ? `${t(locale, 'stage.level')} ${stage.recommendedLevel}` : '',
            rewards: stage.rewards
          }))}
        />
      </div>
    </section>
  {/each}
</div>
