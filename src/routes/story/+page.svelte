<script lang="ts">
  import { page } from '$app/state';
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber, storyKindLabel } from '#lib/format';
  import { buildQuery } from '#lib/pagination';
  import { r2Src } from '#lib/assets';
  import { nextToRead, reading } from '#lib/reading.svelte';
  import ClampText from '#lib/components/ClampText.svelte';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import NoMatch from '#lib/components/NoMatch.svelte';
  import EntityGrid from '#lib/components/EntityGrid.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import LinkTile from '#lib/components/LinkTile.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import PostCard from '#lib/components/PostCard.svelte';
  import ReadingBar from '#lib/components/ReadingBar.svelte';
  import ScriptLinks from '#lib/components/ScriptLinks.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let contents = $derived(data.contents);
  let list = $derived(data.list);

  // Scripts and chapters have their own place in the table of contents.
  let groups = $derived(data.kinds.filter((kind: any) => kind.value !== 'avg' && kind.value !== 'chapter'));
  const GROUP_ICON: Record<string, string> = {
    'crew-topic': 'users',
    hobby: 'heart',
    letter: 'mail',
    moment: 'image',
    voice: 'speaker',
    'npc-voice': 'speaker'
  };

  let scripts = $derived(contents ? [...[...contents.chapters, ...contents.characters, ...contents.events, ...contents.arcs].flatMap((group: any) => group.scripts), ...contents.unused] : []);
  const count = (scripts: { scripts: unknown[] }[]) => scripts.reduce((sum, group) => sum + group.scripts.length, 0);
  let sections = $derived(
    contents
      ? [
          { id: 'main', label: t(locale, 'story.main'), count: count(contents.chapters) },
          { id: 'characters', label: t(locale, 'story.characterStories'), count: count(contents.characters) },
          ...contents.events.map((event: any) => ({ id: event.id, label: t(locale, `story.event.${event.id as 'spring'}`), count: event.scripts.length })),
          { id: 'arc', label: t(locale, 'story.arc'), count: count(contents.arcs) },
          { id: 'more', label: t(locale, 'story.more') },
          { id: 'unused', label: t(locale, 'story.unused'), count: contents.unused.length }
        ]
      : []
  );

  const readIn = (scripts: { path: string }[]) => scripts.filter((script) => reading.read.has(script.path)).length;

  // The chapter to go on with is open; until something is read, the first.
  let nextUp = $derived(nextToRead(scripts.map((script: any) => script.path), reading.read, reading.last));
  let openChapter = $derived((contents?.chapters.find((chapter: any) => chapter.scripts.some((script: any) => script.path === nextUp)) ?? contents?.chapters[0])?.id);

  function tabHref(kind: string | null): string {
    return `${page.url.pathname}${buildQuery(page.url, { kind, page: null })}`;
  }
</script>

<svelte:head><title>{t(locale, 'story.title')} · {t(locale, 'site.title')}</title></svelte:head>

{#snippet scriptFold(scripts: any[], open: boolean)}
  <details class="fold script-fold" {open}>
    <summary class="cursor-pointer text-xs tabular-nums text-foam-300">
      <RubyText text={tf(locale, 'story.readCount', { n: readIn(scripts), total: scripts.length })} />
      <!-- the ring of "done": a picture of what the count says -->
      {#if readIn(scripts) === scripts.length}<input type="checkbox" class="check-box check-done pointer-events-none size-3.5 disabled:opacity-100" checked disabled aria-hidden="true" />{/if}
    </summary>
    <div class="mt-1.5"><ScriptLinks {scripts} {locale} hideRead={reading.hideRead} columns /></div>
  </details>
{/snippet}

{#snippet tabs()}
  <a href="/story" class="tab-link" aria-current={contents ? 'page' : undefined}>{t(locale, 'story.title')}</a>
  {#each groups as kind (kind.value)}
    <a href={tabHref(kind.value)} class="tab-link" aria-current={data.filters.kind === kind.value ? 'page' : undefined}>
      <RubyText text={storyKindLabel(locale, kind.value)} />
    </a>
  {/each}
{/snippet}

<PageHeader
  domain="comms"
  microLabel={t(locale, 'domain.comms.micro')}
  title={t(locale, 'story.title')}
  description={t(locale, 'story.desc')}
  {tabs}
/>

<FilterBar
  {locale}
  collapsible={Boolean(list)}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/story"
>
  <label class="min-w-[min(13.75rem,100%)] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'story.search')} />
  </label>
  {#if list}
    <fieldset class="chip-group">
      <legend>{t(locale, 'story.kind')}</legend>
      <div class="chip-row">
        <label class="chip-option"><input type="radio" name="kind" value="" checked={!data.filters.kind} /><span>{t(locale, 'common.all')}</span></label>
        {#each data.kinds as kind (kind.value)}
          <label class="chip-option"><input type="radio" name="kind" value={kind.value} checked={kind.value === data.filters.kind} /><span><RubyText text={storyKindLabel(locale, kind.value)} /> ({kind.count})</span></label>
        {/each}
      </div>
    </fieldset>
    <fieldset class="chip-group">
      <legend>{t(locale, 'common.sort')}</legend>
      <div class="chip-row">
        <label class="chip-option"><input type="radio" name="sort" value="id" checked={data.filters.sort === 'id'} /><span>{t(locale, 'common.defaultOrder')}</span></label>
        <label class="chip-option"><input type="radio" name="sort" value="title" checked={data.filters.sort === 'title'} /><span>{t(locale, 'common.name')}</span></label>
        <label class="chip-option"><input type="radio" name="sort" value="kind" checked={data.filters.sort === 'kind'} /><span>{t(locale, 'story.kind')}</span></label>
      </div>
    </fieldset>
  {/if}
</FilterBar>

{#if contents}
  <SectionNav items={sections} label={t(locale, 'detail.sections')} paged />
  <ReadingBar {scripts} {locale} />

  <div class="parts">
  <section id="main" class="anchor-target mt-4 space-y-4">
    <h2 class="section-title">{t(locale, 'story.main')}</h2>
    <div class="chapters">
    {#each contents.chapters as chapter (chapter.id)}
      {@const summary = display(chapter.summary, locale).text}
      <article>
        <div class="page-head">
          {#if r2Src(chapter.artSrc)}<img class="page-head-art" src={r2Src(chapter.artSrc)} alt="" width="1600" height="675" loading="lazy" decoding="async" />{/if}
          <ContourLines className="page-head-contour" />
          <div class="page-head-copy">
            <div class="mb-2 flex items-center gap-2">
              {#if r2Src(chapter.iconSrc)}<span class="glyph-plate size-9"><img src={chapter.iconSrc} alt="" width="28" height="28" loading="lazy" decoding="async" class="size-7 object-contain" /></span>{/if}
              <p class="tape-label"><RubyText text={display(chapter.number, locale).text} /></p>
            </div>
            <h3 class="font-display text-lg leading-tight text-foam-100 sm:text-xl"><a href={chapter.path} class="link-muted"><RubyText text={display(chapter.title, locale).text} /></a></h3>
            {#if summary}<ClampText text={summary} lines={3} {locale} class="mt-1.5 text-sm leading-5 text-foam-300" />{/if}
          </div>
        </div>
        {@render scriptFold(chapter.scripts, chapter.id === openChapter)}
      </article>
    {/each}
    </div>
  </section>

  <section id="characters" class="anchor-target mt-8">
    <h2 class="section-title mb-3">{t(locale, 'story.characterStories')}</h2>
    <EntityGrid>
      {#each contents.characters.filter((group: any) => !reading.hideRead || readIn(group.scripts) < group.scripts.length) as group (group.hero.id)}
        <article class="panel-flat flex min-w-0 items-center gap-3 p-2.5">
          <Portrait src={group.hero.iconSrc} rarity={group.hero.rareLevel} size={56} />
          <div class="min-w-0 flex-1">
            <h3 class="truncate text-sm font-medium text-foam-100"><a href={group.hero.path} class="link-muted"><RubyText text={display(group.hero.name, locale).text} /></a></h3>
            <div class="mt-1.5 flex flex-wrap gap-1.5">
              {#each group.scripts as script (script.path)}
                <a href={script.path} class="chip relative min-h-8 px-3 transition-colors hover:border-crimson-500 hover:text-crimson-300">
                  {tf(locale, 'story.level', { level: script.level })}<span class="sr-only"> · <RubyText text={display(script.title, locale).text} /></span>
                  {#if reading.read.has(script.path)}<span class="absolute -right-1 -top-1 rounded-full bg-hull-900 p-px text-jade-400"><Icon name="check" size={11} /><span class="sr-only">{t(locale, 'story.read')}</span></span>{/if}
                </a>
              {/each}
            </div>
          </div>
        </article>
      {/each}
    </EntityGrid>
  </section>

  {#each contents.events as event (event.id)}
    <section id={event.id} class="anchor-target mt-8">
      <h2 class="section-title mb-3"><RubyText text={t(locale, `story.event.${event.id as 'spring'}`)} /></h2>
      <ScriptLinks scripts={event.scripts} {locale} hideRead={reading.hideRead} columns />
    </section>
  {/each}

  <section id="arc" class="anchor-target mt-8">
    <h2 class="section-title">{t(locale, 'story.arc')}</h2>
    <p class="mb-3 mt-1 max-w-3xl text-sm leading-5 text-foam-400"><RubyText text={t(locale, 'story.arcNote')} /></p>
    {#each contents.arcs as group, index (group.part)}
      <h3 class="sub-head mb-2 mt-4">{tf(locale, 'story.arcPart', { part: group.part })}</h3>
      {@render scriptFold(group.scripts, index === 0)}
    {/each}
  </section>

  <section id="more" class="anchor-target mt-8">
    <h2 class="section-title mb-3">{t(locale, 'story.more')}</h2>
    <EntityGrid>
      {#each groups as kind (kind.value)}
        <LinkTile href={tabHref(kind.value)} title={storyKindLabel(locale, kind.value)} icon={GROUP_ICON[kind.value] ?? 'notebook'} amount={formatNumber(kind.count, locale)} />
      {/each}
    </EntityGrid>
  </section>

  <section id="unused" class="anchor-target mt-8">
    <h2 class="section-title">{t(locale, 'story.unused')}</h2>
    <p class="mb-3 mt-1 max-w-3xl text-sm leading-5 text-foam-400">{t(locale, 'story.unusedNote')}</p>
    <ScriptLinks scripts={contents.unused} {locale} hideRead={reading.hideRead} columns />
  </section>
  </div>
{:else if list.items.length}
  <div class={list.items.every((entry: any) => entry.post) ? 'post-feed' : 'grid gap-2 md:grid-cols-2'}>
    {#each list.items as entry (entry.path)}
      {#if entry.post}<PostCard post={entry.post} {locale} link />{:else}
      <a href={entry.path} class="transmission group block">
        <div class="flex min-h-7 items-center gap-2">
          <span class="chip chip-ember shrink-0"><RubyText text={storyKindLabel(locale, entry.kind)} /></span>
          {#each entry.heroes as hero (hero.id)}<Portrait src={hero.iconSrc} size={28} round />{/each}
          <span class="truncate text-2xs text-foam-500"><RubyText text={entry.heroes.map((hero: any) => display(hero.name, locale).text).filter(Boolean).join(', ')} /></span>
        </div>
        <p class="mt-1.5 line-clamp-2 text-sm font-medium text-foam-100 transition-colors group-hover:text-crimson-300">
          <RubyText text={display(entry.title, locale).text || storyKindLabel(locale, entry.kind)} />
        </p>
        {#if entry.preview}<p class="mt-1 line-clamp-4 text-xs leading-5 text-foam-400 sm:line-clamp-2"><RubyText text={entry.preview} /></p>{/if}
      </a>
      {/if}
    {/each}
  </div>
  <Pagination page={list.page} totalPages={list.totalPages} baseUrl={list.baseUrl} {locale} />
{:else}
  <NoMatch {locale} icon="notebook" query={data.filters.q} resetHref="/story" />
{/if}

<style>
  .chapters {
    display: grid;
    gap: 0.5rem 1rem;
  }
  .chapters > article {
    display: grid;
    min-width: 0;
    gap: inherit;
    align-content: start;
  }
  .chapters > article + article {
    margin-top: 0.5rem;
  }
  /* Two chapters side by side, their heads equally high. The scripts of an open one go across
     both columns, unless its neighbour is open too. */
  @media (width >= 64rem) {
    .chapters {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .chapters > article {
      grid-row: span 2;
      grid-template-rows: subgrid;
    }
    .chapters > article:nth-child(2) {
      margin-top: 0;
    }
    .chapters .page-head {
      align-items: flex-start;
    }
    /* Above the empty box of the neighbour, which would take the clicks. */
    .chapters > article > .script-fold > div {
      position: relative;
      z-index: 1;
    }
    .chapters > article:nth-child(odd):not(:has(+ article > .script-fold[open])) > .script-fold > div {
      width: calc(200% + 1rem);
    }
    .chapters > article:not(:has(> .script-fold[open])) + article:nth-child(even) > .script-fold > div {
      width: calc(200% + 1rem);
      margin-left: calc(-100% - 1rem);
    }
  }
</style>
