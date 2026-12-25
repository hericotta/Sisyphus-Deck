<script lang="ts">
  // The square logo. Star and bubbles take the colour of the text, so they read on both themes.
  import { MARK } from '#lib/logo';
  let { size }: { size: number } = $props();
</script>

<svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" class="site-mark">
  <path class="logo-flame" d={MARK.flame} />
  <path class="logo-echo" d={MARK.echo} />
  <path d={MARK.star} />
  <path d={MARK.bubbles} />
</svg>
