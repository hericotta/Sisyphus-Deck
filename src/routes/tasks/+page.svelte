<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import RewardList from '#lib/components/RewardList.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import ListFilter from '#lib/components/ListFilter.svelte';
  import NoMatch from '#lib/components/NoMatch.svelte';
  import ShowMore from '#lib/components/ShowMore.svelte';
  import { matchesQuery } from '#lib/search-text';
  import { checklist } from '#lib/checklist.svelte';
  import ChecklistBar from '#lib/components/ChecklistBar.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { openNamedEntry } from '#lib/named-entry';
  import CheckIn from './CheckIn.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);

  const KINDS = [
    { id: 'main', label: 'tasks.main' },
    { id: 'daily', label: 'tasks.daily' },
    { id: 'weekly', label: 'tasks.weekly' },
    { id: 'novice', label: 'tasks.novice' }
  ] as const;
  let query = $state('');
  // Main and beginner tasks are done once; daily and weekly ones come back, so they have no mark.
  const ONCE = ['main', 'novice'];
  let hideDone = $state(false);
  const markOf = (task: any) => `task:${task.id}`;
  let marked = $derived(ONCE.flatMap((kind) => (data.tasks[kind] ?? []).map((task: any) => ({ mark: markOf(task), rewards: task.rewards }))));
  const taskText = (task: any) => [display(task.title, locale).text, display(task.description, locale).text, task.title?.zh].join(' ');
  let filtered: Record<string, any[]> = $derived(
    Object.fromEntries(KINDS.map((kind) => [kind.id, (data.tasks[kind.id] ?? []).filter((task: any) => matchesQuery(taskText(task), query) && !(hideDone && ONCE.includes(kind.id) && checklist.done.has(markOf(task))))]))
  );
  let total = $derived(KINDS.reduce((n, kind) => n + (data.tasks[kind.id]?.length ?? 0), 0));
  let shownCount = $derived(KINDS.reduce((n, kind) => n + filtered[kind.id].length, 0));
  let kinds = $derived(KINDS.filter((kind) => filtered[kind.id]?.length));
  let noviceDays = $derived(
    [...new Set(filtered.novice.map((task: any) => task.day))].sort((a: any, b: any) => Number(a) - Number(b))
  );
  // Long lists show their first rows until expanded; a search shows every match.
  const LIMIT = 10;
  let expanded = $state<Record<string, boolean>>({});
  const cut = (id: string, list: any[]) => (expanded[id] || query ? list : list.slice(0, LIMIT));
  let bar: SectionNav | undefined = $state();
  const taskId = (kind: string, task: any) => `task-${kind}-${task.id}`;
  /** Day of the beginner task that the address names. */
  let namedDay = $state<unknown>();
  openNamedEntry((id) => {
    for (const kind of KINDS) {
      const task = (data.tasks[kind.id] ?? []).find((entry: any) => taskId(kind.id, entry) === id);
      if (!task) continue;
      query = '';
      if (ONCE.includes(kind.id) && checklist.done.has(markOf(task))) hideDone = false;
      expanded[kind.id] = true;
      namedDay = task.day;
      return true;
    }
    return false;
  }, () => bar);
  // The calendars are no tasks: a search leaves them out.
  let navItems = $derived([
    ...kinds.map((kind) => ({ id: `tasks-${kind.id}`, label: t(locale, kind.label), count: filtered[kind.id].length })),
    ...(query ? [] : [{ id: 'tasks-checkin', label: t(locale, 'tasks.checkIn') }])
  ]);
</script>

<svelte:head><title>{t(locale, 'tasks.title')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="systems" microLabel={t(locale, 'domain.systems.micro')} title={t(locale, 'tasks.title')} description={t(locale, 'tasks.subtitle')} />

<SectionNav bind:this={bar} items={navItems} label={t(locale, 'common.onThisPage')} paged={!query} />
<ChecklistBar entries={marked} bind:hideDone note={t(locale, 'tasks.checkNote')} {locale} />
<div class="mb-4"><ListFilter bind:value={query} placeholder={t(locale, 'tasks.filterPlaceholder')} shown={shownCount} total={total} /></div>
{#if !kinds.length}<NoMatch {locale} {query} onreset={() => ((query = ''), (hideDone = false))} />{/if}

{#snippet taskList(list: any[], kind: string)}
  {@const once = ONCE.includes(kind)}
  <ul class="slips row-pairs">
    {#each list as task (task.id)}
      {@const title = display(task.title, locale).text}
      {@const desc = display(task.description, locale).text}
      {@const done = once && checklist.done.has(markOf(task))}
      <li id={taskId(kind, task)} class="slip slip-wide" class:slip-done={done}>
        <div class="slip-main">
          {#if once}<label class="check-hit"><input type="checkbox" class="check-box check-done mt-0.5" checked={done} disabled={!checklist.ready} aria-label={tf(locale, 'check.mark', { name: [title, desc !== title && desc].filter(Boolean).join(' - ') })} onchange={(event) => checklist.mark(markOf(task), event.currentTarget.checked)} /></label>{/if}
          <div class="min-w-0 flex-1">
            <p class="text-sm font-medium {done ? 'text-foam-400 line-through' : 'text-foam-100'}"><RubyText text={title} /></p>
            {#if desc && desc !== title}<p class="mt-0.5 text-xs leading-5 text-foam-400"><RubyText text={desc} /></p>{/if}
          </div>
        </div>
        {#if task.rewards?.length}<div class="slip-stub"><RewardList rewards={task.rewards} {locale} /></div>{/if}
      </li>
    {/each}
  </ul>
{/snippet}

<div class="{query ? '' : 'parts'} space-y-6">
  {#each kinds as kind (kind.id)}
    <section id={`tasks-${kind.id}`} class="anchor-target min-w-0">
      <h2 class="section-title mb-2"><RubyText text={t(locale, kind.label)} /></h2>
      {#if kind.id === 'novice'}
        <div class="space-y-3">
          {#each noviceDays as day (day)}
            <details class="fold" open={day === noviceDays[0] || day === namedDay || Boolean(query)}>
              <summary class="cursor-pointer py-1 text-sm font-medium text-foam-300 hover:text-foam-100">{tf(locale, 'tasks.day', { day: String(day ?? '—') })}</summary>
              <div class="mt-1.5">{@render taskList(filtered.novice.filter((task: any) => task.day === day), kind.id)}</div>
            </details>
          {/each}
        </div>
      {:else}
        {@render taskList(cut(kind.id, filtered[kind.id]), kind.id)}
        {#if !query}<ShowMore bind:expanded={() => expanded[kind.id] ?? false, (v) => (expanded[kind.id] = v)} total={filtered[kind.id].length} limit={LIMIT} {locale} />{/if}
      {/if}
    </section>
  {/each}
  {#if !query}
    <section id="tasks-checkin" class="anchor-target min-w-0">
      <h2 class="section-title mb-2">{t(locale, 'tasks.checkIn')}</h2>
      <CheckIn calendars={data.checkIn} {locale} />
    </section>
  {/if}
</div>
