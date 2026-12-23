<script lang="ts">
  // Map contour lines behind a header or a card, after the backgrounds of the official site. The
  // shape itself is in ContourShape.svelte; inline, because the security policy allows no picture
  // written into a style sheet.
  let { className = '' }: { className?: string } = $props();
</script>

<svg class="contour-lines {className}" viewBox="0 0 640 320" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
  <use href="#contour-shape" />
</svg>
