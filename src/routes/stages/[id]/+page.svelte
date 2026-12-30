<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { onMount } from 'svelte';
  import { display, formatNumber, rarityLabel } from '#lib/format';
  import { checklist } from '#lib/checklist.svelte';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import ItemTiles from '#lib/components/ItemTiles.svelte';
  import LinkTile from '#lib/components/LinkTile.svelte';
  import ScriptLinks from '#lib/components/ScriptLinks.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let stage = $derived(data.stage);
  const text = (value: any) => display(value, locale).text;
  let mark = $derived(`stage:${stage.id}`);
  onMount(() => checklist.load());
  let title = $derived(text(stage.name) ?? t(locale, 'stage.title'));
  // A dungeon floor has the name of its dungeon as title.
  let chapterLabel = $derived(
    text(stage.chapter.name) === title ? t(locale, 'nav.resDungeons') : [text(stage.chapter.number), text(stage.chapter.name)].filter(Boolean).join(' · ')
  );
  let facts = $derived(
    [
      { label: t(locale, 'stage.level'), value: stage.commentLevel },
      { label: t(locale, 'res.timeLimit'), value: stage.limitTime && tf(locale, 'res.seconds', { 0: stage.limitTime }) },
      { label: t(locale, 'stage.consume'), value: stage.cost && `${formatNumber(stage.cost.num, locale)} ${text(stage.cost.name)}` },
      { label: text(stage.cree?.name), value: stage.cree && formatNumber(stage.cree.num, locale) },
      { label: t(locale, 'stage.playerExp'), value: stage.playerExp && formatNumber(stage.playerExp, locale) }
    ].filter((fact) => fact.value)
  );

  // Entries the data could not link to a game record are left out rather than shown as "unresolved".
  let monsters = $derived(stage.monsters.filter((preview: any) => preview.resolved));
  let rewards = $derived(
    [
      { label: t(locale, 'drops.first'), items: stage.rewards.first, characters: stage.rewards.characters },
      { label: t(locale, 'drops.run'), items: stage.rewards.repeat, characters: [] }
    ].filter((group) => group.items.length || group.characters.length)
  );
  let tabs = $derived([
    { id: 'overview', label: t(locale, 'detail.tab.overview') },
    ...(data.scripts.length ? [{ id: 'story', label: t(locale, 'detail.tab.story'), count: data.scripts.length }] : []),
    ...(rewards.length ? [{ id: 'rewards', label: t(locale, 'drops.rewards') }] : []),
    ...(monsters.length ? [{ id: 'monsters', label: t(locale, 'stage.monsters'), count: monsters.length }] : [])
  ]);
</script>

<svelte:head><title>{title} · {t(locale, 'stage.title')}</title></svelte:head>

{#snippet enemyTiles(enemies: any[])}
  <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
    {#each enemies as enemy (enemy.id)}
      <LinkTile href={enemy.path} title={text(enemy.name) ?? t(locale, 'enemies.title')} src={enemy.iconSrc} icon="monster" amount={enemy.count && `×${enemy.count}`} />
    {/each}
  </div>
{/snippet}

<EntityDetailLayout
  archetype="ledger"
  domain="voyage"
  eyebrow={t(locale, 'stage.title')}
  art={stage.chapter.artSrc}
  {title}
  {locale}
  {tabs}
  near={data.near}
  place={data.place}
>
  {#snippet chips()}
    {#if stage.stageIndex}<span class="chip stage-stub">{stage.stageIndex}</span>{/if}
    {#if chapterLabel}<a href={data.parentPath} class="chip hover:border-crimson-500/60"><RubyText text={chapterLabel} /></a>{/if}
    <label class="-my-2 flex cursor-pointer items-center gap-2 p-2 text-sm text-foam-200" title={t(locale, 'check.storage')}>
      <input type="checkbox" class="check-box check-done" checked={checklist.done.has(mark)} disabled={!checklist.ready} onchange={(event) => checklist.mark(mark, event.currentTarget.checked)} />{t(locale, 'stage.cleared')}
    </label>
  {/snippet}

  <section id="overview" class="detail-section panel p-4 sm:p-5">
    <h2 class="section-title mb-2">{t(locale, 'detail.tab.overview')}</h2>
    {#if text(stage.description)}<p class="mb-4 max-w-3xl text-sm leading-5 text-foam-300"><RubyText text={text(stage.description)} /></p>{/if}
    <dl class="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {#each facts as fact (fact.label)}
        <div class="readout"><dt class="readout-label">{fact.label}</dt><dd class="readout-value text-base"><RubyText text={fact.value} /></dd></div>
      {/each}
    </dl>
  </section>

  {#if data.scripts.length}
  <section id="story" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'detail.tab.story')}</h2>
    <ScriptLinks scripts={data.scripts} {locale} columns />
  </section>
  {/if}

  {#if rewards.length}
  <section id="rewards" class="detail-section space-y-3">
    <h2 class="section-title mb-2"><RubyText text={t(locale, 'drops.rewards')} /></h2>
    {#each rewards as group (group.label)}
      <div>
        <h3 class="mb-1.5 text-sm font-medium text-foam-200"><RubyText text={group.label} /></h3>
        {#if group.characters.length}
          <div class="fit-columns mb-2 [--col:15rem]">
            {#each group.characters as hero (hero.id)}
              <LinkTile href={hero.path} title={text(hero.name) ?? t(locale, 'characters.title')} subtitle={rarityLabel(hero.rareLevel, locale)} src={hero.iconSrc} rarity={hero.rareLevel} icon="users" />
            {/each}
          </div>
        {/if}
        <ItemTiles items={group.items} {locale} />
      </div>
    {/each}
  </section>
  {/if}

  {#if monsters.length}
  <section id="monsters" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'stage.monsters')}</h2>
    {#if stage.waves.length > 1}
      <ol class="space-y-3">
        {#each stage.waves as wave, index (index)}
          <li>
            <h3 class="mb-1.5 text-sm font-medium text-foam-200">
              <RubyText text={tf(locale, 'stage.wave', { n: index + 1 })} />
              <span class="ml-2 text-xs font-normal tabular-nums text-foam-400">{tf(locale, 'stage.enemyCount', { n: wave.reduce((sum: number, enemy: any) => sum + enemy.count, 0) })}</span>
            </h3>
            {@render enemyTiles(wave)}
          </li>
        {/each}
      </ol>
    {:else}
      {@render enemyTiles(monsters)}
    {/if}
  </section>
  {/if}

</EntityDetailLayout>
