<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import RewardList from '#lib/components/RewardList.svelte';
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
      {#if dungeon.preview?.length}
        <p class="mt-3 text-2xs font-semibold uppercase tracking-wide text-foam-500">{t(locale, 'res.preview')}</p>
        <div class="mt-1"><RewardList rewards={dungeon.preview} {locale} /></div>
      {/if}

      <h3 class="mt-4 text-sm font-semibold text-brass-300">{t(locale, 'res.stages')}</h3>
      <div class="mt-2 overflow-x-auto rounded-lg border border-hull-600/70">
        <table class="data-table min-w-[22rem]">
          <thead>
            <tr>
              <th>#</th>
              <th>{t(locale, 'res.level')}</th>
              <th>{t(locale, 'res.stamina')}</th>
              <th>{t(locale, 'res.timeLimit')}</th>
            </tr>
          </thead>
          <tbody>
            {#each dungeon.stages as stage (stage.id)}
              <tr>
                <td><a href={stage.path} class="link tabular-nums">{stage.index ?? stage.id}</a></td>
                <td class="tabular-nums">{stage.recommendedLevel ?? '—'}</td>
                <td class="tabular-nums">{stage.staminaCost !== null ? formatNumber(stage.staminaCost, locale) : '—'}</td>
                <td class="tabular-nums">{stage.timeLimit ? tf(locale, 'res.seconds', { 0: stage.timeLimit }) : '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>
  {/each}
</div>
