<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { rangeFill } from '#lib/format';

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

<div class="range-box">
  <div class="flex items-center justify-between gap-2">
    <label class="text-xs font-medium text-foam-300" for={id}><RubyText text={label} /></label>
    <output for={id} class="chip chip-gold tabular-nums text-2xs">{value}</output>
  </div>
  <input
    {id}
    class="range"
    type="range"
    {min}
    {max}
    {step}
    style:--fill={rangeFill(value, min, max)}
    aria-valuetext={String(value)}
    bind:value
  />
  <div class="range-scale">
    <span>{min}</span>
    {#if hint}<span class="truncate px-2"><RubyText text={hint} /></span>{/if}
    <span>{max}</span>
  </div>
</div>
