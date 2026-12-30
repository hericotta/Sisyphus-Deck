<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { t, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import type { DomainId } from '#lib/domain';
  import EnemySkills from './EnemySkills.svelte';
  import EntityDetailLayout from './EntityDetailLayout.svelte';
  import ProfileList from './ProfileList.svelte';
  import StoryFigure from './StoryFigure.svelte';
  import Icon from './Icon.svelte';

  // Page of a character, Tidemark or enemy that the textmap names but this beta
  // does not ship: the texts and pictures the source has. A character or Tidemark
  // whose skills or effect are written stands with the released ones instead.
  let { entity, locale }: { entity: any; locale: Locale } = $props();
  const KINDS = {
    character: { section: 'characters', domain: 'crew', note: 'upcoming.noteHero', icon: 'users' },
    tidemark: { section: 'tidemarks', domain: 'crew', note: 'upcoming.noteTidemark', icon: 'cards' },
    enemy: { section: 'enemies', domain: 'voyage', note: 'upcoming.noteEnemy', icon: 'monster' }
  } as const satisfies Record<string, { section: string; domain: DomainId; note: string; icon: string }>;
  let kind = $derived(KINDS[entity.kind as keyof typeof KINDS]);
  let isHero = $derived(entity.kind === 'character');
  let sectionTitle = $derived(t(locale, `${kind.section}.title`));
  let figure = $derived(r2Src(entity.assets?.figure?.src) ? entity.assets.figure : null);
  let name = $derived(display(entity.name, locale).text ?? `#${entity.id}`);
  let blocks = $derived(
    [
      { label: t(locale, 'upcoming.description'), text: display(entity.description, locale).text },
      { label: t(locale, 'upcoming.info'), text: display(entity.info, locale).text },
      { label: t(locale, isHero ? 'characters.story' : 'tidemarks.story'), text: display(entity.story, locale).text }
    ].filter((block) => block.text)
  );
</script>

<svelte:head><title>{name} · {sectionTitle}</title></svelte:head>

<div data-upcoming={entity.id}>
  <EntityDetailLayout
    archetype="dossier"
    domain={kind.domain}
    eyebrow={sectionTitle}
    title={name}
    {locale}
    backHref={`/${kind.section}`}
    backLabel={sectionTitle}
    thumb={isHero ? entity.assets?.avatarSrc : entity.assets?.subAvatarSrc}
    thumbIcon={kind.icon}
  >
    {#snippet chips()}
      <span class="chip chip-ember text-2xs">{t(locale, 'upcoming.badge')}</span>
    {/snippet}

    {#snippet heroBody()}
      <p class="flex items-start gap-1.5 rounded-lg border border-hull-600/50 bg-hull-900/60 px-3 py-2 text-xs leading-5 text-foam-300">
        <Icon name="info" size={14} className="mt-0.5 shrink-0 text-brass-400" />
        <RubyText text={t(locale, kind.note)} />
      </p>
    {/snippet}

    {#if figure}
      <figure class="panel mb-4 overflow-hidden p-0" data-figure="characters.fullBody">
        <StoryFigure {figure} title={`${t(locale, 'characters.fullBody')} · ${name}`} className="max-h-[70svh]" />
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
    {#if entity.kind === 'enemy' && entity.skills.length}
      <section class="mt-4">
        <h2 class="section-title mb-2">{t(locale, 'enemies.skills')}</h2>
        <EnemySkills skills={entity.skills} {locale} />
      </section>
    {/if}
  </EntityDetailLayout>
</div>
