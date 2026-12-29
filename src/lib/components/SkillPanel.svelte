<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { r2Src } from '#lib/assets';
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatPermilleAsPercent } from '#lib/format';
  import { skillText } from '#lib/skill-scaling';
  import EntityPlaceholder from './EntityPlaceholder.svelte';
  import RangeControl from './RangeControl.svelte';

  let {
    skill,
    locale,
    title,
    tone = 'chip-gold',
    note = ''
  }: {
    skill: any;
    locale: Locale;
    title: string;
    tone?: string;
    note?: string;
  } = $props();

  let name = $derived(display(skill?.name, locale));
  let description = $derived(display(skill?.description, locale));
  let scalingLevels = $derived(skill?.scaling?.levels ?? []);
  let maxLevel = $derived(Math.max(1, scalingLevels.length));
  let level = $state(1);
  let selected = $derived(scalingLevels.find((row: any) => row.level === level) ?? scalingLevels[0] ?? null);

  // The numbers of the text are those of the chosen level.
  let parts = $derived(description.text ? skillText(description.text, skill?.scaling?.values, selected, locale) : []);

  // Most skills scale one number only.
  let hasSecond = $derived(scalingLevels.some((row: any) => row.skillRate2Mil !== null && row.skillRate2Mil !== undefined));

  function rate(value: number | null | undefined): string {
    if (value === null || value === undefined) return '—';
    return formatPermilleAsPercent(value, locale);
  }
</script>

<div class="tile">
  <div class="flex flex-wrap items-center gap-2">
    <span data-skill-icon aria-hidden="true" class="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-md border border-ink-700/80 bg-ink-950/60">
      {#if r2Src(skill?.iconSrc)}
        <img src={r2Src(skill.iconSrc)} alt="" width="44" height="44" loading="lazy" decoding="async" class="h-full w-full object-contain" />
      {:else}
        <EntityPlaceholder category="skill" />
      {/if}
    </span>
    <span class="chip {tone}">{title}</span>
    <span class="min-w-0 truncate text-sm font-medium text-foam-100"><RubyText text={name.text ?? t(locale, 'common.noData')} /></span>
    {#if skill?.cooldown || skill?.energy}
      <span class="flex gap-3 text-2xs text-foam-500 sm:ml-auto">
        {#if skill.cooldown}<span>{tf(locale, 'characters.cooldown', { n: skill.cooldown })}</span>{/if}
        {#if skill.energy}<span>{tf(locale, 'characters.energy', { n: skill.energy })}</span>{/if}
      </span>
    {/if}
  </div>

  <p class="mt-2 whitespace-pre-wrap text-[0.8125rem] leading-[1.55] text-foam-300">
    {#if parts.length}{#each parts as part}{#if part.scaled}<strong class="skill-number">{part.text}</strong>{:else}<RubyText text={part.text} />{/if}{/each}{:else}<span class="text-foam-500">{t(locale, 'common.noData')}</span>{/if}
  </p>

  {#if note}<p class="mt-1 text-2xs text-foam-500"><RubyText text={note} /></p>{/if}

  {#if scalingLevels.length}
    <div class="mt-2 grid gap-2 sm:grid-cols-[220px_minmax(0,1fr)]">
      <RangeControl id={`skill-${skill?.skillId}`} label={t(locale, 'characters.skillLevel')} min={1} max={maxLevel} bind:value={level} />
      <div class="grid items-center rounded border border-hull-600/80 bg-hull-950/40 p-3">
        <div class="grid grid-cols-2 gap-2">
          <div>
            <p class="text-2xs text-foam-500">{t(locale, 'characters.mainRate')}</p>
            {#if selected?.skillRateMil === null || selected?.skillRateMil === undefined}
              <p class="text-base text-foam-500">—</p>
            {:else}
              <p class="text-base font-semibold tabular-nums text-ink-200">{rate(selected.skillRateMil)}</p>
            {/if}
          </div>
          {#if hasSecond}
            <div>
              <p class="text-2xs text-foam-500">{t(locale, 'characters.secondaryRate')}</p>
              {#if selected?.skillRate2Mil === null || selected?.skillRate2Mil === undefined}
                <p class="text-base text-foam-500">—</p>
              {:else}
                <p class="text-base font-semibold tabular-nums text-ink-200">{rate(selected.skillRate2Mil)}</p>
              {/if}
            </div>
          {/if}
        </div>
      </div>
    </div>
  {/if}
</div>
