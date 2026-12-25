<script lang="ts">
  import { page } from '$app/state';
  import { isTranslationKey, t, tf, type Locale, type TranslationKey } from '#lib/i18n';
  import { display, displayName, formatNumber, levelText, rarityLabel, rarityStyle } from '#lib/format';
  import { breakBonusStats } from '#lib/ascension';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import LinkTile from '#lib/components/LinkTile.svelte';
  import ProfileList from '#lib/components/ProfileList.svelte';
  import PostCard from '#lib/components/PostCard.svelte';
  import ScriptLinks from '#lib/components/ScriptLinks.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import LevelStats from '#lib/components/LevelStats.svelte';
  import { attributeColumns, attributeStats } from '#lib/components/StatTables.svelte';
  import StatTable from '#lib/components/StatTable.svelte';
  import SplashArt from '#lib/components/SplashArt.svelte';
  import JsonLd from '#lib/components/JsonLd.svelte';
  import RangeControl from '#lib/components/RangeControl.svelte';
  import StatList from '#lib/components/StatList.svelte';
  import SkillPanel from '#lib/components/SkillPanel.svelte';
  import TalentPanel from '#lib/components/TalentPanel.svelte';
  import UpgradePlanner from '#lib/components/UpgradePlanner.svelte';
  import { attributeForType } from '#lib/attribute-registry';
  import { r2Src } from '#lib/assets';
  import RoleIcon from '#lib/components/RoleIcon.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { bgm } from '#lib/bgm.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let character = $derived(data.character);
  let name = $derived(displayName(character, locale));
  let description = $derived(display(character.description, locale));
  let story = $derived(display(character.story, locale));
  // Chapter 1 ships with the page; the rest are fetched when a chapter is first opened. They belong to
  // one character in one language, and this component stays when either changes.
  let storyOf = $derived(`${character.id}/story?locale=${locale}`);
  let fetched = $state.raw<{ of: string; bodies?: Record<number, any>; failed?: boolean }>({ of: '' });
  let current = $derived(fetched.of === storyOf ? fetched : null);
  let bodies = $derived(current?.bodies ?? null); // on its own: the chapters are drawn again only when it changes
  // Open state lives here so re-rendering after a fetch does not collapse chapters.
  let openChapters = $state<Record<number, boolean>>({});
  let chapters = $derived(
    (character.storyChapters ?? []).map((chapter: any) => {
      const text = chapter.text ?? bodies?.[chapter.level] ?? null;
      return { ...chapter, titleText: display(chapter.title, locale).text, body: text ? display(text, locale).text : null };
    })
  );
  async function loadChapters() {
    const of = storyOf;
    fetched = { of };
    let answer: typeof fetched;
    try {
      const response = await fetch(`/characters/${of}`);
      if (!response.ok) throw new Error(String(response.status));
      const rows: any[] = await response.json();
      answer = { of, bodies: Object.fromEntries(rows.map((row) => [row.level, row.text])) };
    } catch {
      answer = { of, failed: true };
    }
    if (fetched.of === of) fetched = answer;
  }
  $effect(() => {
    if (!current && chapters.some((chapter: any) => openChapters[chapter.level] && !chapter.body)) void loadChapters();
  });
  let scripts = $derived(data.scripts);
  // What each affinity level opens: messages and a story from level 1, an archive from level 2.
  let affinityLevels = $derived(
    [...new Set<number>([...scripts.own, ...chapters].map((entry: any) => entry.level))]
      .sort((a, b) => a - b)
      .map((level) => ({
        level,
        scripts: scripts.own.filter((script: any) => script.level === level),
        chapter: chapters.find((chapter: any) => chapter.level === level) ?? null
      }))
  );
  let hasStory = $derived(chapters.length > 0 || Boolean(story.text) || scripts.own.length > 0 || scripts.main.length > 0);
  // Voice IDs end in the VoiceRule type (e.g. 300121 -> 21, Ultimate); the
  // trigger text comes from VoiceRule, rewritten as voice.trigger.<type>. A second take is "300221-2".
  function voiceTrigger(id: number | string): string | null {
    const key = `voice.trigger.${Number.parseInt(String(id), 10) % 100}` as TranslationKey;
    return isTranslationKey(key) ? t(locale, key) : null;
  }
  // Phone reaction messages; {0} is the stage (event 1) or the level (event 2).
  let reactions = $derived(
    (character.reactions ?? [])
      .map((row: any, index: number) => ({ index, event: row.event, line: display(row.text, locale).text }))
      .filter((row: any) => row.line)
      .map((row: any) => ({ ...row, line: row.line.replaceAll('{0}', t(locale, row.event === 2 ? 'react.ph.level' : 'react.ph.stage')) }))
  );
  let voices = $derived(
    character.voices
      .map((voice: any) => ({ id: voice.ID, label: display(voice.name, locale).text, line: display(voice.description, locale).text, when: voiceTrigger(voice.ID), audio: r2Src(voice.audioSrc) }))
      // Some clips have no text in the game yet.
      .filter((voice: any) => voice.line || voice.audio)
  );
  let outfits = $derived(
    (character.outfits ?? []).map((outfit: any) => ({ id: outfit.id, name: display(outfit.name, locale).text, description: display(outfit.description, locale).text, image: r2Src(outfit.imageSrc) }))
  );
  // One clip at a time; the background music is lowered while a clip plays.
  let voiceAudio: HTMLAudioElement | null = null;
  let playingVoice = $state<number | string | null>(null);
  let hasVoiceAudio = $derived(voices.some((voice: any) => voice.audio));
  function stopVoice() {
    voiceAudio?.pause();
    playingVoice = null;
    bgm.ducked = false;
  }
  function toggleVoice(voice: { id: number | string; audio: string | null }) {
    if (!voice.audio) return;
    if (playingVoice === voice.id) return stopVoice();
    voiceAudio ??= new Audio();
    voiceAudio.onended = stopVoice;
    voiceAudio.onerror = stopVoice;
    voiceAudio.src = voice.audio;
    playingVoice = voice.id;
    bgm.ducked = true;
    voiceAudio.play().catch(stopVoice);
  }
  $effect(() => () => stopVoice());
  const VOICE_PREVIEW = 6;
  let showAllVoices = $state(false);
  let visibleVoices = $derived(showAllVoices ? voices : voices.slice(0, VOICE_PREVIEW));
  const POST_PREVIEW = 3;
  let posts = $derived(data.posts ?? []);
  let showAllPosts = $state(false);
  let descOpen = $state(false);
  let descLong = $derived((description.text ?? '').length > 240);
  // CV: pinyin for Chinese names (from the original Chinese), Latin names kept.
  let cvText = $derived(
    character.cvPinyin ?? character.cv?.zh ?? display(character.cv, locale).text ?? '—'
  );

  // Role / formation chips toggle their description; the stat tables open in a dialog.
  let openInfo = $state<'role' | 'formation' | 'damage' | null>(null);
  const infoLabel = { role: 'characters.role', formation: 'characters.formation', damage: 'characters.damageType' } as const;
  let infoEntry = $derived(openInfo ? character[openInfo] : null);
  // Affinity CG: a wide illustration shown inline, full screen on demand.
  let favorCg = $derived(character.assets?.favorCg ?? null);
  let fullBody = $derived(r2Src(character.assets?.fullBodySrc));
  // Without splash art the photo already stands at the top of the page.
  let photo = $derived(character.assets?.photoSrc === character.assets?.staticSrc ? null : r2Src(character.assets?.photoSrc));
  let figures = $derived([{ key: 'characters.photo' as const, src: photo }, { key: 'characters.fullBody' as const, src: fullBody }].filter((figure) => figure.src));
  let cgDialog = $state<HTMLDialogElement | null>(null);
  let tableTabs = $derived([
    ...(character.levels.length ? [{ id: 'levels', label: t(locale, 'characters.levelTable') }] : []),
    ...(character.breaks.length ? [{ id: 'breaks', label: t(locale, 'characters.breakSection') }] : [])
  ]);
  let levelColumns = $derived([{ field: 'Level', label: t(locale, 'common.level') }, ...attributeColumns(character.levels, locale)]);
  let breakRows = $derived(character.breaks.map((row: any) => ({ ...row, text: display(row.dialog, locale).text ?? '—' })));
  let breakColumns = $derived([
    { field: 'BreakLevel', label: '#' },
    { field: 'HeroLevelUpLimit', label: t(locale, 'characters.levelCap') },
    { field: 'AttrTypeAtt', label: t(locale, 'attr.atk') },
    { field: 'AttrTypeHp', label: t(locale, 'attr.hp') },
    { field: 'AttrTypeDef', label: t(locale, 'attr.def') },
    { field: 'text', label: t(locale, 'characters.breakDialog') }
  ]);

  // The game's table goes on past the last breakthrough, to levels nobody can reach yet.
  let maxLevel = $derived(Math.max(1, character.upgrade?.maxLevel ?? character.levels.length));
  let levelRows = $derived(character.levels.filter((row: any) => row.Level <= maxLevel));
  let level = $state(1);
  let selectedLevel = $derived(character.levels.find((row: any) => row.Level === level) ?? character.levels[0] ?? null);
  // Base stats at the selected level + ascension bonuses of the active break
  // milestone only (no interpolation, no locked-milestone stats).
  let levelStats = $derived([
    ...attributeStats(character.levels, selectedLevel, locale),
    ...breakBonusStats(character.breaks, level, locale).map((stat) => ({ ...stat, accent: true }))
  ]);

  let resonanceLevel = $state(1);
  let selectedResonance = $derived(
    character.skillGroups.resonance.find((row: any) => row.level === resonanceLevel) ?? character.skillGroups.resonance[0] ?? null
  );

  const TALENT_GROUPS = [
    { type: 1, label: 'characters.talentCore', open: true },
    { type: 3, label: 'characters.talentMajor', open: true },
    { type: 2, label: 'characters.talentMinor', open: false }
  ] as const;
  // Only talents with readable text or stat bonuses; raw skill coefficients and unmapped stat types are not shown.
  let talentGroups = $derived(
    TALENT_GROUPS.map((group) => ({
      ...group,
      talents: character.talents.filter(
        (talent: any) =>
          talent.NodeType === group.type &&
          (display(talent.name, locale).text || display(talent.description, locale).text || talent.AttrList?.some((attr: any) => attributeForType(attr.Type)))
      )
    })).filter((group) => group.talents.length)
  );

  // In the order of the page. Small screens show one part of them at a time.
  let tabs = $derived([
    { id: 'skills', part: 'part-skills', label: t(locale, 'detail.tab.skills') },
    { id: 'resonance', part: 'part-skills', label: t(locale, 'characters.resonance') },
    ...(talentGroups.length ? [{ id: 'talents', part: 'part-skills', label: t(locale, 'detail.tab.talents') }] : []),
    ...(character.upgrade?.levels?.length ? [{ id: 'planner', part: 'part-build', label: t(locale, 'planner.title') }] : []),
    ...(character.subcards.length ? [{ id: 'tidemarks', part: 'part-build', label: t(locale, 'detail.tab.tidemarks') }] : []),
    ...(hasStory ? [{ id: 'story', part: 'part-story', label: t(locale, 'characters.story') }] : []),
    ...(favorCg ? [{ id: 'affinity-cg', part: 'part-story', label: t(locale, 'characters.favorCg') }] : []),
    ...(outfits.length || figures.length ? [{ id: 'outfits', part: 'part-story', label: t(locale, 'characters.outfits') }] : []),
    ...(voices.length ? [{ id: 'voices', part: 'part-voices', label: t(locale, 'characters.voices') }] : []),
    ...(posts.length ? [{ id: 'posts', part: 'part-voices', label: t(locale, 'story.kind.moment') }] : []),
    ...(reactions.length ? [{ id: 'reactions', part: 'part-voices', label: t(locale, 'react.title') }] : [])
  ]);
  let parts = $derived([
    { id: 'part-skills', label: t(locale, 'detail.tab.skills') },
    { id: 'part-build', label: t(locale, 'detail.tab.build') },
    { id: 'part-story', label: t(locale, 'detail.tab.story') },
    { id: 'part-voices', label: t(locale, 'characters.voices') }
  ]);
</script>

<svelte:head><title>{name.text ?? t(locale, 'characters.title')} · {t(locale, 'characters.title')}</title></svelte:head>

<JsonLd
  data={{
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: name.text ?? t(locale, 'characters.title'),
    description: description.text ?? undefined,
    image: r2Src(character.assets?.staticSrc) ?? undefined,
    url: page.url.origin + page.url.pathname
  }}
/>

<EntityDetailLayout
  archetype="dossier"
  domain="crew"
  eyebrow={t(locale, 'characters.title')}
  title={name.text ?? t(locale, 'characters.title')}
  {locale}
  {tabs}
  {parts}
  near={data.near}
  place={data.place}
  ghost={/^[ -~]+$/.test(name.text ?? '') ? (name.text ?? '') : 'ZeroERA'}
  ghostCaption="Character"
>
  {#snippet media()}
    <SplashArt
      assets={character.assets}
      kind="hero"
      title={name.text ?? ''}
      {locale}
      fit="contain"
      showBadge={false}
      loading="eager"
      allowModeToggle
    />
  {/snippet}

  {#snippet heroBody()}
    <dl class="flex flex-wrap gap-x-5 gap-y-1 text-xs">
      <div class="flex gap-1.5"><dt class="text-foam-400">{t(locale, 'characters.birthday')}:</dt><dd class="text-foam-200">{character.birthday}</dd></div>
      <div class="flex gap-1.5"><dt class="text-foam-400">{t(locale, 'characters.cv')}:</dt><dd class="text-foam-200">{cvText}</dd></div>
    </dl>
    {#if infoEntry}
      <div id="hero-class-info" class="mt-3 rounded-lg border border-hull-600/50 bg-hull-900/70 px-3 py-2 backdrop-blur-sm" role="region" aria-label={t(locale, infoLabel[openInfo ?? 'role'])}>
        <p class="text-2xs uppercase tracking-wide text-foam-400"><RubyText text={t(locale, infoLabel[openInfo ?? 'role'])} /> · <span class="text-foam-100"><RubyText text={display(infoEntry.name, locale).text} /></span></p>
        {#if display(infoEntry.description, locale).text}
          <p class="mt-0.5 text-xs leading-5 text-foam-300"><RubyText text={display(infoEntry.description, locale).text} /></p>
        {/if}
      </div>
    {/if}
    {#if description.text}
      <div class="mt-3 rounded-lg border border-hull-600/50 bg-hull-900/70 p-4 text-sm leading-6 text-foam-200 backdrop-blur-sm">
        <p class="whitespace-pre-line {descLong && !descOpen ? 'line-clamp-3' : ''}"><RubyText text={description.text} /></p>
        {#if descLong}
          <button type="button" class="mt-1 text-xs font-medium text-crimson-300 hover:text-crimson-300" aria-expanded={descOpen} onclick={() => (descOpen = !descOpen)}>
            {descOpen ? t(locale, 'detail.showLess') : t(locale, 'detail.showMore')}
          </button>
        {/if}
      </div>
    {/if}
  {/snippet}

  {#snippet heroSide()}
    {#if character.levels.length}
      <LevelStats bind:level max={maxLevel} items={[...levelStats, { label: t(locale, 'characters.power'), value: character.power }]} tabs={tableTabs} {locale}>
        {#snippet table(tab)}
          {#if tab === 'levels'}
            <StatTable rows={levelRows} columns={levelColumns} caption={t(locale, 'characters.levelTable')} {locale} highlight={(row) => row.Level === level} />
          {:else}
            <StatTable rows={breakRows} columns={breakColumns} caption={t(locale, 'characters.breakSection')} {locale} />
          {/if}
        {/snippet}
      </LevelStats>
      <a href="/compare?ids={character.id}&level={level}" class="btn btn-ghost mt-3 h-9 w-full"><Icon name="table" size={14} />{t(locale, 'characters.compare')}</a>
    {:else}
      <p class="text-xs text-foam-500">{t(locale, 'characters.noLevels')}</p>
    {/if}
  {/snippet}

  {#snippet chips()}
    <span class="chip chip-rarity" style={rarityStyle(character.rareLevel)}><RubyText text={rarityLabel(character.rareLevel, locale)} /></span>
    {#each [{ id: 'role' as const, entry: character.role, label: 'characters.role' as const }, { id: 'formation' as const, entry: character.formation, label: 'characters.formation' as const }, { id: 'damage' as const, entry: character.damage, label: 'characters.damageType' as const }] as chip (chip.id)}
      {#if chip.entry}
        <button
          type="button"
          class="tag-pair cursor-pointer transition-opacity hover:opacity-90"
          aria-expanded={openInfo === chip.id}
          aria-controls="hero-class-info"
          title={t(locale, chip.label)}
          onclick={() => (openInfo = openInfo === chip.id ? null : chip.id)}
        >
          <span><RubyText text={t(locale, chip.label)} /></span>
          <span class="inline-flex items-center gap-1">
            <RoleIcon role={chip.entry.key} size={14} /><RubyText text={display(chip.entry.name, locale).text} />
            <Icon name="chevron-down" className="h-3 w-3 transition-transform {openInfo === chip.id ? 'rotate-180' : ''}" />
          </span>
        </button>
      {/if}
    {/each}
  {/snippet}

  <div id="part-skills" class="part-columns">
    <section id="skills" class="detail-section">
      <div class="mb-2 flex items-center justify-between gap-2">
        <h2 class="section-title">{t(locale, 'characters.skills')}</h2>
      </div>
      <div class="space-y-2">
        {#if character.skillGroups.normal}
          <SkillPanel skill={character.skillGroups.normal} {locale} title={t(locale, 'characters.normalAttack')} tone="chip" />
        {/if}
        {#if character.skillGroups.skill}
          <SkillPanel skill={character.skillGroups.skill} {locale} title={t(locale, 'characters.skill')} tone="chip-jade" />
        {/if}
        {#if character.skillGroups.ultimate}
          <SkillPanel skill={character.skillGroups.ultimate} {locale} title={t(locale, 'characters.ultimate')} tone="chip-ember" />
        {/if}
      </div>
    </section>
    <div class="space-y-4">
      <section id="resonance" class="detail-section">
        <h2 class="section-title mb-2">{t(locale, 'characters.resonance')}</h2>
        <p class="mb-2 text-xs leading-5 text-foam-500">{t(locale, 'characters.resonanceDesc')}</p>
        {#if character.skillGroups.resonance.length}
          <RangeControl
            id="resonance-level"
            label={t(locale, 'characters.resonance')}
            min={1}
            max={character.skillGroups.resonance.length}
            bind:value={resonanceLevel}
          />
          {#if selectedResonance?.skillId}
            <div class="mt-2">
              <SkillPanel
                skill={{
                  ...selectedResonance,
                  skillId: selectedResonance.skillId,
                  name: selectedResonance.name,
                  description: selectedResonance.description,
                  scaling: selectedResonance.scaling,
                  category: `resonance-${selectedResonance.level}`
                }}
                {locale}
                title={`${t(locale, 'characters.resonance')} ${selectedResonance.level}`}
                tone="chip-gold"
              />
            </div>
          {/if}
        {:else}
          <EmptyState icon="sparkles" />
        {/if}
      </section>

      {#if talentGroups.length}
        <section id="talents" class="detail-section talent-ground">
          {#if r2Src(character.talentArtSrc)}<img class="talent-emblem" src={r2Src(character.talentArtSrc)} alt="" width="240" height="238" loading="lazy" decoding="async" />{/if}
          <div class="mb-2 flex items-center justify-between gap-2">
            <h2 class="section-title"><RubyText text={t(locale, 'characters.talents')} /></h2>
          </div>
          <div class="space-y-4">
            {#each talentGroups as group (group.type)}
              <details class="talent-group" open={group.open}>
                <summary class="flex cursor-pointer items-center gap-2 py-1 text-sm font-medium text-foam-400 hover:text-foam-200">
                  <Icon name="chevron-down" size={14} className="talent-group-caret transition-transform" />
                  <RubyText text={t(locale, group.label)} />
                </summary>
                <ul class="mt-1.5 divide-y divide-hull-600/50 rounded-lg border border-hull-600/70 bg-hull-900/40">
                  {#each group.talents as talent}
                    <TalentPanel {talent} {locale} />
                  {/each}
                </ul>
              </details>
            {/each}
          </div>
        </section>
      {/if}
    </div>
  </div>

  {#if character.upgrade?.levels?.length || character.subcards.length}
    <div id="part-build" class="space-y-4">
      {#if character.upgrade?.levels?.length}
        <section id="planner" class="detail-section">
          <h2 class="section-title mb-3">{t(locale, 'planner.title')}</h2>
          {#key character.id}
            <UpgradePlanner upgrade={character.upgrade} id={character.id} {locale} />
          {/key}
        </section>
      {/if}

      {#if character.subcards.length}
        <section id="tidemarks" class="detail-section">
          <h2 class="section-title mb-2"><RubyText text={t(locale, 'characters.tidemarkSection')} /></h2>
          <div class="fit-columns [--col:14rem]">
            {#each character.subcards as card}
              <LinkTile
                href={card.path}
                title={display(card.name, locale).text ?? t(locale, 'tidemarks.title')}
                subtitle={levelText(`${card.levelRange?.min ?? '—'}–${card.levelRange?.max ?? '—'}`, locale, 'Lv ')}
                src={card.iconSrc}
                icon="cards"
                size={52}
                rarity={card.rareLevel}
              />
            {/each}
          </div>
        </section>
      {/if}
    </div>
  {/if}

  <div id="part-story" class="part-columns">
    {#if hasStory}
      <section id="story" class="detail-section">
        <h2 class="section-title mb-2">{t(locale, 'characters.story')}</h2>
        {#if affinityLevels.length}
          {#if !scripts.own.length}<p class="mb-3 text-xs leading-5 text-foam-400">{t(locale, 'characters.noAffinityStory')}</p>{/if}
          <ol class="space-y-4">
            {#each affinityLevels as { level, scripts: opened, chapter } (level)}
              <li>
                <h3 class="sub-head mb-2">{tf(locale, 'characters.affinityLevel', { level })}</h3>
                {#if opened.length}<ScriptLinks scripts={opened} {locale} columns />{/if}
                {#if chapter}
                  <details
                    class="story-chapter panel-flat {opened.length ? 'mt-1.5' : ''}"
                    open={openChapters[level] ?? false}
                    ontoggle={(event) => {
                      openChapters[level] = (event.currentTarget as HTMLDetailsElement).open;
                    }}
                  >
                    <summary class="flex cursor-pointer items-center gap-3 px-4 py-3">
                      <Icon name="chevron-down" size={14} className="story-caret shrink-0 text-foam-500 transition-transform" />
                      <span class="font-medium text-foam-100"><RubyText text={chapter.titleText ?? `#${level}`} /></span>
                    </summary>
                    <div class="border-t border-hull-600/50 px-4 py-4 sm:px-6">
                      {#if chapter.body}
                        <div class="story-body"><RubyText text={chapter.body} /></div>
                      {:else if current?.failed}
                        <button type="button" class="btn btn-ghost h-8 text-xs" onclick={loadChapters}>{t(locale, 'common.retry')}</button>
                      {:else}
                        <p class="animate-pulse text-xs text-foam-500">{t(locale, 'common.loading')}</p>
                      {/if}
                    </div>
                  </details>
                {/if}
              </li>
            {/each}
          </ol>
        {:else if story.text}
          <div class="story-body panel-flat px-4 py-4 sm:px-6"><RubyText text={story.text} /></div>
        {/if}
        {#if scripts.main.length}
          <details class="story-chapter panel-flat mt-4">
            <summary class="flex cursor-pointer items-center gap-3 px-4 py-3">
              <Icon name="chevron-down" size={14} className="story-caret shrink-0 text-foam-500 transition-transform" />
              <span class="font-medium text-foam-100">{t(locale, 'story.inMain')}</span>
              <span class="ml-auto text-2xs tabular-nums text-foam-500">{scripts.main.length}</span>
            </summary>
            <div class="border-t border-hull-600/50 p-3">
              <ScriptLinks scripts={scripts.main} {locale} columns />
            </div>
          </details>
        {/if}
      </section>
    {/if}
    <div class="space-y-4">
      {#if favorCg}
        <section id="affinity-cg" class="detail-section">
          <h2 class="section-title mb-2">{t(locale, 'characters.favorCg')}</h2>
          <figure class="panel-flat overflow-hidden">
            <button
              type="button"
              class="cg-frame group block w-full"
              style={favorCg.w && favorCg.h ? `aspect-ratio:${favorCg.w} / ${favorCg.h}` : undefined}
              aria-label={t(locale, 'characters.favorCgOpen')}
              onclick={() => cgDialog?.showModal()}
            >
              <img src={favorCg.src} alt={`${t(locale, 'characters.favorCg')} · ${name.text ?? ''}`} width={favorCg.w ?? undefined} height={favorCg.h ?? undefined} loading="lazy" decoding="async" class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.015]" />
              <span class="cg-zoom" aria-hidden="true"><Icon name="maximize" size={14} /></span>
            </button>
            <figcaption class="flex flex-wrap items-center justify-between gap-2 border-t border-hull-600/50 px-4 py-2.5 text-xs text-foam-400">
              <span class="flex items-center gap-2"><Icon name="heart" size={13} className="text-crimson-300" /><RubyText text={tf(locale, 'characters.favorCgNote', { name: name.text ?? '' })} /></span>
              <a href={favorCg.src} target="_blank" rel="noopener" class="text-foam-300 underline-offset-2 hover:text-crimson-300 hover:underline">{t(locale, 'characters.favorCgOriginal')}</a>
            </figcaption>
          </figure>
          <dialog
            bind:this={cgDialog}
            class="cg-dialog"
            aria-label={t(locale, 'characters.favorCg')}
            onclick={() => cgDialog?.close()}
          >
            <img src={favorCg.src} alt="" width={favorCg.w} height={favorCg.h} loading="lazy" class="max-h-[92vh] max-w-[96vw] object-contain" />
            <button type="button" class="disc disc-close cg-close" aria-label={t(locale, 'common.close')} onclick={() => cgDialog?.close()}>
              <Icon name="x" size={18} />
            </button>
          </dialog>
        </section>
      {/if}

      {#if outfits.length || figures.length}
        <section id="outfits" class="detail-section">
          <h2 class="section-title mb-2">{t(locale, 'characters.outfits')}</h2>
          <div class="flex flex-col gap-2 sm:flex-row sm:items-start">
            {#if figures.length}
              <div class="grid shrink-0 gap-2 {figures.length > 1 ? 'grid-cols-2 sm:grid-cols-1' : ''}">
                {#each figures as figure (figure.key)}
                  <figure class="panel-flat flex flex-col items-center p-2 sm:w-44" data-figure={figure.key}>
                    <img src={figure.src} alt={`${t(locale, figure.key)} · ${name.text ?? ''}`} width="600" height="600" loading="lazy" decoding="async" class="aspect-square w-40 max-w-full rounded-sm object-contain" />
                    <figcaption class="mt-1 text-2xs text-foam-500">{t(locale, figure.key)}</figcaption>
                  </figure>
                {/each}
              </div>
            {/if}
            {#if outfits.length}
              <ul class="fit-columns min-w-0 flex-1 [--col:15rem] [--most:4]">
                {#each outfits as outfit (outfit.id)}
                  <li class="panel-flat flex min-w-0 gap-3 p-3">
                    {#if outfit.image}
                      <img src={outfit.image} alt={outfit.name ?? ''} width="243" height="512" loading="lazy" decoding="async" class="h-36 w-auto shrink-0 rounded-sm object-contain" />
                    {/if}
                    <div class="min-w-0">
                      <p class="text-sm font-medium text-foam-100"><RubyText text={outfit.name} /></p>
                      {#if outfit.description}<p class="mt-1 text-xs leading-5 text-foam-400"><RubyText text={outfit.description} /></p>{/if}
                    </div>
                  </li>
                {/each}
              </ul>
            {/if}
          </div>
        </section>
      {/if}

      {#if character.profile.length}
        <section class="panel-flat p-4">
          <h3 class="mb-2 text-sm font-semibold text-foam-100">{t(locale, 'characters.profile')}</h3>
          <ProfileList rows={character.profile} {locale} />
        </section>
      {/if}
      {#if character.topics.length}
        <section class="panel-flat p-4">
          <h3 class="mb-2 text-sm font-semibold text-foam-100">{t(locale, 'characters.crewTopics')}</h3>
          <ul class="space-y-1.5">
            {#each character.topics as topic}
              {@const topicName = display(topic.title, locale)}
              <li><a href={`/story/crew-topic-${topic.id}`} class="link text-xs"><RubyText text={topicName.text ?? t(locale, 'story.kind.crew-topic')} /></a></li>
            {/each}
          </ul>
        </section>
      {/if}
    </div>
  </div>

  {#if voices.length || posts.length || reactions.length}
    <div id="part-voices" class="space-y-4">
      {#if voices.length}
        <section id="voices" class="detail-section">
          <h2 class="section-title mb-2">{t(locale, 'characters.voices')}</h2>
          {#if hasVoiceAudio}<p class="-mt-1 mb-2 text-2xs text-foam-500">{t(locale, 'characters.voiceAudioNote')}</p>{/if}
          <ul class="fit-columns [--col:17rem] [--most:4]">
            {#each visibleVoices as voice (voice.id)}
              <li class="panel-flat min-w-0 p-3">
                <div class="flex items-center justify-between gap-2">
                  <p class="min-w-0 text-2xs font-semibold uppercase tracking-wide text-crimson-300"><RubyText text={voice.label} /></p>
                  {#if voice.audio}
                    <button
                      type="button"
                      class="voice-play disc"
                      aria-pressed={playingVoice === voice.id}
                      aria-label={`${playingVoice === voice.id ? t(locale, 'characters.voiceStop') : t(locale, 'characters.voicePlay')}: ${voice.label}`}
                      title={playingVoice === voice.id ? t(locale, 'characters.voiceStop') : t(locale, 'characters.voicePlay')}
                      onclick={() => toggleVoice(voice)}
                    >
                      <Icon name={playingVoice === voice.id ? 'stop' : 'play'} size={11} />
                    </button>
                  {/if}
                </div>
                {#if voice.line}<p class="mt-1 whitespace-pre-line break-words text-sm leading-6 text-foam-200"><RubyText text={voice.line} /></p>{/if}
                {#if voice.when}<p class="mt-1.5 flex gap-1.5 text-2xs leading-5 text-foam-500"><span class="shrink-0 font-semibold text-foam-400">{t(locale, 'characters.voiceWhen')}:</span><span><RubyText text={voice.when} /></span></p>{/if}
              </li>
            {/each}
          </ul>
          {#if voices.length > VOICE_PREVIEW}
            <div class="mt-2 flex justify-center">
              <button type="button" class="btn btn-ghost h-8 text-xs" aria-expanded={showAllVoices} onclick={() => (showAllVoices = !showAllVoices)}>
                {showAllVoices ? t(locale, 'detail.showLess') : tf(locale, 'characters.voicesShowAll', { count: voices.length })}
              </button>
            </div>
          {/if}
        </section>
      {/if}

      {#if posts.length}
        <section id="posts" class="detail-section">
          <h2 class="section-title mb-2">{t(locale, 'story.kind.moment')}</h2>
          <div class="post-feed">
            {#each showAllPosts ? posts : posts.slice(0, POST_PREVIEW) as post (post.path)}<PostCard {post} {locale} link />{/each}
          </div>
          {#if posts.length > POST_PREVIEW}
            <div class="flex justify-center">
              <button type="button" class="btn btn-ghost h-8 text-xs" aria-expanded={showAllPosts} onclick={() => (showAllPosts = !showAllPosts)}>
                {showAllPosts ? t(locale, 'detail.showLess') : tf(locale, 'story.post.all', { count: posts.length })}
              </button>
            </div>
          {/if}
        </section>
      {/if}

      {#if reactions.length}
        <section id="reactions" class="detail-section">
          <h2 class="section-title mb-1">{t(locale, 'react.title')}</h2>
          <p class="mb-2 text-xs text-foam-400">{t(locale, 'react.desc')} <a href="/phone#ph-reactions" class="link">{t(locale, 'nav.phone')}</a></p>
          <ul class="fit-columns [--col:17rem] [--most:4]">
            {#each reactions as row (row.index)}
              <li class="panel-flat min-w-0 p-3">
                <p class="text-2xs font-semibold uppercase tracking-wide text-brass-400"><RubyText text={t(locale, `react.event.${row.event}` as any)} /></p>
                <p class="mt-1 break-words text-sm leading-6 text-foam-200"><RubyText text={row.line} /></p>
              </li>
            {/each}
          </ul>
        </section>
      {/if}
    </div>
  {/if}
</EntityDetailLayout>
