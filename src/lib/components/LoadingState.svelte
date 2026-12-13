<script lang="ts">
  let {
    rows = 3,
    label = 'Loading…'
  }: { rows?: number; label?: string } = $props();
</script>

<div class="space-y-2" aria-busy="true" aria-live="polite" aria-label={label}>
  {#each Array.from({ length: rows }) as _, index}
    <div class="panel-flat flex items-center gap-3 p-3" style={`opacity:${1 - index * 0.12}`}>
      <div class="skeleton h-10 w-10 shrink-0"></div>
      <div class="min-w-0 flex-1 space-y-1.5">
        <div class="skeleton h-3 w-1/3"></div>
        <div class="skeleton h-2.5 w-2/3"></div>
      </div>
      <div class="skeleton h-5 w-12"></div>
    </div>
  {/each}
  <span class="sr-only">{label}</span>
</div>
