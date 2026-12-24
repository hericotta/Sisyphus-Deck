<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { r2Src } from '#lib/assets';
  import ChoiceList from '#lib/components/ChoiceList.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import type { ScriptBlock } from '#lib/server/story';

  // The lines of a script: a turn per run of the same speaker with a bubble for
  // each line, as the game shows one at a time, the player's own lines on the right, what the player may choose to say in the middle, and
  // the scene picture where the background changes.
  type Person = { name: string; iconSrc: string | null; path: string | null; player: boolean };
  let {
    blocks,
    cast,
    locale,
    alternatives = false
  }: { blocks: ScriptBlock[]; cast: Person[]; locale: Locale; /** The choices are options of one another, each followed by its answer. */ alternatives?: boolean } = $props();
  const numberOf = (index: number) => blocks.slice(0, index + 1).filter((block) => block.type === 'choice').length;
</script>

<ol class="script">
  {#each blocks as block, index (index)}
    {#if block.type === 'scene'}
      {@const src = r2Src(block.src)}
      {#if src}
        <li class="script-scene"><img {src} alt="" width="1600" height="675" loading={index === 0 ? 'eager' : 'lazy'} decoding="async" /></li>
      {/if}
    {:else if block.who === null}
      <li class="script-narration">
        {#each block.texts as text, line (line)}<p><RubyText text={text} /></p>{/each}
      </li>
    {:else if block.type === 'choice'}
      <li class="script-choice"><ChoiceList options={block.texts} {locale} label={t(locale, 'story.choice')} who={cast[block.who]} number={alternatives ? numberOf(index) : 0} /></li>
    {:else}
      {@const person = cast[block.who]}
      <li class="script-speech" class:script-player={person.player}>
        <Portrait src={person.iconSrc} size={44} />
        <div class="min-w-0">
          <p class="script-name">
            {#if person.path}<a href={person.path}><RubyText text={person.name} /></a>{:else}<RubyText text={person.name} />{/if}
          </p>
          <div class="script-turn">
            {#each block.texts as text, line (line)}<p class="script-bubble"><RubyText text={text} /></p>{/each}
          </div>
        </div>
      </li>
    {/if}
  {/each}
</ol>

<style>
  .script {
    display: grid;
    gap: 1rem;
  }
  .script > li {
    scroll-margin-top: calc(var(--topbar-height-lg) + 1rem);
  }
  .script > li:not(.script-scene) {
    width: min(100%, 46rem);
    margin-inline: auto;
  }
  .script p {
    white-space: pre-line;
    overflow-wrap: anywhere;
  }

  .script-scene {
    overflow: hidden;
    border: 1px solid color-mix(in oklab, var(--color-hull-600) 60%, transparent);
    border-radius: var(--radius-panel);
    background: var(--color-hull-900);
  }
  .script-scene:not(:first-child) {
    margin-top: 1rem;
  }
  .script-scene img {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 1600 / 675;
    object-fit: cover;
  }

  .script-narration {
    display: grid;
    gap: 0.625rem;
    border-left: 2px solid var(--color-hull-600);
    padding: 0.125rem 0 0.125rem 1rem;
    font-size: var(--script-size, 0.9375rem);
    font-style: italic;
    line-height: 1.7;
    color: var(--color-foam-300);
  }

  .script-speech {
    display: grid;
    grid-template-columns: 2.75rem minmax(0, 1fr);
    gap: 0.75rem;
    padding-right: 1.5rem;
  }
  .script-name {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.25rem;
    font-size: 0.75rem;
    font-weight: 700;
    line-height: 1.25rem;
    color: var(--color-foam-300);
  }
  .script-name a:hover {
    color: var(--color-crimson-300);
  }
  .script-turn {
    display: grid;
    justify-items: start;
    gap: 0.5rem;
  }
  .script-bubble {
    max-width: 100%;
    border: 1px solid color-mix(in oklab, var(--color-hull-600) 60%, transparent);
    border-radius: 0 0.625rem 0.625rem;
    background: color-mix(in oklab, var(--color-hull-850) 80%, transparent);
    padding: 0.625rem 0.875rem;
    font-size: var(--script-size, 0.9375rem);
    line-height: 1.7;
    color: var(--color-foam-100);
  }
  /* Only the first bubble of a turn points at the speaker. */
  .script-speech .script-bubble + .script-bubble {
    border-radius: 0.625rem;
  }

  .script-player {
    grid-template-columns: minmax(0, 1fr) 2.75rem;
    padding-right: 0;
    padding-left: 1.5rem;
  }
  .script-player > :global(.portrait) {
    grid-column: 2;
    grid-row: 1;
  }
  .script-player > div {
    grid-column: 1;
    grid-row: 1;
  }
  .script-player .script-name {
    justify-content: flex-end;
  }
  .script-player .script-turn {
    justify-items: end;
  }
  .script-player .script-bubble {
    border-color: color-mix(in oklab, var(--color-crimson-500) 40%, transparent);
    border-radius: 0.625rem 0 0.625rem 0.625rem;
    background: color-mix(in oklab, var(--color-crimson-500) 10%, var(--color-hull-900));
  }
  .script > li.script-choice {
    width: min(100%, 34rem);
  }
</style>
