<script lang="ts">
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import { display, storyKindLabel } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import JsonLd from '#lib/components/JsonLd.svelte';
  import { r2Src } from '#lib/assets';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let entry = $derived(data.entry);
  let title = $derived(display(entry.titleValue, locale));
  let body = $derived(display(entry.textValue, locale));

  // The player's reply is both title and text: show it once.
  let bodyText = $derived(body.text === title.text ? null : body.text);
  let hasText = $derived(Boolean(bodyText || entry.audioSrc));
  let tabs = $derived(
    [
      { id: 'text', label: t(locale, 'detail.tab.story'), show: hasText },
      { id: 'lines', label: t(locale, 'story.lines'), count: entry.lines.length, show: entry.lines.length },
      { id: 'heroes', label: t(locale, 'story.heroes'), count: entry.heroes.length, show: entry.heroes.length }
    ].filter((tab) => tab.show)
  );
  const heroFor = (line: any) => entry.heroes.find((hero: any) => hero.id === line.heroId) ?? null;
</script>

<svelte:head><title>{title.text ?? storyKindLabel(locale, entry.kind)} · {t(locale, 'story.title')}</title></svelte:head>

<JsonLd
  data={{
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: title.text ?? storyKindLabel(locale, entry.kind),
    description: body.text?.replace(/\s+/g, ' ').trim().slice(0, 240) || undefined,
    genre: storyKindLabel(locale, entry.kind),
    image: r2Src(entry.bgSrc) ?? undefined,
    ...(r2Src(entry.audioSrc)
      ? { audio: { '@type': 'AudioObject', contentUrl: r2Src(entry.audioSrc) } }
      : {}),
    url: page.url.origin + page.url.pathname
  }}
/>

<EntityDetailLayout
  archetype="document"
  domain="comms"
  eyebrow={storyKindLabel(locale, entry.kind)}
  art={entry.bgSrc}
  title={title.text ?? storyKindLabel(locale, entry.kind)}
  {locale}
  tabs={tabs.length > 1 ? tabs : []}
>
  {#if hasText}
    <section id="text" class="detail-section">
      <div class="surface-light rounded-md border p-5">
        {#if bodyText}
          <h2 class="section-title mb-3">{t(locale, 'common.description')}</h2>
          <div class="story-body">{bodyText}</div>
        {/if}
        {#if r2Src(entry.audioSrc)}
          <audio class="w-full max-w-md {bodyText ? 'mt-4' : ''}" controls preload="none" src={r2Src(entry.audioSrc)} aria-label={t(locale, 'characters.voicePlay')}></audio>
          <p class="surface-muted mt-1 text-2xs">{t(locale, 'characters.voiceAudioNote')}</p>
        {/if}
      </div>
    </section>
  {/if}

  {#if entry.lines.length}
    <section id="lines" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'story.lines')}</h2>
      <ol class="space-y-2">
        {#each entry.lines as line, index (index)}
          {@const hero = heroFor(line)}
          <li class="panel-flat flex gap-3 p-3">
            {#if hero}<a href={hero.path} tabindex="-1" aria-hidden="true"><Portrait src={hero.iconSrc} size={44} /></a>{/if}
            <div class="min-w-0 flex-1">
              {#if hero}
                <a href={hero.path} class="link-muted text-2xs font-semibold">{display(hero.name, locale).text}</a>
              {:else if line.label}
                <span class="text-2xs font-semibold text-foam-400">{display(line.label, locale).text}</span>
              {/if}
              <p class="whitespace-pre-line break-words text-sm leading-6 text-foam-200">{display(line.text, locale).text ?? '—'}</p>
            </div>
          </li>
        {/each}
      </ol>
    </section>
  {/if}

  {#if entry.heroes.length}
    <section id="heroes" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'story.heroes')}</h2>
      <div class="flex flex-wrap gap-2">
        {#each entry.heroes as hero (hero.id)}
          <a href={hero.path} class="portrait-chip"><Portrait src={hero.iconSrc} size={32} />{display(hero.name, locale).text}</a>
        {/each}
      </div>
    </section>
  {/if}

  {#if !hasText && !entry.lines.length}
    <EmptyState icon="scroll" />
  {/if}
</EntityDetailLayout>
