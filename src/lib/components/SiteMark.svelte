<script lang="ts">
  /**
   * Site mark: a double flame stroke shaped like an S (Sisyphus), with the
   * small star and dots of the game's logo style. Star and dots follow
   * currentColor so they read on both themes.
   */
  let { size = 24, dots = true }: { size?: number; dots?: boolean } = $props();
</script>

<svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" class="shrink-0">
  <path d="M8.5 28.5C14.5 27.6 20.5 24.6 20.5 19.6C20.5 15.6 14.2 14.6 14.2 10.8C14.2 7.4 18 5 23.5 3.8C19.6 6.6 18.6 8.6 18.6 10.9C18.6 14.6 25 15.7 25 20.2C25 25.6 17.5 28.9 8.5 28.5Z" fill="#c41d3b" />
  <path d="M6 25.2C9.6 24.6 13.4 22.9 13.4 20.1C13.4 18 10.6 17.2 10.6 14.9C10.6 13.1 12 11.8 14 11C12.9 12.3 12.6 13.2 12.6 14.4C12.6 16.6 16 17.6 16 20.3C16 23.6 11.6 25.6 6 25.2Z" fill="#e2334f" />
  <path d="M26.6 3.2l.95 1.95 2.15.3-1.55 1.5.37 2.12-1.92-1-1.92 1 .37-2.12-1.55-1.5 2.15-.3z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" />
  <path d="M26.6 5.1l.35.7.78.1-.56.55.13.77-.7-.37-.7.37.13-.77-.56-.55.78-.1z" fill="var(--color-hull-950, #0d0f14)" />
  {#if dots}
    <circle cx="5" cy="9" r="1" fill="none" stroke="currentColor" stroke-width=".8" />
    <circle cx="28" cy="25" r=".9" fill="none" stroke="currentColor" stroke-width=".8" />
  {/if}
</svg>
