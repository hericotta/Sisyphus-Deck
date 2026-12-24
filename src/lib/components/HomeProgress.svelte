<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  /**
   * What this visitor has going, from the marks kept in this browser: story read, upgrade
   * plan, achievements and tasks. Same size for a new visitor, whose rows say where to start.
   */
  import { onMount } from 'svelte';
  import { t, tf, type Locale } from '#lib/i18n';
  import { checklist } from '#lib/checklist.svelte';
  import { nextToRead, reading } from '#lib/reading.svelte';
  import { loadPlans } from '#lib/planner-store';
  import Icon from './Icon.svelte';

  let {
    scripts,
    achievements,
    tasks,
    locale,
    className = ''
  }: { scripts: string[]; achievements: string[]; tasks: string[]; locale: Locale; className?: string } = $props();

  let plans = $state(0);
  onMount(() => {
    reading.load();
    checklist.load();
    plans = loadPlans().length;
  });

  const ticked = (marks: string[]) => marks.filter((mark) => checklist.done.has(mark)).length;
  let read = $derived(scripts.filter((path) => reading.read.has(path)).length);
  let begun = $derived(read > 0 || reading.last !== null);
  let rows = $derived([
    {
      href: (begun && nextToRead(scripts, reading.read, reading.last)) || '/story',
      icon: 'notebook',
      label: t(locale, begun && read < scripts.length ? 'story.readOn' : 'nav.story'),
      text: tf(locale, 'story.readCount', { n: read, total: scripts.length }),
      done: read,
      total: scripts.length
    },
    { href: '/planner', icon: 'clipboard-check', label: t(locale, 'nav.planner'), text: plans ? tf(locale, 'home.progress.plans', { n: plans }) : t(locale, 'mplan.empty'), done: 0, total: 0 },
    ...[
      { href: '/achievements', icon: 'trophy', label: t(locale, 'nav.achievements'), marks: achievements },
      { href: '/tasks', icon: 'clipboard', label: t(locale, 'nav.tasks'), marks: tasks }
    ].map(({ marks, ...row }) => ({ ...row, text: tf(locale, 'check.count', { n: ticked(marks), total: marks.length }), done: ticked(marks), total: marks.length }))
  ]);
</script>

<section class="home-progress {className}" aria-labelledby="home-progress">
  <h3 id="home-progress" class="font-display text-sm text-foam-100">{t(locale, 'home.progress')}</h3>
  <ul class="mt-2.5 grid gap-x-5 gap-y-1 sm:grid-cols-2">
    {#each rows as row (row.href + row.icon + row.label)}
      <li>
        <a href={row.href} class="group flex min-h-9 items-center gap-2.5 rounded-md py-1">
          <Icon name={row.icon} size={16} className="shrink-0 text-brass-400" />
          <span class="min-w-0 flex-1">
            <span class="flex flex-wrap items-baseline justify-between gap-x-2">
              <span class="text-[0.8125rem] font-medium text-foam-100 transition-colors group-hover:text-crimson-300"><RubyText text={row.label} /></span>
              <span class="text-2xs tabular-nums text-foam-400"><RubyText text={row.text} /></span>
            </span>
            {#if row.total}<progress class="progress-bar mt-1.5" max={row.total} value={row.done} aria-label="{row.label}: {row.text}"></progress>{/if}
          </span>
        </a>
      </li>
    {/each}
  </ul>
</section>

<style>
  .home-progress {
    border: 1px solid color-mix(in oklab, var(--color-hull-600) 70%, transparent);
    border-radius: var(--radius-card);
    background: color-mix(in oklab, var(--color-hull-800) 70%, transparent);
    padding: 1rem;
  }
</style>
