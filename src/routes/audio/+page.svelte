<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import PageHeader from '#lib/components/PageHeader.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let library: any = $derived(data.audio);

  let sections = $derived(
    [
      {
        id: 'voice',
        title: t(locale, 'audio.voice'),
        groups: library.voiceGroups.map((group: any) => ({ label: group.label, entries: group.entries }))
      },
      { id: 'bgm', title: t(locale, 'audio.bgm'), groups: [{ label: t(locale, 'audio.bgm'), entries: library.bgm }] },
      { id: 'ambient', title: t(locale, 'audio.ambient'), groups: [{ label: t(locale, 'audio.ambient'), entries: library.ambient }] },
      { id: 'sfx', title: t(locale, 'audio.sfx'), groups: [{ label: t(locale, 'audio.sfx'), entries: library.sfx }] }
    ].filter((section: any) => section.groups.some((group: any) => group.entries.length))
  );
</script>

<svelte:head><title>{t(locale, 'nav.audio')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader
  domain="systems"
  microLabel={t(locale, 'domain.systems.micro')}
  title={t(locale, 'nav.audio')}
  description={t(locale, 'audio.subtitle')}
/>

<div class="mx-auto w-full max-w-5xl space-y-8 px-4 py-6 sm:px-6">
  {#each sections as section (section.id)}
    <section id={section.id}>
      <h2 class="section-title mb-3">{section.title}</h2>
      <div class="space-y-2">
        {#each section.groups as group}
          <details class="panel-flat p-3">
            <summary class="flex cursor-pointer items-center justify-between gap-2 text-sm text-foam-100">
              <span class="truncate">{group.label}</span>
              <span class="shrink-0 font-num text-2xs text-foam-400">{group.entries.length} {t(locale, 'audio.files')}</span>
            </summary>
            <ul class="mt-3 space-y-2">
              {#each group.entries as entry (entry.name)}
                <li class="flex flex-col gap-1 border-t border-hull-700/50 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <span class="truncate text-2xs text-foam-300">{entry.name}</span>
                  <audio class="h-8 w-full sm:max-w-sm" controls preload="none" src={entry.path}></audio>
                </li>
              {/each}
            </ul>
          </details>
        {/each}
      </div>
    </section>
  {/each}
</div>
