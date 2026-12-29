<script lang="ts">
  import { rangeFill } from '#lib/format';

  let {
    label,
    min = 1,
    max = 1,
    step = 1,
    value = $bindable(1),
    id = 'range-control'
  }: {
    label: string;
    min?: number;
    max?: number;
    step?: number;
    value?: number;
    id?: string;
  } = $props();
</script>

<div class="range-line">
  <label class="range-name" for={id}>{label}</label>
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
  <output class="range-value" for={id}>{value}<span>/{max}</span></output>
</div>
