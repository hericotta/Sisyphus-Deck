<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import RewardList from '#lib/components/RewardList.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);

  const KINDS = [
    { id: 'main', label: 'tasks.main' },
    { id: 'daily', label: 'tasks.daily' },
    { id: 'weekly', label: 'tasks.weekly' },
    { id: 'novice', label: 'tasks.novice' }
  ] as const;
  let kinds = $derived(KINDS.filter((kind) => data.tasks[kind.id]?.length));
  let noviceDays = $derived(
    [...new Set((data.tasks.novice ?? []).map((task: any) => task.day))].sort((a: any, b: any) => Number(a) - Number(b))
  );
</script>

<svelte:head><title>{t(locale, 'tasks.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader domain="systems" microLabel={t(locale, 'domain.systems.micro')} title={t(locale, 'tasks.title')} description={t(locale, 'tasks.subtitle')} />

<nav class="mb-4 flex flex-wrap gap-2" aria-label={t(locale, 'tasks.title')}>
  {#each kinds as kind (kind.id)}
    <a href={`#tasks-${kind.id}`} class="chip hover:border-brass-500/50">{t(locale, kind.label)} · {data.tasks[kind.id].length}</a>
  {/each}
</nav>

{#snippet taskList(list: any[])}
  <ul class="divide-y divide-hull-600/50 rounded-lg border border-hull-600/70 bg-hull-900/40">
    {#each list as task (task.id)}
      {@const title = display(task.title, locale).text}
      {@const desc = display(task.description, locale).text}
      <li class="grid gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] sm:items-center">
        <div class="min-w-0">
          <p class="text-sm font-medium text-foam-100">{title}</p>
          {#if desc && desc !== title}<p class="mt-0.5 text-xs leading-5 text-foam-400">{desc}</p>{/if}
        </div>
        <div class="sm:justify-self-end"><RewardList rewards={task.rewards} {locale} /></div>
      </li>
    {/each}
  </ul>
{/snippet}

<div class="space-y-6">
  {#each kinds as kind (kind.id)}
    <section id={`tasks-${kind.id}`} class="detail-section">
      <h2 class="section-title mb-2">{t(locale, kind.label)}</h2>
      {#if kind.id === 'novice'}
        <div class="space-y-3">
          {#each noviceDays as day (day)}
            <details class="talent-group" open={day === noviceDays[0]}>
              <summary class="cursor-pointer py-1 text-sm font-medium text-foam-300 hover:text-foam-100">{tf(locale, 'tasks.day', { day: String(day ?? '—') })}</summary>
              <div class="mt-1.5">{@render taskList(data.tasks.novice.filter((task: any) => task.day === day))}</div>
            </details>
          {/each}
        </div>
      {:else}
        {@render taskList(data.tasks[kind.id])}
      {/if}
    </section>
  {/each}
</div>
