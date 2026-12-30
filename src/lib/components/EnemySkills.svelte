<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { t, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';

  // Skills of an enemy. `upcoming` marks one the texts of the game describe and its tables do not list yet.
  let { skills, locale }: { skills: any[]; locale: Locale } = $props();
</script>

<div class="grid grid-cols-1 gap-2 lg:grid-cols-2">
  {#each skills as skill (skill.id)}
    <div class="panel-flat p-3">
      <h3 class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-foam-50">
        <RubyText text={display(skill.name, locale).text ?? '—'} />
        {#if skill.upcoming}<span class="chip chip-ember text-2xs">{t(locale, 'upcoming.badge')}</span>{/if}
      </h3>
      <p class="mt-1 text-xs leading-5 text-foam-300"><RubyText text={display(skill.description, locale).text ?? t(locale, 'common.noData')} /></p>
    </div>
  {/each}
</div>
