<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import RewardRows from '#lib/components/RewardRows.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  const text = (value: any) => display(value, locale).text ?? '';

  let dungeonRows = $derived(
    data.dungeons.map((dungeon: any) => ({
      from: [{ path: `/resource-dungeons#res-${dungeon.id}`, label: text(dungeon.name), iconSrc: dungeon.bossSrc }],
      note: `${text(dungeon.subtitle)} · ${tf(locale, 'res.floors', { n: dungeon.floors.join('–') })}`,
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

<SectionNav label={t(locale, 'common.onThisPage')} items={sections} paged />

<div class="parts space-y-8">
  <section id="drops-story" class="anchor-target">
    <h2 class="section-title">{t(locale, 'drops.story')}</h2>
    <p class="mb-3 mt-1 text-xs leading-5 text-foam-400"><RubyText text={t(locale, 'drops.storyNote')} /></p>
    <div class="stage-stubs space-y-2">
      {#each data.chapters as chapter, index (chapter.id)}
        <details class="fold panel-flat" open={index === 0}>
          <summary class="cursor-pointer px-3 py-2">
            <span class="tape-label shrink-0"><RubyText text={text(chapter.number)} /></span>
            <h3 class="min-w-0 flex-1 text-sm font-semibold text-foam-100"><RubyText text={text(chapter.name)} /></h3>
          </summary>
          <RewardRows
            {locale}
            inset
            rows={chapter.rows.map((row: any) => ({ from: row.from.map((stage: any) => ({ path: stage.path, label: stage.index, title: text(stage.name) })), rewards: row.rewards }))}
          />
          <p class="border-t border-hull-600/60 px-3 py-2 text-xs"><a href={`/stages?chapter=${chapter.id}`} class="link">{t(locale, 'nav.stages')}</a></p>
        </details>
      {/each}
    </div>
  </section>

  <section id="drops-dungeons" class="anchor-target">
    <h2 class="section-title">{t(locale, 'nav.resDungeons')}</h2>
    <p class="mb-3 mt-1 text-xs leading-5 text-foam-400"><RubyText text={t(locale, 'drops.dungeonNote')} /></p>
    <RewardRows rows={dungeonRows} {locale} />
  </section>

  <section id="drops-field" class="anchor-target">
    <h2 class="section-title">{t(locale, 'items.from.enemy')}</h2>
    <p class="mb-3 mt-1 text-xs leading-5 text-foam-400">{t(locale, 'drops.fieldNote')}</p>
    <RewardRows rows={enemyRows} {locale} />
  </section>
</div>
