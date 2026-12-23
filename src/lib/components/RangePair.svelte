<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { rangeFill } from '#lib/format';

  /**
   * A from → to range on one track: two overlaid native range inputs (keyboard
   * and screen-reader friendly) whose thumbs cannot cross.
   */
  let {
    id,
    label,
    min = 1,
    max = 1,
    from = $bindable(1),
    to = $bindable(1),
    fromLabel = 'From',
    toLabel = 'To'
  }: {
    id: string;
    label: string;
    min?: number;
    max?: number;
    from?: number;
    to?: number;
    fromLabel?: string;
    toLabel?: string;
  } = $props();

  // When the thumbs meet at the top end, the "from" thumb must stay grabbable.
  let fromOnTop = $derived(from >= max);
</script>

<div class="range-box" role="group" aria-labelledby="{id}-label">
  <div class="flex items-center justify-between gap-2">
    <span id="{id}-label" class="text-xs font-medium text-foam-300"><RubyText text={label} /></span>
    <output class="chip chip-gold tabular-nums text-2xs" for="{id}-from {id}-to">{from} → {to}</output>
  </div>
  <div class="range-dual" style:--from={rangeFill(from, min, max)} style:--to={rangeFill(to, min, max)}>
    <input
      id="{id}-from"
      class="range"
      type="range"
      {min}
      {max}
      value={from}
      style:z-index={fromOnTop ? 2 : 1}
      aria-label="{label} · {fromLabel}"
      oninput={(event) => {
        const next = Number(event.currentTarget.value);
        from = Math.min(next, to);
        event.currentTarget.value = String(from);
      }}
    />
    <input
      id="{id}-to"
      class="range"
      type="range"
      {min}
      {max}
      value={to}
      aria-label="{label} · {toLabel}"
      oninput={(event) => {
        const next = Number(event.currentTarget.value);
        to = Math.max(next, from);
        event.currentTarget.value = String(to);
      }}
    />
  </div>
  <div class="range-scale"><span>{min}</span><span>{max}</span></div>
</div>
