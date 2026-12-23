<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { t, tf, type Locale } from '#lib/i18n';
  import Icon from './Icon.svelte';
  import Portrait from './Portrait.svelte';

  // What the player may say, of which only one is said: a slip of numbered stubs with "or"
  // between them, in the middle of the conversation. Lines that are said stay in bubbles.
  let {
    options,
    locale,
    label,
    who = null,
    number = 0,
    replies = []
  }: {
    options: string[];
    locale: Locale;
    label: string;
    /** Who chooses, where the conversation has more than one person on that side. */
    who?: { name: string; iconSrc: string | null } | null;
    /** The number of a single option whose alternatives stand elsewhere, each with its own answer. */
    number?: number;
    /** What each option is answered with. */
    replies?: (string | null)[];
  } = $props();
</script>

<div class="choice">
  <div class="choice-head">
    <span class="choice-label"><RubyText text={label} /></span>
    {#if who}<span class="choice-who"><Portrait src={who.iconSrc} size={20} round /><span class="truncate"><RubyText text={who.name} /></span></span>{/if}
    {#if options.length > 1}<span class="choice-count">{tf(locale, 'story.choiceOf', { count: options.length })}</span>{/if}
  </div>
  <ol>
    {#each options as text, index (index)}
      <li>
        {#if index}<span class="choice-or">{t(locale, 'story.choiceOr')}</span>{/if}
        <span class="choice-option">
          <span class="choice-mark" aria-hidden="true">{#if number || options.length > 1}{(number || 1) + index}{:else}<Icon name="arrow-right" size={14} />{/if}</span>
          <span class="choice-text"><RubyText text={text} /></span>
        </span>
        {#if replies[index]}<span class="choice-reply">→ <RubyText text={replies[index]} /></span>{/if}
      </li>
    {/each}
  </ol>
</div>

<style>
  /* A slip torn off along both long sides. */
  .choice {
    border-block: 1px dashed color-mix(in oklab, var(--color-crimson-500) 60%, transparent);
    background:
      repeating-linear-gradient(-45deg, color-mix(in oklab, var(--color-crimson-500) 7%, transparent) 0 2px, transparent 2px 8px),
      color-mix(in oklab, var(--color-hull-900) 55%, transparent);
    padding: 0.625rem 0.75rem 0.75rem;
  }
  .choice-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.125rem 0.625rem;
    margin-bottom: 0.625rem;
    font-size: 0.75rem;
    line-height: 1.25rem;
    color: var(--color-foam-300);
  }
  .choice-label {
    flex: none;
    background: var(--color-crimson-500);
    clip-path: polygon(0.3125rem 0, 100% 0, calc(100% - 0.3125rem) 100%, 0 100%);
    padding: 0 0.75rem;
    font-size: 0.6875rem;
    font-weight: 700;
    color: #fff;
  }
  .choice-who {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 0.375rem;
    font-weight: 700;
  }
  .choice-count {
    flex: none;
    margin-left: auto;
    font-size: 0.6875rem;
    color: var(--color-foam-400);
  }
  .choice-or {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    padding-block: 0.1875rem;
    font-size: 0.6875rem;
    line-height: 1rem;
    color: var(--color-foam-400);
  }
  .choice-or::before,
  .choice-or::after {
    content: '';
    height: 0;
    flex: 1;
    border-top: 1px solid color-mix(in oklab, var(--color-hull-500) 45%, transparent);
  }
  .choice-option {
    display: flex;
    min-height: 2.5rem;
    align-items: stretch;
    border: 1px solid color-mix(in oklab, var(--color-hull-500) 55%, transparent);
    background: var(--color-hull-850);
  }
  /* The stub of a ticket, as on the lists of scripts. Its width is fixed, for the late font of
     the numerals. */
  .choice-mark {
    position: relative;
    display: grid;
    width: 2.75rem;
    flex: none;
    place-items: center;
    background: color-mix(in oklab, var(--color-crimson-500) 16%, var(--color-hull-800));
    clip-path: polygon(0 0, 100% 0, calc(100% - 0.5rem) 100%, 0 100%);
    mask: radial-gradient(circle 2px at 0 50%, #0000 94%, #000) 0 0 / 100% 7px round;
    padding-right: 0.375rem;
    font: 400 0.8125rem/1 var(--font-num);
    color: var(--color-crimson-300);
  }
  .choice-text {
    min-width: 0;
    flex: 1;
    align-self: center;
    white-space: pre-line;
    overflow-wrap: anywhere;
    padding: 0.4375rem 0.875rem 0.4375rem 0.5rem;
    font-size: var(--script-size, 0.875rem);
    line-height: 1.6;
    color: var(--color-foam-100);
  }
  .choice-reply {
    display: block;
    padding: 0.375rem 0.25rem 0.25rem 3.25rem;
    font-size: 0.8125rem;
    line-height: 1.55;
    color: var(--color-foam-300);
  }
  @media (forced-colors: active) {
    .choice-label {
      border: 1px solid;
      clip-path: none;
    }
  }
</style>
