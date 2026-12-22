<script lang="ts">
  /** A post of the ship's feed: who wrote it and when it appears, the picture, and the crew's comments. */
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import Icon from './Icon.svelte';
  import Portrait from './Portrait.svelte';

  let { post, locale, link = false, showAuthor = true }: { post: any; locale: Locale; link?: boolean; showAuthor?: boolean } = $props();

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
  <header class="flex min-w-0 items-center gap-2.5">
    {#if showAuthor}<Portrait src={post.hero?.iconSrc} rarity={post.hero?.rareLevel} size={40} />{/if}
    <div class="min-w-0 flex-1">
      {#if showAuthor}<p class="truncate text-sm font-semibold text-foam-100"><a href={post.hero?.path} class="link-muted">{nameOf(post.hero)}</a></p>{/if}
      <p class="flex items-center gap-1.5 text-2xs text-foam-400">
        {#if link}<a href={post.path} class="link-muted">{reason}</a>{:else}{reason}{/if}
        {#if post.private}<span class="chip">{t(locale, 'story.post.private')}</span>{/if}
      </p>
    </div>
  </header>
  <p class="post-text">{display(post.text, locale).text}</p>
  {#if scene}<img class="post-picture" src={scene} alt="" width="1600" height="675" loading="lazy" decoding="async" />{/if}
  {#if post.item}
    <a href={post.item.path} class="chip w-fit hover:border-crimson-500/60">
      {#if itemIcon}<img src={itemIcon} alt="" width="20" height="20" loading="lazy" decoding="async" />{:else}<Icon name="image" size={12} />{/if}{nameOf(post.item)}
    </a>
  {/if}
  {#if post.comments.length}
    <ul class="post-comments">
      {#each post.comments as comment, index (index)}
        {@const answered = comment.replyTo ? nameOf(post.comments[comment.replyTo - 1]?.hero) : ''}
        <li class="flex min-w-0 gap-2">
          <Portrait src={comment.hero?.iconSrc} size={28} round />
          <p class="min-w-0">
            <a href={comment.hero?.path} class="link-muted font-semibold text-foam-100">{nameOf(comment.hero)}</a>
            {#if answered}<span class="text-2xs text-foam-500">{tf(locale, 'story.post.reply', { name: answered })}</span>{/if}
            <span class="block">{display(comment.text, locale).text}</span>
          </p>
        </li>
      {/each}
    </ul>
  {/if}
</article>

<style>
  .post {
    display: grid;
    align-content: start;
    gap: 0.75rem;
    min-width: 0;
    break-inside: avoid;
    border: 1px solid color-mix(in oklab, var(--color-hull-600) 60%, transparent);
    border-radius: var(--radius-panel);
    background: color-mix(in oklab, var(--color-hull-850) 70%, transparent);
    padding: 0.875rem;
  }
  .post-text {
    white-space: pre-line;
    overflow-wrap: anywhere;
    font-size: 0.9375rem;
    line-height: 1.65;
    color: var(--color-foam-100);
  }
  .post-picture {
    width: 100%;
    height: auto;
    aspect-ratio: 16 / 9;
    object-fit: cover;
    border-radius: var(--radius-md);
    background: var(--color-hull-900);
  }
  .post-comments {
    display: grid;
    gap: 0.625rem;
    border-left: 2px solid var(--color-crimson-500);
    background: color-mix(in oklab, var(--color-hull-900) 60%, transparent);
    padding: 0.625rem 0.75rem;
    font-size: 0.8125rem;
    line-height: 1.55;
    color: var(--color-foam-300);
  }
</style>
