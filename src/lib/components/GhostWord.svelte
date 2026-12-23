<script lang="ts">
  // A huge faint word behind a picture or a title: the first half filled, the second only outlined,
  // as behind the characters of the official site. Decoration: the word is drawn by the style sheet,
  // so it is neither read out, selected nor found by a search in the page.
  let { /** Latin letters only: the numeral font has no others. */ word, caption = '', className = '' }: { word: string; /** Small spaced-out capitals above it. */ caption?: string; className?: string } = $props();
</script>

<span class="ghost-word {className}" style="--len: {Math.max(word.length, 4)}" data-word={word} aria-hidden="true">
  {#if caption}<span class="ghost-word-caption" data-word={caption}></span>{/if}
</span>
