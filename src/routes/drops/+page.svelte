<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import RewardList from '#lib/components/RewardList.svelte';
  import RewardRows from '#lib/components/RewardRows.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  const text = (value: any) => display(value, locale).text ?? '';

  // The first clear of a floor pays the same in every dungeon.
  let floorBonus: any[] = $derived(data.dungeons[0]?.rewards.first ?? []);
  let dungeonRows = $derived(
    data.dungeons.map((dungeon: any) => ({
      from: [{ path: `/resource-dungeons#res-${dungeon.id}`, label: text(dungeon.name), iconSrc: dungeon.bossSrc }],
      note: tf(locale, 'res.floors', { n: dungeon.floors.join('–') }),
      rewards: dungeon.rewards.repeat
    }))
  );
  let enemyRows = $derived(
    data.enemies.map((row: any) => ({
      from: row.from.map((enemy: any) => ({ path: enemy.path, label: text(enemy.name), iconSrc: enemy.iconSrc })),
      rewards: row.rewards
    }))
  );
  let sections = $derived([
    { id: 'drops-story', label: t(locale, 'drops.story') },
    { id: 'drops-dungeons', label: t(locale, 'nav.resDungeons') },
    { id: 'drops-field', label: t(locale, 'items.from.enemy') }
  ]);
</script>

<svelte:head><title>{t(locale, 'drops.title')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="cargo" microLabel={t(locale, 'domain.cargo.micro')} title={t(locale, 'drops.title')} description={t(locale, 'drops.desc')} />

<SectionNav label={t(locale, 'common.onThisPage')} items={sections} />

<div class="space-y-8">
  <section id="drops-story" class="anchor-target">
    <h2 class="section-title">{t(locale, 'drops.story')}</h2>
    <p class="mb-3 mt-1 text-xs leading-5 text-foam-400">{t(locale, 'drops.storyNote')}</p>
    <div class="space-y-4">
      {#each data.chapters as chapter (chapter.id)}
        <div>
          <h3 class="mb-1.5 text-sm font-medium"><a href={`/stages?chapter=${chapter.id}`} class="link">{text(chapter.number)} · {text(chapter.name)}</a></h3>
          <RewardRows
            {locale}
            rows={chapter.rows.map((row: any) => ({ from: row.from.map((stage: any) => ({ path: stage.path, label: stage.index, title: text(stage.name) })), rewards: row.rewards }))}
          />
        </div>
      {/each}
    </div>
  </section>

  <section id="drops-dungeons" class="anchor-target">
    <h2 class="section-title">{t(locale, 'nav.resDungeons')}</h2>
    <div class="mb-3 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs leading-5 text-foam-400">
      <p>{t(locale, 'drops.dungeonNote')}</p>
      <RewardList rewards={floorBonus} {locale} />
    </div>
    <RewardRows rows={dungeonRows} {locale} />
  </section>

  <section id="drops-field" class="anchor-target">
    <h2 class="section-title">{t(locale, 'items.from.enemy')}</h2>
    <p class="mb-3 mt-1 text-xs leading-5 text-foam-400">{t(locale, 'drops.fieldNote')}</p>
    <RewardRows rows={enemyRows} {locale} />
  </section>
</div>
