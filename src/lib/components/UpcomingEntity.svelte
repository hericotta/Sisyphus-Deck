<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { t, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import EntityDetailLayout from './EntityDetailLayout.svelte';
  import ProfileList from './ProfileList.svelte';
  import RangeControl from './RangeControl.svelte';
  import SkillPanel from './SkillPanel.svelte';
  import Icon from './Icon.svelte';

  // Page of a character or Tidemark that the textmap names but this beta does
  // not ship: the texts and pictures the source has, for some with skills,
  // talents or the effect of the Tidemark. No splash art, no stats.
  let { entity, locale }: { entity: any; locale: Locale } = $props();
  let isHero = $derived(entity.kind === 'character');
  let section = $derived(isHero ? 'characters' : 'tidemarks');
  let sectionTitle = $derived(t(locale, isHero ? 'characters.title' : 'tidemarks.title'));
  let figure = $derived(r2Src(entity.assets?.figure?.src) ? entity.assets.figure : null);
  let name = $derived(display(entity.name, locale).text ?? `#${entity.id}`);
  let blocks = $derived(
    [
      { label: t(locale, 'upcoming.description'), text: display(entity.description, locale).text },
      { label: t(locale, 'upcoming.info'), text: display(entity.info, locale).text },
      { label: t(locale, isHero ? 'characters.story' : 'tidemarks.story'), text: display(entity.story, locale).text }
    ].filter((block) => block.text)
  );
  let skills = $derived((entity.skills ?? []).filter((skill: any) => skill.slot !== 'ultimate'));
  let ultimates = $derived((entity.skills ?? []).filter((skill: any) => skill.slot === 'ultimate'));
  let talents = $derived(entity.talents ?? []);
  let effects = $derived(entity.equipDesc ?? []);
  let tier = $state(0);
  let ultimate = $derived(ultimates.find((skill: any) => skill.tier === tier) ?? ultimates[0]);
  let effect = $derived(effects.find((row: any) => row.tier === tier) ?? effects[0]);
</script>

<svelte:head><title>{name} · {sectionTitle}</title></svelte:head>

<div data-upcoming={entity.id}>
  <EntityDetailLayout
    archetype="dossier"
    domain="crew"
    eyebrow={sectionTitle}
    title={name}
    {locale}
    backHref={`/${section}`}
    backLabel={sectionTitle}
    thumb={isHero ? entity.assets?.avatarSrc : entity.assets?.subAvatarSrc}
    thumbIcon={isHero ? 'users' : 'cards'}
  >
    {#snippet chips()}
      <span class="chip chip-ember text-2xs">{t(locale, 'upcoming.badge')}</span>
    {/snippet}

    {#snippet heroBody()}
      <p class="flex items-start gap-1.5 rounded-lg border border-hull-600/50 bg-hull-900/60 px-3 py-2 text-xs leading-5 text-foam-300">
        <Icon name="info" size={14} className="mt-0.5 shrink-0 text-brass-400" />
        <RubyText text={t(locale, isHero ? 'upcoming.noteHero' : 'upcoming.noteTidemark')} />
      </p>
    {/snippet}

    {#if figure}
      <!-- The sheet can hold more than the figure: its left share is shown, stretched back to its true shape. -->
      <figure class="panel mb-4 overflow-hidden p-0" data-figure="characters.fullBody">
        <div class="mx-auto max-h-[70svh] max-w-full overflow-hidden" style:aspect-ratio="{figure.w} / {figure.h}">
          <img src={figure.src} alt={`${t(locale, 'characters.fullBody')} · ${name}`} width={figure.w} height={figure.h} loading="lazy" decoding="async" class="h-full max-w-none" style:width="{100 / figure.share}%" />
        </div>
      </figure>
    {/if}
    {#if blocks.length || entity.profile?.length}
      <div class="panel space-y-5 p-4 sm:p-5">
        {#if entity.profile?.length}
          <section>
            <h2 class="section-title mb-1.5">{t(locale, 'characters.profile')}</h2>
            <div class="max-w-xl"><ProfileList rows={entity.profile} {locale} /></div>
          </section>
        {/if}
        {#each blocks as block (block.label)}
          <section>
            <h2 class="section-title mb-1.5"><RubyText text={block.label} /></h2>
            <p class="whitespace-pre-line text-sm leading-6 text-foam-200"><RubyText text={block.text} /></p>
          </section>
        {/each}
      </div>
    {/if}

    {#if skills.length || ultimate}
      <section class="detail-section" data-upcoming-skills>
        <h2 class="section-title mb-3">{t(locale, 'characters.skills')}</h2>
        <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {#each skills as skill (skill.slot)}
            <SkillPanel {skill} {locale} title={t(locale, skill.slot === 'normal' ? 'characters.normalAttack' : 'characters.skill')} tone={skill.slot === 'normal' ? 'chip' : 'chip-jade'} />
          {/each}
          {#if ultimate}
            <div class="space-y-2 lg:col-span-2">
              <SkillPanel skill={ultimate} {locale} title={t(locale, 'characters.ultimate')} tone="chip-ember" />
              {#if ultimates.length > 1}
                <RangeControl id="upcoming-tier" label={t(locale, 'characters.resonance')} min={0} max={ultimates.length - 1} bind:value={tier} hint={t(locale, 'characters.resonanceDesc')} />
              {/if}
            </div>
          {/if}
        </div>
      </section>
    {/if}

    {#if talents.length}
      <section class="detail-section" data-upcoming-talents>
        <h2 class="section-title mb-3">{t(locale, 'characters.talents')}</h2>
        <ul class="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {#each talents as talent (talent.name.key ?? talent.name)}
            <li class="tile">
              <h3 class="text-sm font-medium text-foam-100"><RubyText text={display(talent.name, locale).text} /></h3>
              <p class="mt-1 text-[0.8125rem] leading-[1.55] text-foam-300"><RubyText text={display(talent.description, locale).text} /></p>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if effect}
      <section class="detail-section" data-upcoming-effect>
        <h2 class="section-title mb-2">{t(locale, 'tidemarks.equipEffect')}</h2>
        <p class="mb-2 text-xs text-foam-500"><RubyText text={t(locale, 'tidemarks.equipEffectDesc')} /></p>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-[240px_minmax(0,1fr)]">
          <RangeControl id="upcoming-tier" label={t(locale, 'tidemarks.equipEffect')} min={0} max={effects.length - 1} bind:value={tier} />
          <p class="rounded-md border border-hull-600/60 bg-hull-900/50 p-3 text-sm leading-6 text-foam-200"><RubyText text={display(effect.value, locale).text} /></p>
        </div>
      </section>
    {/if}
  </EntityDetailLayout>
</div>
