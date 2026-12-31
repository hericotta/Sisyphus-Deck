<script lang="ts">
  import { untrack } from 'svelte';
  import { beforeNavigate, preloadData } from '$app/navigation';
  import { page } from '$app/state';
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, opening, storyKindLabel } from '#lib/format';
  import { BGM_TRACKS, bgm } from '#lib/bgm.svelte';
  import { r2Src } from '#lib/assets';
  import { reading } from '#lib/reading.svelte';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import JsonLd from '#lib/components/JsonLd.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import PostCard from '#lib/components/PostCard.svelte';
  import ScriptLinks from '#lib/components/ScriptLinks.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import ScriptView from './ScriptView.svelte';
  import TextSize from './TextSize.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let entry = $derived(data.entry);
  let script = $derived(entry.script);
  let group = $derived(data.group);
  let title = $derived(display(entry.titleValue, locale));
  let body = $derived(display(entry.textValue, locale));
  let author = $derived(data.post ? (display(data.post.hero?.name, locale).text ?? '') : '');
  // A post has no title of its own.
  let heading = $derived(data.post ? tf(locale, 'story.postBy', { name: author }) : (title.text ?? storyKindLabel(locale, entry.kind)));

  // The player's reply is both title and text: show it once.
  let bodyText = $derived(body.text === title.text ? null : body.text);
  let audio = $derived(r2Src(entry.audioSrc));
  let hasText = $derived(Boolean(bodyText || audio));

  let part = $derived.by(() => {
    if (script && (group.kind === 'main' || group.kind === 'arc')) return t(locale, `story.part.${script.part as 'before' | 'after' | 'story'}`);
    // The posts of a character are told apart by how they begin.
    if (data.post) return opening(body.text ?? '', locale);
    // Every character has a "Greeting": say whose it is.
    return !script && entry.heroes.length === 1 ? (display(entry.heroes[0].name, locale).text ?? '') : '';
  });
  /** What the list beside the script is called. */
  let listTitle = $derived.by(() => {
    switch (group?.kind) {
      case 'main': return t(locale, 'story.inChapter');
      case 'character': return t(locale, 'story.characterStories');
      case 'event': return t(locale, `story.event.${group.event as 'spring'}`);
      case 'arc': return t(locale, 'story.arc');
      default: return t(locale, 'story.unused');
    }
  });
  let eyebrow = $derived.by(() => {
    if (data.chapter) return display(data.chapter.number, locale).text ?? '';
    if (!group || script.part === 'chat') return storyKindLabel(locale, entry.kind);
    if (group.chapter) return [display(group.chapter.number, locale).text, display(group.chapter.title, locale).text].filter(Boolean).join(' · ');
    if (group.arc) return `${t(locale, 'story.arc')} · ${tf(locale, 'story.arcPart', { part: group.arc })}`;
    return listTitle;
  });

  // Somebody whose name the script hides is listed only while no name goes with that portrait.
  let people = $derived.by(() => {
    const named = new Set(entry.cast.filter((person: any) => !person.hidden).map((person: any) => person.iconSrc));
    const seen = new Set<string | null>();
    return entry.cast.filter(({ hidden, iconSrc }: any) => {
      if (!hidden) return true;
      if ((iconSrc && named.has(iconSrc)) || seen.has(iconSrc)) return false;
      seen.add(iconSrc);
      return true;
    });
  });

  // The script's own music plays through the site player while the page is open.
  let track = $derived(BGM_TRACKS.find((item) => item.src === script?.bgmSrc) ?? null);
  $effect(() => {
    bgm.pageTrackId = track?.id ?? null;
    return () => (bgm.pageTrackId = null);
  });

  // A script counts as read once its last line has been on screen. One left halfway keeps
  // the place: the next visit offers to go on from there.
  let lines = $state<HTMLElement | null>(null);
  let ending = $state<HTMLElement | null>(null);
  let resumeAt = $state(0);
  /** The part that is already here; its link then need not ask for it on hover or touch. */
  let fetched = $state('');
  const blocksOf = () => [...(lines?.querySelectorAll('.script > li') ?? [])];
  /** Below the top bar. */
  const READING_LINE = 96;
  function keepPlace() {
    const path = page.url.pathname;
    if (!group || !lines) return;
    const at = blocksOf().findIndex((block) => block.getBoundingClientRect().bottom > READING_LINE);
    reading.leave(path, reading.read.has(path) ? 0 : Math.max(at, 0));
  }
  beforeNavigate(keepPlace);
  function resume() {
    blocksOf()[resumeAt]?.scrollIntoView({ block: 'start' });
    resumeAt = 0;
  }
  $effect(() => {
    const path = page.url.pathname;
    if (!group || !ending) return;
    resumeAt = untrack(() => reading.open(path));
    const next = group.next?.path;
    const observer = new IntersectionObserver(([seen]) => {
      if (!seen.isIntersecting) return;
      reading.finish(path);
      // Most readers go on from here: the next part is fetched while the last lines are read.
      if (next && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) preloadData(next).then(() => (fetched = next), () => {});
    });
    observer.observe(ending);
    return () => observer.disconnect();
  });
</script>

<!-- A phone may drop the page without leaving it. -->
<svelte:document onvisibilitychange={() => document.visibilityState === 'hidden' && keepPlace()} />

<svelte:head>
  <title>{[heading, part, t(locale, 'story.title')].filter(Boolean).join(' · ')}</title>
</svelte:head>

<JsonLd
  data={{
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: heading,
    description: body.text?.replace(/\s+/g, ' ').trim().slice(0, 240) || undefined,
    genre: storyKindLabel(locale, entry.kind),
    image: r2Src(entry.bgSrc) ?? undefined,
    ...(audio ? { audio: { '@type': 'AudioObject', contentUrl: audio } } : {}),
    url: page.url.origin + page.url.pathname
  }}
/>

{#snippet chips()}
  {#if script?.stage}
    <a href={script.stage.path} class="chip stage-stub">{script.stage.index}</a>
    <span class="chip"><RubyText text={part} /></span>
  {:else if script?.arc}
    <span class="chip chip-gold"><RubyText text={script.arc} /></span>
    <span class="chip"><RubyText text={part} /></span>
  {:else if group.hero}
    <a href={group.hero.path} class="portrait-chip"><Portrait src={group.hero.iconSrc} size={24} /><RubyText text={display(group.hero.name, locale).text} /></a>
    <span class="chip">{tf(locale, 'story.level', { level: script.level })}</span>
  {/if}
  <span class="chip">{tf(locale, 'story.lineCount', { count: entry.lineCount })}</span>
  {#if track}
    <button type="button" class="chip script-music" aria-pressed={bgm.pageMusic} onclick={() => (bgm.pageMusic = !bgm.pageMusic)}>
      <Icon name={bgm.pageMusic ? 'stop' : 'music'} size={12} />{t(locale, 'story.music')}
    </button>
  {/if}
{/snippet}

{#snippet aside()}
  {#if people.length}
    <section class="panel p-4">
      <h2 class="section-title mb-3">{t(locale, 'story.cast')}</h2>
      <ul class="grid gap-2">
        {#each people as person, index (index)}
          <li class="flex min-w-0 items-center gap-2.5 text-sm">
            <Portrait src={person.iconSrc} size={36} />
            {#if person.path}<a href={person.path} class="link-muted truncate font-medium"><RubyText text={person.name} /></a>
            {:else}<span class="truncate text-foam-300"><RubyText text={person.name} /></span>{/if}
          </li>
        {/each}
      </ul>
    </section>
  {/if}
  {#if group.scripts.length > 1}
    <section class="panel p-4">
      <h2 class="section-title mb-3">
        <RubyText text={listTitle} />
      </h2>
      <ScriptLinks scripts={group.scripts} {locale} current={page.url.pathname} />
    </section>
  {/if}
{/snippet}

<EntityDetailLayout
  archetype="document"
  domain="comms"
  {eyebrow}
  backHref="/story"
  backLabel={t(locale, 'story.title')}
  art={group ? group.chapter?.artSrc : entry.bgSrc}
  place={group?.place}
  title={heading}
  {locale}
  chips={script ? chips : undefined}
  aside={script ? aside : undefined}
>
  {#if data.post}
    <div class="max-w-2xl"><PostCard post={data.post} {locale} /></div>
    {#if data.otherPosts.length}
      <section>
        <h2 class="section-title mb-3">{tf(locale, 'story.postMore', { name: author })}</h2>
        <div class="post-feed">{#each data.otherPosts as post (post.path)}<PostCard {post} {locale} link />{/each}</div>
      </section>
    {/if}
  {:else if hasText}
    <section class="surface-light rounded-md border p-5">
      {#if bodyText}
        <h2 class="section-title mb-3"><RubyText text={t(locale, script || data.chapter ? 'story.summary' : 'common.description')} /></h2>
        <div class="story-body"><RubyText text={bodyText} /></div>
      {/if}
      {#if audio}
        <audio class="w-full max-w-md {bodyText ? 'mt-4' : ''}" controls preload="none" src={audio} aria-label={t(locale, 'characters.voicePlay')}></audio>
        <p class="surface-muted mt-1 text-2xs">{t(locale, 'characters.voiceAudioNote')}</p>
      {/if}
    </section>
  {/if}

  {#if entry.blocks.length}
    <section class="script-lines" bind:this={lines}>
      <div class="script-progress" aria-hidden="true"></div>
      <div class="mb-4 flex items-center justify-between gap-3">
        <h2 class="section-title">{t(locale, 'story.lines')}</h2>
        <span class="flex items-center gap-2">
          {#if resumeAt}<button type="button" class="btn btn-ghost h-9 text-xs" onclick={resume}><Icon name="arrow-right" size={14} className="rotate-90" />{t(locale, 'story.resume')}</button>{/if}
          <TextSize {locale} />
        </span>
      </div>
      <ScriptView blocks={entry.blocks} cast={entry.cast} {locale} />
      <div bind:this={ending} class="h-px"></div>
    </section>
  {/if}

  {#if entry.aside.length}
    <section>
      <h2 class="section-title mb-4"><RubyText text={script?.hours ? tf(locale, 'story.otherOpening', script.hours) : t(locale, 'story.cutIn')} /></h2>
      <ScriptView blocks={entry.aside} cast={entry.cast} {locale} alternatives={!script?.hours} />
    </section>
  {/if}

  {#if data.chapter}
    <section>
      <h2 class="section-title mb-3">{t(locale, 'story.inChapter')}</h2>
      <ScriptLinks scripts={data.chapter.scripts} {locale} columns />
    </section>
  {/if}

  {#if entry.heroes.length && !data.post}
    <section>
      <h2 class="section-title mb-2">{t(locale, 'story.heroes')}</h2>
      <div class="flex flex-wrap gap-2">
        {#each entry.heroes as hero (hero.id)}
          <a href={hero.path} class="portrait-chip"><Portrait src={hero.iconSrc} size={32} /><RubyText text={display(hero.name, locale).text} /></a>
        {/each}
      </div>
    </section>
  {/if}

  {#if group?.previous || group?.next}
    <nav class="grid gap-2 border-t border-hull-600/60 pt-4 sm:grid-cols-2" aria-label={t(locale, 'story.title')}>
      <!-- A new link for each part: one used again would have the touch that opened this part fetch the one after it. -->
      {#each [{ item: group.previous, rel: 'prev', key: 'story.previous' }, { item: group.next, rel: 'next', key: 'story.next' }] as const as step (step.rel + step.item?.path)}
        {#if step.item}
          <a href={step.item.path} rel={step.rel} data-sveltekit-preload-data={step.item.path === fetched ? 'false' : undefined} class="panel-flat link-tile {step.rel === 'next' ? 'flex-row-reverse text-right sm:col-start-2' : ''}">
            <Icon name={step.rel === 'next' ? 'arrow-right' : 'arrow-left'} size={16} className="shrink-0 text-crimson-300" />
            <span class="min-w-0 flex-1">
              <span class="block text-2xs text-foam-500"><RubyText text={(step.rel === 'next' && display(script?.action, locale).text) || t(locale, step.key)} />{step.item.stageIndex ? ` · ${step.item.stageIndex}` : ''}</span>
              <span class="link-tile-title"><RubyText text={display(step.item.title, locale).text} /></span>
            </span>
          </a>
        {/if}
      {/each}
    </nav>
  {/if}

  {#if !data.post && !hasText && !entry.blocks.length && !data.chapter}
    <EmptyState icon="notebook" />
  {/if}
</EntityDetailLayout>

<style>
  /* How far the lines have been scrolled, under the top bar; browsers without scroll
     timelines leave it out. */
  .script-progress {
    display: none;
  }
  @supports (animation-timeline: view()) {
    .script-lines {
      view-timeline: --script-lines block;
    }
    .script-progress {
      display: block;
      position: sticky;
      top: var(--topbar-height);
      z-index: 10;
      height: 3px;
      margin-bottom: -3px;
      background: var(--color-crimson-500);
      transform-origin: 0 50%;
      animation: script-progress linear both;
      animation-timeline: --script-lines;
      animation-range: contain;
    }
  }
  @media (min-width: 64rem) {
    .script-progress {
      top: var(--topbar-height-lg);
    }
  }
  @keyframes script-progress {
    from {
      transform: scaleX(0);
    }
  }
  .script-music {
    cursor: pointer;
  }
  .script-music:hover {
    border-color: var(--color-crimson-500);
  }
  .script-music[aria-pressed='true'] {
    border-color: var(--color-crimson-500);
    background: var(--color-crimson-500);
    color: #fff;
  }
</style>
