<script lang="ts">
  import Icon from './Icon.svelte';

  let {
    label,
    value,
    hint = '',
    icon = 'activity',
    tone = 'default',
    variant = 'readout',
    max
  }: {
    label: string;
    value: string | number;
    hint?: string;
    icon?: string;
    tone?: 'default' | 'ember' | 'gold' | 'jade' | 'tide' | 'sonar' | 'brass';
    variant?: 'readout' | 'gauge';
    max?: number;
  } = $props();

  const tones: Record<string, string> = {
    default: 'border-hull-600/70 bg-hull-850/70 text-foam-300',
    ember: 'border-crimson-500/30 bg-crimson-500/5 text-crimson-300',
    gold: 'border-brass-500/30 bg-brass-500/5 text-brass-300',
    brass: 'border-brass-500/30 bg-brass-500/5 text-brass-300',
    jade: 'border-tide-500/30 bg-tide-500/5 text-tide-400',
    tide: 'border-tide-500/30 bg-tide-500/5 text-tide-400',
    sonar: 'border-sonar-500/30 bg-sonar-500/5 text-sonar-500'
  };

  const bars: Record<string, string> = {
    default: 'bg-foam-400',
    ember: 'bg-crimson-500',
    gold: 'bg-brass-500',
    brass: 'bg-brass-500',
    jade: 'bg-tide-500',
    tide: 'bg-tide-500',
    sonar: 'bg-sonar-500'
  };

  let numericValue = $derived(
    typeof value === 'number'
      ? value
      : Number(String(value).match(/\d+(?:\.\d+)?/)?.[0] ?? 0)
  );
  let percent = $derived(max && max > 0 ? Math.min(100, Math.max(0, (numericValue / max) * 100)) : 0);
</script>

<div class="rounded-md border p-3 {tones[tone] ?? tones.default}">
  <div class="flex items-center justify-between gap-2">
    <span class="font-mono text-2xs uppercase tracking-wider opacity-80">{label}</span>
    <Icon name={icon} size={14} />
  </div>
  <p class="mt-1.5 font-mono text-lg font-semibold tabular-nums text-foam-100">{value}</p>
  {#if variant === 'gauge' && max !== undefined}
    <div class="mt-2 h-1 overflow-hidden rounded-full bg-hull-700/80" role="presentation">
      <span class="block h-full rounded-full {bars[tone] ?? bars.default}" style={`width:${percent}%`}></span>
    </div>
  {/if}
  {#if hint}<p class="mt-1 text-2xs text-foam-500">{hint}</p>{/if}
</div>
