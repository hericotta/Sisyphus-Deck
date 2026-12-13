<script lang="ts">
  let {
    label,
    min = 1,
    max = 1,
    step = 1,
    value = $bindable(1),
    hint = '',
    id = 'range-control'
  }: {
    label: string;
    min?: number;
    max?: number;
    step?: number;
    value?: number;
    hint?: string;
    id?: string;
  } = $props();
</script>

<div class="rounded-md border border-hull-600/60 bg-hull-850/60 p-2.5">
  <div class="flex items-center justify-between gap-2">
    <label class="font-mono text-2xs font-semibold uppercase tracking-wider text-foam-400" for={id}>{label}</label>
    <output for={id} class="chip chip-gold font-mono text-[10px]">{value}</output>
  </div>
  <input
    {id}
    class="mt-2 h-6 w-full cursor-pointer accent-brass-500"
    type="range"
    {min}
    {max}
    {step}
    aria-valuetext={String(value)}
    bind:value
  />
  <div class="mt-1 flex justify-between text-[9px] text-foam-500">
    <span>{min}</span>
    {#if hint}<span class="truncate px-2 text-foam-500">{hint}</span>{/if}
    <span>{max}</span>
  </div>
</div>
