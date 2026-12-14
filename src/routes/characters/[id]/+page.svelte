<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName, formatBirthday, formatNumber, rarityLabel } from '#lib/format';
  import { breakBonusStats } from '#lib/ascension';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import Provenance from '#lib/components/Provenance.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import SplashArt from '#lib/components/SplashArt.svelte';
  import RangeControl from '#lib/components/RangeControl.svelte';
  import StatList from '#lib/components/StatList.svelte';
  import SkillPanel from '#lib/components/SkillPanel.svelte';
  import TalentPanel from '#lib/components/TalentPanel.svelte';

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

  let tabs = $derived([
    { id: 'skills', label: t(locale, 'detail.tab.skills'), count: character.skills.length },
    { id: 'resonance', label: t(locale, 'characters.resonance') },
    { id: 'talents', label: t(locale, 'detail.tab.talents'), count: character.talents.length },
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
  subtitle={`ID ${character.id}`}
  {locale}
  {tabs}
  split
>
  {#snippet media()}
    <SplashArt
      assets={character.assets}
      kind="hero"
      title={name.text ?? ''}
      {locale}
      rarity={character.rareLevel}
      className="aspect-[4/3] w-full sm:aspect-[16/9] lg:aspect-[4/3]"
      fit="contain"
      showBadge={false}
      loading="eager"
      allowModeToggle
    />
  {/snippet}

  {#snippet heroBody()}
    <p class="max-w-3xl text-sm leading-5 text-foam-300">
      {#if description.text}
        {description.text}
        {#if description.fallback}<span class="ml-1 text-[9px] text-foam-500">ZH</span>{/if}
      {:else}
        <span class="text-foam-500">{t(locale, 'common.noData')}</span>
      {/if}
    </p>
    <dl class="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-hull-600/60 bg-hull-600/40 text-xs sm:grid-cols-4 lg:grid-cols-2">
      <div class="bg-hull-900/80 px-3 py-2"><dt class="text-foam-500">{t(locale, 'characters.birthday')}</dt><dd class="mt-0.5 text-foam-200">{formatBirthday(character.raw?.Birthday ?? character.birthday, locale)}</dd></div>
      <div class="bg-hull-900/80 px-3 py-2"><dt class="text-foam-500">{t(locale, 'characters.cv')}</dt><dd class="mt-0.5 text-foam-200">{cvText}</dd></div>
      <div class="bg-hull-900/80 px-3 py-2"><dt class="text-foam-500">{t(locale, 'characters.power')}</dt><dd class="mt-0.5 text-foam-200">{character.power ?? '—'}</dd></div>
      <div class="bg-hull-900/80 px-3 py-2"><dt class="text-foam-500">{t(locale, 'characters.subcards')}</dt><dd class="mt-0.5 text-foam-200">{character.subcards.length}</dd></div>
    </dl>
  {/snippet}


  {#snippet chips()}
    {#if name.fallback}<span class="chip chip-missing">{t(locale, 'common.original')}</span>{/if}
    <span class="chip chip-ember">{rarityLabel(character.rareLevel)}</span>
  {/snippet}

  <section id="skills" class="detail-section">
    <div class="mb-2 flex items-center justify-between gap-2">
      <h2 class="section-title">{t(locale, 'characters.skills')}</h2>
      <span class="chip">{character.skills.length}</span>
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
              skillPath: selectedResonance.path,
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

  <section id="talents" class="detail-section">
    <div class="mb-2 flex items-center justify-between gap-2">
      <h2 class="section-title">{t(locale, 'characters.talents')}</h2>
      <span class="chip">{character.talents.length}</span>
    </div>
    {#if character.talents.length}
      <div class="space-y-2">
        {#each [{ type: 1, label: 'characters.talentCore', open: true }, { type: 3, label: 'characters.talentMajor', open: true }, { type: 2, label: 'characters.talentMinor', open: false }] as group}
          {@const groupTalents = character.talents.filter((talent: any) => talent.NodeType === group.type)}
          {#if groupTalents.length}
            <details class="rounded-md border border-hull-600/60 bg-hull-950/40" open={group.open}>
              <summary class="flex items-center gap-2 px-3 py-2 text-xs text-foam-300">
                <span class="font-medium">{t(locale, group.label as any)}</span>
                <span class="chip text-[9px]">{groupTalents.length}</span>
              </summary>
              <div class="space-y-2 border-t border-hull-600/40 p-2">
                {#each groupTalents as talent}
                  <TalentPanel {talent} {locale} />
                {/each}
              </div>
            </details>
          {/if}
        {/each}
      </div>
    {:else}
      <EmptyState icon="sparkles" />
    {/if}
  </section>

  <section id="levels" class="detail-section">
    <div class="mb-2 flex items-center gap-2">
      <h2 class="section-title">{t(locale, 'characters.levelTable')}</h2>
      {#if character.levels.length}
        <details class="min-w-0 flex-1">
          <summary
            class="ml-auto flex w-fit cursor-pointer list-none items-center justify-center rounded border border-hull-600 p-1 text-foam-400 hover:text-foam-100"
            aria-label={t(locale, 'characters.levelTableToggle')}
            title={t(locale, 'characters.levelTableToggle')}
          >
            <Icon name="table" size={13} />
          </summary>
          <div class="mt-2 max-h-[24rem] overflow-auto rounded border border-hull-600">
            <table class="data-table">
              <caption class="sr-only">{t(locale, 'characters.levelTable')}</caption>
              <thead><tr><th>Lv</th><th>BaseHp</th><th>HP</th><th>ATK</th><th>DEF</th><th>ReqExp</th><th>ReqGold</th></tr></thead>
              <tbody>
                {#each character.levels as row}
                  <tr class={row.Level === level ? 'bg-brass-500/10' : ''}>
                    <td>{row.Level}</td>
                    <td>{formatNumber(row.BaseHp, locale)}</td>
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
        </details>
      {/if}
    </div>
    {#if character.levels.length}
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-[240px_minmax(0,1fr)]">
        <RangeControl id="hero-level" label={t(locale, 'characters.levelPicker')} min={1} max={maxLevel} bind:value={level} />
        <div class="rounded-md border border-hull-600/60 bg-hull-900/50 p-2.5">
          <StatList items={levelStats} />
          <p class="mt-1.5 text-2xs text-foam-500">
            EXP {formatNumber(selectedLevel?.RequireExp, locale)} · Gold {formatNumber(selectedLevel?.RequireGold, locale)}
          </p>
        </div>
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
    <Provenance entity={character} {locale} />
    {#if story.text}
      <details class="panel-flat p-3" open>
        <summary class="text-xs font-medium text-foam-300">{t(locale, 'characters.storySection')}</summary>
        <div class="prose-data mt-2 max-h-[30rem] overflow-auto whitespace-pre-wrap text-xs leading-5 text-foam-300">{story.text}</div>
      </details>
    {/if}
    {#if baseinfo.text}
      <section class="panel-flat p-3">
        <h3 class="mb-1 font-mono text-2xs font-medium uppercase tracking-wider text-foam-400">{t(locale, 'characters.profile')}</h3>
        <p class="whitespace-pre-wrap text-xs leading-5 text-foam-400">{baseinfo.text}</p>
      </section>
    {/if}
    {#if character.topics.length}
      <section class="panel-flat p-3">
        <h3 class="mb-2 font-mono text-2xs font-medium uppercase tracking-wider text-foam-400">{t(locale, 'characters.crewTopics')}</h3>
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
        <h3 class="mb-1 font-mono text-2xs font-medium uppercase tracking-wider text-foam-400">{t(locale, 'characters.voicesProfile')} · {character.voices.length}</h3>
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
