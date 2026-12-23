<!--
  A text of the page; on Japanese pages with the readings of rare words above them (#lib/ruby).
  For text between tags only: a title, an attribute or an <option> takes the plain text.
  The <bdi> keeps the pieces together in a flex box; no rule of the site means it, as many mean <span>.
-->
<script lang="ts" module>
  import { getContext, setContext } from 'svelte';

  const KEY = Symbol('ruby');

  /** Called by the root layout: whether this visitor reads Japanese. Changing the language reloads the page. */
  export function setRuby(on: boolean): void {
    setContext(KEY, on);
  }
</script>

<script lang="ts">
  import { rubyParts } from '#lib/ruby';

  let { text }: { text: string | number | null | undefined } = $props();
  const on = getContext<boolean>(KEY);
  let parts = $derived(on && text ? rubyParts(String(text)) : null);
</script>

{#if parts}<bdi class="ruby-text"
    >{#each parts as part}{#if part.reading}<ruby>{part.text}<rp>（</rp><rt>{part.reading}</rt><rp>）</rp></ruby>{:else}{part.text}{/if}{/each}</bdi
  >{:else}{text}{/if}
