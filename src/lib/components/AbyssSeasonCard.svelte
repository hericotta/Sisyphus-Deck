<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { SEASON_STATUS_KEY, SEASON_STATUS_TONE, seasonStatus, seasonWindow } from '#lib/abyss';
  import Icon from './Icon.svelte';

  let { season, locale }: { season: any; locale: Locale } = $props();
  let status = $derived(seasonStatus(season));
  let span = $derived(seasonWindow(season, locale));
  let name = $derived(display(season.name, locale).text);
</script>

<a href={season.path} class="panel-flat group flex min-w-0 items-center gap-3 p-3 transition-colors hover:border-brass-500/40">
  <span class="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-hull-600 bg-hull-800 font-display text-sm tabular-nums text-brass-300">{season.no}</span>
  <div class="min-w-0 flex-1">
    <div class="flex flex-wrap items-center gap-1.5">
      <p class="truncate text-sm font-medium text-foam-100 group-hover:text-brass-300">{tf(locale, 'abyss.season', { n: season.no })}{#if name}{' · '}{name}{/if}</p>
      {#if status}<span class="chip text-2xs {SEASON_STATUS_TONE[status]}">{t(locale, SEASON_STATUS_KEY[status])}</span>{/if}
    </div>
    <p class="mt-0.5 text-2xs text-foam-500">
      {#if span}{span}{' · '}{/if}{tf(locale, 'abyss.stageCount', { n: season.stageCount })}
    </p>
  </div>
  <Icon name="arrow-right" size={13} className="shrink-0 text-foam-500" />
</a>
