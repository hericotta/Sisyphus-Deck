<!--
  A text of the page; on Japanese pages with the readings of rare words above them (#lib/ruby),
  and with the star of the game over every ★ (.star in game.css).
  For text between tags only: a title, an attribute or an <option> takes the plain text.
  The <bdi> keeps the pieces together in a flex box; no rule of the site means it, as many mean <span>.
-->
<script lang="ts" module>
  import { getContext, setContext } from 'svelte';

  const KEY = Symbol('ruby');

  /** Called by the root layout: whether the site is in Japanese. A function, as the language can change in place. */
  export function setRuby(on: () => boolean): void {
    setContext(KEY, on);
  }
</script>

<script lang="ts">
  import { rubyParts } from '#lib/ruby';

  /** `readings={false}` for a single line that has no room above it. */
  let { text, readings = true }: { text: string | number | null | undefined; readings?: boolean } = $props();
  const on = getContext<(() => boolean) | undefined>(KEY);
  let parts = $derived(on?.() && readings && text ? rubyParts(String(text)) : null);
  let starred = $derived(!parts && typeof text === 'string' && text.includes('★'));
  /** Text and groups like "5★" in turn; a group does not break at the end of a line. */
  const pieces = (value: string) => value.split(/([\d–]*★+\d*)/);
</script>

{#snippet stars(value: string)}{#each pieces(value) as piece, i}{#if i % 2}<bdi class="stars"
        >{#each piece as sign}{#if sign === '★'}<bdi class="star">★</bdi>{:else}{sign}{/if}{/each}</bdi
      >{:else}{piece}{/if}{/each}{/snippet}

{#if parts}<bdi class="ruby-text"
    >{#each parts as part}{#if part.reading}<ruby>{part.text}<rp>（</rp><rt>{part.reading}</rt><rp>）</rp></ruby>{:else if part.text.includes('★')}{@render stars(part.text)}{:else}{part.text}{/if}{/each}</bdi
  >{:else if starred}<bdi>{@render stars(String(text))}</bdi>{:else}{text}{/if}
