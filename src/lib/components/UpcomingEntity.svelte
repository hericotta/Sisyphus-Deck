<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { t, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import EntityDetailLayout from './EntityDetailLayout.svelte';
  import ProfileList from './ProfileList.svelte';
  import Icon from './Icon.svelte';

  // Placeholder page for a character or Tidemark that the textmap names but
  // this beta does not ship: only text and portrait from the source, no splash
  // art and no battle data.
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
  </EntityDetailLayout>
</div>
