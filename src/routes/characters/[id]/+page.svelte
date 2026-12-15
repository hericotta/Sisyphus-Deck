<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, displayName, formatBirthday, formatNumber, rarityLabel, rarityStyle } from '#lib/format';
  import { breakBonusStats } from '#lib/ascension';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import SplashArt from '#lib/components/SplashArt.svelte';
  import RangeControl from '#lib/components/RangeControl.svelte';
  import StatList from '#lib/components/StatList.svelte';
  import SkillPanel from '#lib/components/SkillPanel.svelte';
  import TalentPanel from '#lib/components/TalentPanel.svelte';
  import { attributeForType } from '#lib/attribute-registry';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let character = $derived(data.character);
  let name = $derived(displayName(character, locale));
  let description = $derived(display(character.description, locale));
  let story = $derived(display(character.story, locale));
  let baseinfo = $derived(display(character.baseinfo, locale));
  // Chapter 1 ships with the page; the rest are fetched once, when a chapter is first opened.
  let loadedBodies = $state<Record<number, any> | null>(null);
  // Open state lives here so re-rendering after a fetch does not collapse chapters.
  let openChapters = $state<Record<number, boolean>>({});
  let storyState = $state<'idle' | 'loading' | 'error'>('idle');
  let chapters = $derived(
    (character.storyChapters ?? []).map((chapter: any) => {
      const text = chapter.text ?? loadedBodies?.[chapter.level] ?? null;
      return { ...chapter, titleText: display(chapter.title, locale).text, body: text ? display(text, locale).text : null };
    })
  );
  async function loadChapters() {
    if (loadedBodies || storyState === 'loading') return;
    storyState = 'loading';
    try {
      const response = await fetch(`/characters/${character.id}/story`);
      if (!response.ok) throw new Error(String(response.status));
      const rows: any[] = await response.json();
      loadedBodies = Object.fromEntries(rows.map((row) => [row.level, row.text]));
      storyState = 'idle';
    } catch {
      storyState = 'error';
    }
  }
  let hasStory = $derived(chapters.length > 0 || Boolean(story.text));
  let voices = $derived(
    character.voices
      .map((voice: any) => ({ id: voice.ID, label: display(voice.name, locale).text ?? voice.Comment, line: display(voice.description, locale).text }))
      .filter((voice: any) => voice.line)
  );
  let outfits = $derived(
    (character.outfits ?? []).map((outfit: any) => ({ id: outfit.id, name: display(outfit.name, locale).text, description: display(outfit.description, locale).text }))
  );
  const VOICE_PREVIEW = 8;
  let showAllVoices = $state(false);
  let visibleVoices = $derived(showAllVoices ? voices : voices.slice(0, VOICE_PREVIEW));
  let descOpen = $state(false);
  let descLong = $derived((description.text ?? '').length > 240);
  // CV: pinyin for Chinese names (from the original Chinese), Latin names kept.
  let cvText = $derived(
    character.cvPinyin ?? character.cv?.zh ?? display(character.cv, locale).text ?? '—'
  );

  // Role / formation chips toggle their description; the stat tables open in a dialog.
  let openInfo = $state<'role' | 'formation' | null>(null);
  let infoEntry = $derived(openInfo ? character[openInfo] : null);
  let tablesDialog = $state<HTMLDialogElement | null>(null);
  // Affinity CG: a wide illustration shown inline, full screen on demand.
  let favorCg = $derived(character.assets?.favorCg ?? null);
  let cgDialog = $state<HTMLDialogElement | null>(null);
  let tablesTab = $state<'levels' | 'breaks'>('levels');
  function openTables(tab: 'levels' | 'breaks' = 'levels') {
    tablesTab = tab;
    tablesDialog?.showModal();
  }

  let maxLevel = $derived(Math.max(1, character.levels.length));
  let level = $state(1);
  let selectedLevel = $derived(character.levels.find((row: any) => row.Level === level) ?? character.levels[0] ?? null);
  // Base stats at the selected level + ascension bonuses of the active break
  // milestone only (no interpolation, no locked-milestone stats).
  let levelStats = $derived([
    { label: 'HP', value: formatNumber(selectedLevel?.AttrTypeHp, locale) },
    { label: 'ATK', value: formatNumber(selectedLevel?.AttrTypeAtt, locale) },
    { label: 'DEF', value: formatNumber(selectedLevel?.AttrTypeDef, locale) },
    ...breakBonusStats(character.breaks, level, locale).map((stat) => ({ ...stat, tone: 'accent' as const }))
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

  let tabs = $derived([
    { id: 'skills', label: t(locale, 'detail.tab.skills'), count: character.skillCount },
    { id: 'resonance', label: t(locale, 'characters.resonance') },
    ...(talentGroups.length ? [{ id: 'talents', label: t(locale, 'detail.tab.talents') }] : []),
    ...(hasStory ? [{ id: 'story', label: t(locale, 'characters.story'), count: chapters.length || null }] : []),
    ...(favorCg ? [{ id: 'affinity-cg', label: t(locale, 'characters.favorCg') }] : []),
    ...(voices.length ? [{ id: 'voices', label: t(locale, 'characters.voices'), count: voices.length }] : []),
    ...(outfits.length ? [{ id: 'outfits', label: t(locale, 'characters.outfits'), count: outfits.length }] : []),
    { id: 'tidemarks', label: t(locale, 'detail.tab.tidemarks'), count: character.subcards.length }
  ]);
</script>

<svelte:head><title>{name.text ?? t(locale, 'characters.title')} · {t(locale, 'characters.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="dossier"
  domain="crew"
  eyebrow={t(locale, 'characters.title')}
  title={name.text ?? t(locale, 'characters.title')}
  {locale}
  {tabs}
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
      <div class="flex gap-1.5"><dt class="text-foam-400">{t(locale, 'characters.birthday')}:</dt><dd class="text-foam-200">{formatBirthday(character.raw?.Birthday ?? character.birthday, locale)}</dd></div>
      <div class="flex gap-1.5"><dt class="text-foam-400">{t(locale, 'characters.cv')}:</dt><dd class="text-foam-200">{cvText}</dd></div>
    </dl>
    {#if infoEntry}
      <div id="hero-class-info" class="mt-3 rounded-lg border border-hull-600/50 bg-hull-900/70 px-3 py-2 backdrop-blur-sm" role="region" aria-label={t(locale, openInfo === 'role' ? 'characters.role' : 'characters.formation')}>
        <p class="text-2xs uppercase tracking-wide text-foam-400">{t(locale, openInfo === 'role' ? 'characters.role' : 'characters.formation')} · <span class="text-foam-100">{display(infoEntry.name, locale).text}</span></p>
        {#if display(infoEntry.description, locale).text}
          <p class="mt-0.5 text-xs leading-5 text-foam-300">{display(infoEntry.description, locale).text}</p>
        {/if}
      </div>
    {/if}
    <div class="mt-3 rounded-lg border border-hull-600/50 bg-hull-900/70 p-4 text-sm leading-6 text-foam-200 backdrop-blur-sm">
      {#if description.text}
        <p class="whitespace-pre-line {descLong && !descOpen ? 'line-clamp-3' : ''}">{description.text}</p>
        {#if descLong}
          <button type="button" class="mt-1 text-xs font-medium text-crimson-400 hover:text-crimson-300" aria-expanded={descOpen} onclick={() => (descOpen = !descOpen)}>
            {descOpen ? t(locale, 'detail.showLess') : t(locale, 'detail.showMore')}
          </button>
        {/if}
      {:else}
        <span class="text-foam-500">{t(locale, 'common.noData')}</span>
      {/if}
    </div>
  {/snippet}

  {#snippet heroSide()}
    <div class="flex items-center justify-between gap-2 border-b border-hull-600/50 pb-2">
      <h2 class="font-display text-lg text-foam-100">{t(locale, 'common.level')}</h2>
      <div class="flex items-center gap-1.5">
        <span class="chip chip-ember tabular-nums">{level}</span>
        {#if character.levels.length || character.breaks.length}
          <button
            type="button"
            class="grid h-8 w-8 place-items-center rounded-md border border-hull-600/70 text-foam-300 transition-colors hover:border-crimson-400/60 hover:text-crimson-300"
            title={t(locale, 'characters.statTables')}
            aria-label={t(locale, 'characters.statTables')}
            aria-haspopup="dialog"
            onclick={() => openTables('levels')}
          >
            <Icon name="table" className="h-4 w-4" />
          </button>
        {/if}
      </div>
    </div>
    {#if character.levels.length}
      <input
        type="range"
        class="mt-4 h-6 w-full cursor-pointer accent-crimson-500"
        min={1}
        max={maxLevel}
        bind:value={level}
        aria-label={t(locale, 'characters.levelPicker')}
      />
      <div class="mb-3 flex justify-between text-2xs tabular-nums text-foam-500"><span>1</span><span>{maxLevel}</span></div>
      <StatList items={[...levelStats, { label: t(locale, 'characters.power'), value: character.power }]} />
      <p class="mt-2 text-2xs text-foam-500">
        {t(locale, 'characters.reqExp')} {formatNumber(selectedLevel?.RequireExp, locale)} · {t(locale, 'characters.reqGold')} {formatNumber(selectedLevel?.RequireGold, locale)}
      </p>
    {:else}
      <p class="mt-3 text-xs text-foam-500">{t(locale, 'characters.noLevels')}</p>
    {/if}
  {/snippet}


  {#snippet chips()}
    <span class="chip chip-rarity" style={rarityStyle(character.rareLevel)}>{rarityLabel(character.rareLevel)}</span>
    {#each [{ id: 'role' as const, entry: character.role, label: 'characters.role' as const }, { id: 'formation' as const, entry: character.formation, label: 'characters.formation' as const }] as chip (chip.id)}
      {#if chip.entry}
        <button
          type="button"
          class="chip cursor-pointer gap-1 transition-colors hover:border-crimson-400/60 {openInfo === chip.id ? 'chip-ember' : ''}"
          aria-expanded={openInfo === chip.id}
          aria-controls="hero-class-info"
          title={t(locale, chip.label)}
          onclick={() => (openInfo = openInfo === chip.id ? null : chip.id)}
        >
          {display(chip.entry.name, locale).text}
          <Icon name="chevron-down" className="h-3 w-3 transition-transform {openInfo === chip.id ? 'rotate-180' : ''}" />
        </button>
      {/if}
    {/each}
  {/snippet}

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
  <section id="talents" class="detail-section">
    <div class="mb-2 flex items-center justify-between gap-2">
      <h2 class="section-title">{t(locale, 'characters.talents')}</h2>
    </div>
    <div class="space-y-4">
      {#each talentGroups as group (group.type)}
        <details class="talent-group" open={group.open}>
          <summary class="flex cursor-pointer items-center gap-2 py-1 text-sm font-medium text-foam-400 hover:text-foam-200">
            <Icon name="chevron-down" size={14} className="talent-group-caret transition-transform" />
            {t(locale, group.label)}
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

  {#if hasStory}
  <section id="story" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'characters.story')}</h2>
    {#if chapters.length}
      <div class="space-y-2">
        {#each chapters as chapter, index (chapter.level)}
          <details
            class="story-chapter panel-flat"
            open={openChapters[chapter.level] ?? index === 0}
            ontoggle={(event) => {
              const isOpen = (event.currentTarget as HTMLDetailsElement).open;
              openChapters[chapter.level] = isOpen;
              if (isOpen && !chapter.body) loadChapters();
            }}
          >
            <summary class="flex cursor-pointer items-center gap-3 px-4 py-3">
              <Icon name="chevron-down" size={14} className="story-caret shrink-0 text-foam-500 transition-transform" />
              <span class="font-medium text-foam-100">{chapter.titleText ?? `#${index + 1}`}</span>
              <span class="ml-auto text-2xs text-foam-500">{tf(locale, 'characters.chapterUnlock', { level: chapter.level })}</span>
            </summary>
            <div class="border-t border-hull-600/50 px-4 py-4 sm:px-6">
              {#if chapter.body}
                <div class="story-body">{chapter.body}</div>
              {:else if storyState === 'error'}
                <button type="button" class="btn-ghost text-xs" onclick={() => { storyState = 'idle'; loadChapters(); }}>{t(locale, 'common.retry')}</button>
              {:else}
                <p class="animate-pulse text-xs text-foam-500">{t(locale, 'common.loading')}</p>
              {/if}
            </div>
          </details>
        {/each}
      </div>
    {:else}
      <div class="story-body panel-flat px-4 py-4 sm:px-6">{story.text}</div>
    {/if}
  </section>
  {/if}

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
        <span class="flex items-center gap-2"><Icon name="heart" size={13} className="text-crimson-400" />{tf(locale, 'characters.favorCgNote', { name: name.text ?? '' })}</span>
        <a href={favorCg.src} target="_blank" rel="noopener" class="text-foam-300 underline-offset-2 hover:text-crimson-300 hover:underline">{t(locale, 'characters.favorCgOriginal')}</a>
      </figcaption>
    </figure>
    <dialog
      bind:this={cgDialog}
      class="cg-dialog"
      aria-label={t(locale, 'characters.favorCg')}
      onclick={() => cgDialog?.close()}
    >
      <img src={favorCg.src} alt="" class="max-h-[92vh] max-w-[96vw] object-contain" />
      <button type="button" class="cg-close" aria-label={t(locale, 'common.close')} onclick={() => cgDialog?.close()}>
        <Icon name="x" className="h-5 w-5" />
      </button>
    </dialog>
  </section>
  {/if}

  {#if voices.length}
  <section id="voices" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'characters.voices')}</h2>
    <ul class="grid gap-2 md:grid-cols-2">
      {#each visibleVoices as voice (voice.id)}
        <li class="panel-flat min-w-0 p-3">
          <p class="text-2xs font-semibold uppercase tracking-wide text-crimson-400">{voice.label}</p>
          <p class="mt-1 whitespace-pre-line break-words text-sm leading-6 text-foam-200">{voice.line}</p>
        </li>
      {/each}
    </ul>
    {#if voices.length > VOICE_PREVIEW}
      <div class="mt-2 flex justify-center">
        <button type="button" class="btn-ghost text-xs" aria-expanded={showAllVoices} onclick={() => (showAllVoices = !showAllVoices)}>
          {showAllVoices ? t(locale, 'detail.showLess') : tf(locale, 'characters.voicesShowAll', { count: voices.length })}
        </button>
      </div>
    {/if}
  </section>
  {/if}

  {#if outfits.length}
  <section id="outfits" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'characters.outfits')}</h2>
    <ul class="grid gap-2 md:grid-cols-2">
      {#each outfits as outfit (outfit.id)}
        <li class="panel-flat min-w-0 p-3">
          <p class="text-sm font-medium text-foam-100">{outfit.name}</p>
          {#if outfit.description}<p class="mt-1 text-xs leading-5 text-foam-400">{outfit.description}</p>{/if}
        </li>
      {/each}
    </ul>
  </section>
  {/if}

  <dialog
    bind:this={tablesDialog}
    class="stat-dialog"
    aria-label={t(locale, 'characters.statTables')}
    onclick={(event) => { if (event.target === tablesDialog) tablesDialog?.close(); }}
  >
    <div class="flex max-h-[85vh] flex-col">
      <div class="flex items-center justify-between gap-2 border-b border-hull-600/60 px-4 py-3">
        <div class="flex gap-1" role="tablist">
          {#each [{ id: 'levels' as const, label: t(locale, 'characters.levelTable') }, { id: 'breaks' as const, label: t(locale, 'characters.breakSection') }] as tab (tab.id)}
            <button type="button" role="tab" aria-selected={tablesTab === tab.id} class="chip {tablesTab === tab.id ? 'chip-ember' : ''}" onclick={() => (tablesTab = tab.id)}>{tab.label}</button>
          {/each}
        </div>
        <button type="button" class="grid h-8 w-8 place-items-center rounded-md text-foam-300 hover:text-crimson-300" aria-label={t(locale, 'common.close')} onclick={() => tablesDialog?.close()}>
          <Icon name="x" className="h-4 w-4" />
        </button>
      </div>
      <div class="min-h-0 flex-1 overflow-auto p-3">
        {#if tablesTab === 'levels'}
    {#if character.levels.length}
      <div class="overflow-auto rounded-lg border border-hull-600/70">
        <table class="data-table">
          <caption class="sr-only">{t(locale, 'characters.levelTable')}</caption>
          <thead class="sticky top-0"><tr><th>{t(locale, 'common.level')}</th><th>HP</th><th>ATK</th><th>DEF</th><th>{t(locale, 'characters.reqExp')}</th><th>{t(locale, 'characters.reqGold')}</th></tr></thead>
          <tbody>
            {#each character.levels as row}
              <tr class={row.Level === level ? 'bg-crimson-500/10' : ''}>
                <td>{row.Level}</td>
                <td>{formatNumber(row.AttrTypeHp, locale)}</td>
                <td>{formatNumber(row.AttrTypeAtt, locale)}</td>
                <td>{formatNumber(row.AttrTypeDef, locale)}</td>
                <td>{formatNumber(row.RequireExp, locale)}</td>
                <td>{formatNumber(row.RequireGold, locale)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <EmptyState icon="activity" title={t(locale, 'characters.noLevels')} />
    {/if}
        {:else}
    {#if character.breaks.length}
      <div class="overflow-auto rounded-lg border border-hull-600/70">
          <table class="data-table">
            <caption class="sr-only">{t(locale, 'characters.breakSection')}</caption>
            <thead><tr><th>#</th><th>{t(locale, 'characters.levelCap')}</th><th>ATK</th><th>HP</th><th>DEF</th><th>{t(locale, 'characters.breakDialog')}</th></tr></thead>
            <tbody>
              {#each character.breaks as row}
                <tr>
                  <td>{row.BreakLevel}</td>
                  <td>{row.HeroLevelUpLimit ?? '—'}</td>
                  <td>{formatNumber(row.AttrTypeAtt, locale)}</td>
                  <td>{formatNumber(row.AttrTypeHp, locale)}</td>
                  <td>{formatNumber(row.AttrTypeDef, locale)}</td>
                  <td class="min-w-[16rem] whitespace-normal text-2xs leading-5 text-foam-400">{display(row.dialog, locale).text ?? '—'}</td>
                </tr>
              {/each}
            </tbody>
          </table>
      </div>
    {:else}
      <EmptyState icon="activity" />
    {/if}
        {/if}
      </div>
    </div>
  </dialog>

  <section id="tidemarks" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'characters.tidemarkSection')}</h2>
    {#if character.subcards.length}
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {#each character.subcards as card}
          {@const cardName = display(card.name, locale)}
          <a href={card.path} class="panel-flat flex items-center gap-3 p-3 transition-colors hover:border-brass-500/40">
            {#if card.thumbSrc}
              <img src={card.thumbSrc} alt="" width="44" height="44" loading="lazy" decoding="async" class="h-11 w-11 shrink-0 rounded-md border border-hull-600 object-cover object-top" />
            {:else}
              <span class="grid h-11 w-11 shrink-0 place-items-center rounded-md border border-hull-600 bg-hull-800 text-brass-300"><Icon name="layers" size={15} /></span>
            {/if}
            <div class="min-w-0">
              <p class="truncate text-sm text-foam-100">{cardName.text ?? t(locale, 'tidemarks.title')}</p>
              <p class="text-2xs text-foam-500">{card.rareLevel ?? '—'}★ · Lv {card.levelRange?.min ?? '—'}–{card.levelRange?.max ?? '—'}</p>
            </div>
            <Icon name="arrow-right" size={13} className="ml-auto text-foam-500" />
          </a>
        {/each}
      </div>
    {:else}
      <EmptyState icon="layers" />
    {/if}
  </section>

  {#snippet aside()}
    {#if baseinfo.text}
      <section class="panel-flat p-4">
        <h3 class="mb-2 text-sm font-semibold text-foam-100">{t(locale, 'characters.profile')}</h3>
        <p class="whitespace-pre-line text-xs leading-6 text-foam-300">{baseinfo.text}</p>
      </section>
    {/if}
    {#if character.topics.length}
      <section class="panel-flat p-4">
        <h3 class="mb-2 text-sm font-semibold text-foam-100">{t(locale, 'characters.crewTopics')}</h3>
        <ul class="space-y-1.5">
          {#each character.topics as topic}
            {@const topicName = display(topic.title, locale)}
            <li><a href={`/story/crew-topic-${topic.id}`} class="link text-xs">{topicName.text ?? t(locale, 'story.kind.crew-topic')}</a></li>
          {/each}
        </ul>
      </section>
    {/if}
  {/snippet}
</EntityDetailLayout>
