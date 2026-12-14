<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName, formatBirthday, formatNumber, rarityLabel } from '#lib/format';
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
  // CV: pinyin for Chinese names (from the original Chinese), Latin names kept.
  let cvText = $derived(
    character.cvPinyin ?? character.cv?.zh ?? display(character.cv, locale).text ?? '—'
  );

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
    { id: 'skills', label: t(locale, 'detail.tab.skills'), count: character.skills.length },
    { id: 'resonance', label: t(locale, 'characters.resonance') },
    ...(talentGroups.length ? [{ id: 'talents', label: t(locale, 'detail.tab.talents') }] : []),
    { id: 'levels', label: t(locale, 'detail.tab.levels') },
    { id: 'breaks', label: t(locale, 'characters.breakSection') },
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
    <p class="mt-3 rounded-lg border border-hull-600/50 bg-hull-900/70 p-4 text-sm leading-6 text-foam-200 backdrop-blur-sm">
      {#if description.text}
        {description.text}
      {:else}
        <span class="text-foam-500">{t(locale, 'common.noData')}</span>
      {/if}
    </p>
  {/snippet}

  {#snippet heroSide()}
    <div class="flex items-center justify-between gap-2 border-b border-hull-600/50 pb-2">
      <h2 class="font-display text-lg text-foam-100">{t(locale, 'common.level')}</h2>
      <span class="chip chip-ember tabular-nums">{level}</span>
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
      <div class="mb-3 flex justify-between text-[10px] tabular-nums text-foam-500"><span>1</span><span>{maxLevel}</span></div>
      <StatList items={[...levelStats, { label: t(locale, 'characters.power'), value: character.power }]} />
      <p class="mt-2 text-2xs text-foam-500">
        {t(locale, 'characters.reqExp')} {formatNumber(selectedLevel?.RequireExp, locale)} · {t(locale, 'characters.reqGold')} {formatNumber(selectedLevel?.RequireGold, locale)}
      </p>
    {:else}
      <p class="mt-3 text-xs text-foam-500">{t(locale, 'characters.noLevels')}</p>
    {/if}
  {/snippet}


  {#snippet chips()}
    <span class="chip chip-ember">{rarityLabel(character.rareLevel)}</span>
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

  <section id="levels" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'characters.levelTable')}</h2>
    {#if character.levels.length}
      <div class="max-h-[24rem] overflow-auto rounded-lg border border-hull-600/70">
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
  </section>

  <section id="breaks" class="detail-section">
    <h2 class="section-title mb-2">{t(locale, 'characters.breakSection')}</h2>
    {#if character.breaks.length}
      <details class="rounded-md border border-hull-600/60 bg-hull-950/40">
        <summary class="px-3 py-2 text-xs text-foam-300">{character.breaks.length} · Lv {character.breakRange?.min}–{character.breakRange?.max}</summary>
        <div class="max-h-72 overflow-auto border-t border-hull-600/50">
          <table class="data-table">
            <caption class="sr-only">{t(locale, 'characters.breakSection')}</caption>
            <thead><tr><th>Break</th><th>Lv limit</th><th>ATK</th><th>HP</th><th>DEF</th><th>Dialog</th></tr></thead>
            <tbody>
              {#each character.breaks as row}
                <tr>
                  <td>{row.BreakLevel}</td>
                  <td>{row.HeroLevelUpLimit ?? '—'}</td>
                  <td>{formatNumber(row.AttrTypeAtt, locale)}</td>
                  <td>{formatNumber(row.AttrTypeHp, locale)}</td>
                  <td>{formatNumber(row.AttrTypeDef, locale)}</td>
                  <td class="max-w-[220px] truncate text-2xs text-foam-500">{display(row.dialog, locale).text ?? '—'}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </details>
    {:else}
      <EmptyState icon="activity" />
    {/if}
  </section>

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
    {#if story.text}
      <details class="panel-flat p-3" open>
        <summary class="text-xs font-medium text-foam-300">{t(locale, 'characters.storySection')}</summary>
        <div class="prose-data mt-2 max-h-[30rem] overflow-auto whitespace-pre-wrap text-xs leading-5 text-foam-300">{story.text}</div>
      </details>
    {/if}
    {#if baseinfo.text}
      <section class="panel-flat p-3">
        <h3 class="mb-1 text-sm font-semibold text-foam-200">{t(locale, 'characters.profile')}</h3>
        <p class="whitespace-pre-wrap text-xs leading-5 text-foam-400">{baseinfo.text}</p>
      </section>
    {/if}
    {#if character.topics.length}
      <section class="panel-flat p-3">
        <h3 class="mb-2 text-sm font-semibold text-foam-200">{t(locale, 'characters.crewTopics')}</h3>
        <ul class="space-y-1.5">
          {#each character.topics as topic}
            {@const topicName = display(topic.title, locale)}
            <li><a href={`/story/crew-topic-${topic.id}`} class="link text-xs">{topicName.text ?? t(locale, 'story.kind.crew-topic')}</a></li>
          {/each}
        </ul>
      </section>
    {/if}
    {#if character.voices.length}
      <section class="panel-flat p-3">
        <h3 class="mb-1 text-sm font-semibold text-foam-200">{t(locale, 'characters.voicesProfile')} · {character.voices.length}</h3>
        <p class="mb-2 text-2xs leading-4 text-foam-500">{t(locale, 'characters.skillVoiceNote')}</p>
        <div class="max-h-80 space-y-1 overflow-auto">
          {#each character.voices as voice}
            {@const voiceName = display(voice.name, locale)}
            {@const voiceDes = display(voice.description, locale)}
            <div class="border-b border-hull-600/40 py-1 text-2xs last:border-0">
              <span class="block truncate text-foam-300">{voiceName.text ?? voice.Comment ?? t(locale, 'characters.voicesProfile')}</span>
              {#if voiceDes.text}<p class="mt-0.5 line-clamp-2 text-foam-500">{voiceDes.text}</p>{/if}
            </div>
          {/each}
        </div>
      </section>
    {/if}
  {/snippet}
</EntityDetailLayout>
