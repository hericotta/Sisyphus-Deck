<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  /** A post of the ship's feed, laid out like one of a social network: author, text, picture from
      edge to edge, how many comments, and the comments as bubbles. The game's posts have no hour
      and no number of likes. */
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import Icon from './Icon.svelte';
  import Portrait from './Portrait.svelte';

  let { post, locale, link = false }: { post: any; locale: Locale; /** Leads to the post's own page. */ link?: boolean } = $props();

  const nameOf = (hero: any) => display(hero?.name, locale).text ?? '';
  let scene = $derived(r2Src(post.sceneSrc));
  let itemIcon = $derived(r2Src(post.item?.iconSrc));
  let reason = $derived.by(() => {
    if (post.reason === 'level') return tf(locale, 'story.post.level', { level: post.level });
    if (post.reason === 'chapter') return tf(locale, 'story.post.chapter', { chapter: display(post.chapter, locale).text ?? '' });
    return post.reason ? t(locale, `story.post.${post.reason as 'join' | 'birthday'}`) : '';
  });
</script>

<article class="post">
  <header class="post-head">
    <a href={post.hero?.path} class="post-ring" tabindex="-1" aria-hidden="true"><Portrait src={post.hero?.iconSrc} size={42} round /></a>
    <div class="min-w-0 flex-1">
      <p class="truncate text-sm font-bold text-foam-100"><a href={post.hero?.path} class="link-muted"><RubyText text={nameOf(post.hero)} /></a></p>
      <p class="flex flex-wrap items-center gap-x-1.5 text-2xs leading-4 text-foam-400">
        <span><RubyText text={reason} /></span>
        {#if post.private}<span class="flex items-center gap-1"><span aria-hidden="true">·</span><Icon name="lock" size={11} />{t(locale, 'story.post.private')}</span>{/if}
      </p>
    </div>
  </header>
  <p class="post-text"><RubyText text={display(post.text, locale).text} /></p>
  {#if scene}<img class="post-picture" src={scene} alt="" width="1600" height="675" loading="lazy" decoding="async" />{/if}
  {#if post.item}
    <a href={post.item.path} class="post-item">
      <span class="post-item-picture">{#if itemIcon}<img src={itemIcon} alt="" width="32" height="32" loading="lazy" decoding="async" />{:else}<Icon name="image" size={18} />{/if}</span>
      <span class="min-w-0 flex-1"><RubyText text={nameOf(post.item)} /></span>
      <Icon name="chevron-right" size={14} className="shrink-0" />
    </a>
  {/if}
  {#if post.comments.length || link}
    <div class="post-bar">
      {#if post.comments.length}<span class="flex items-center gap-1.5"><Icon name="message" size={14} />{tf(locale, 'story.post.comments', { count: post.comments.length })}</span>{/if}
      {#if link}<a href={post.path} class="post-open">{t(locale, 'story.post.open')}<Icon name="chevron-right" size={12} /></a>{/if}
    </div>
  {/if}
  {#if post.comments.length}
    <ul class="post-comments">
      {#each post.comments as comment, index (index)}
        {@const answered = comment.replyTo ? nameOf(post.comments[comment.replyTo - 1]?.hero) : ''}
        <li class:post-reply={answered}>
          <Portrait src={comment.hero?.iconSrc} size={answered ? 26 : 32} round />
          <p class="post-comment">
            <a href={comment.hero?.path} class="link-muted font-bold text-foam-100"><RubyText text={nameOf(comment.hero)} /></a>
            {#if answered}<span class="text-2xs text-foam-400">{tf(locale, 'story.post.reply', { name: answered })}</span>{/if}
            <span class="block"><RubyText text={display(comment.text, locale).text} /></span>
          </p>
        </li>
      {/each}
    </ul>
  {/if}
</article>

<style>
  .post {
    --pad: 0.875rem;
    min-width: 0;
    overflow: hidden;
    break-inside: avoid;
    border: 1px solid color-mix(in oklab, var(--color-hull-600) 60%, transparent);
    border-radius: var(--radius-panel);
    background: color-mix(in oklab, var(--color-hull-850) 85%, transparent);
  }
  .post-head {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 0.625rem;
    padding: var(--pad) var(--pad) 0;
  }
  /* The red ring around the picture of who posts. */
  .post-ring {
    display: grid;
    flex: none;
    border: 2px solid var(--color-crimson-500);
    border-radius: 50%;
    padding: 2px;
  }
  .post-text {
    white-space: pre-line;
    overflow-wrap: anywhere;
    padding: 0.625rem var(--pad) 0.75rem;
    font-size: 0.9375rem;
    line-height: 1.6;
    color: var(--color-foam-100);
  }
  .post-picture {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 16 / 10;
    object-fit: cover;
    background: var(--color-hull-900);
  }
  /* What the picture shows, where the game names a thing instead of a scene. */
  .post-item {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin: 0 var(--pad) var(--pad);
    border: 1px dashed color-mix(in oklab, var(--color-hull-500) 60%, transparent);
    background: color-mix(in oklab, var(--color-hull-900) 60%, transparent);
    padding: 0.375rem 0.75rem 0.375rem 0.375rem;
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.35;
    color: var(--color-foam-200);
    transition: border-color 150ms;
  }
  .post-item:hover {
    border-color: var(--color-crimson-500);
  }
  .post-item-picture {
    display: grid;
    width: 2.75rem;
    height: 2.75rem;
    flex: none;
    place-items: center;
    background: color-mix(in oklab, var(--color-hull-700) 60%, transparent);
    color: var(--color-foam-400);
  }
  .post-bar {
    display: flex;
    min-height: 2.5rem;
    align-items: center;
    gap: 0.75rem;
    border-top: 1px solid color-mix(in oklab, var(--color-hull-600) 60%, transparent);
    padding: 0 var(--pad);
    font-size: 0.75rem;
    color: var(--color-foam-400);
  }
  .post-open {
    display: inline-flex;
    min-height: 2.5rem;
    align-items: center;
    gap: 0.25rem;
    margin-left: auto;
    font-weight: 600;
    color: var(--color-foam-200);
  }
  .post-open:hover {
    color: var(--color-crimson-300);
  }
  .post-comments {
    display: grid;
    gap: 0.5rem;
    padding: 0 var(--pad) var(--pad);
    font-size: 0.8125rem;
    line-height: 1.5;
    color: var(--color-foam-200);
  }
  .post-comments > li {
    display: flex;
    min-width: 0;
    gap: 0.5rem;
  }
  .post-comment {
    min-width: 0;
    border-radius: 0 0.75rem 0.75rem;
    background: color-mix(in oklab, var(--color-hull-700) 45%, transparent);
    padding: 0.4375rem 0.75rem 0.5rem;
  }
  /* An answer hangs from the comment it answers. */
  .post-comments > .post-reply {
    position: relative;
    margin-left: 2.5rem;
  }
  .post-reply::before {
    content: '';
    position: absolute;
    top: -0.5rem;
    left: -1.5rem;
    width: 1.125rem;
    height: 1.3125rem;
    border: solid color-mix(in oklab, var(--color-hull-500) 60%, transparent);
    border-width: 0 0 2px 2px;
  }
</style>
