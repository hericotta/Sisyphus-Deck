<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import RewardList from '#lib/components/RewardList.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import NoMatch from '#lib/components/NoMatch.svelte';
  import { r2Src } from '#lib/assets';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import ListFilter from '#lib/components/ListFilter.svelte';
  import ShowMore from '#lib/components/ShowMore.svelte';
  import { matchesQuery } from '#lib/search-text';
  import { checklist } from '#lib/checklist.svelte';
  import ChecklistBar from '#lib/components/ChecklistBar.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { openNamedEntry } from '#lib/named-entry';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let query = $state('');
  let hideDone = $state(false);
  const markOf = (entry: any) => `ach:${entry.id}`;
  let marked = $derived(data.groups.flatMap((g: any) => g.entries.map((e: any) => ({ mark: markOf(e), rewards: e.rewards }))));
  const doneIn = (g: any) => g.entries.filter((e: any) => checklist.done.has(markOf(e))).length;
  const entryText = (e: any) => [display(e.title, locale).text, display(e.description, locale).text, e.title?.zh].join(' ');
  let total = $derived(data.groups.reduce((n: number, g: any) => n + g.entries.length, 0));
  let groups: any[] = $derived(
    data.groups
      .map((g: any) => ({ ...g, shown: g.entries.filter((e: any) => matchesQuery(entryText(e), query) && !(hideDone && checklist.done.has(markOf(e)))) }))
      .filter((g: any) => g.shown.length)
  );
  let shownCount = $derived(groups.reduce((n: number, g: any) => n + g.shown.length, 0));
  // Each group shows its first entries until expanded; a search shows every match.
  const LIMIT = 8;
  let expanded = $state<Record<string, boolean>>({});
  let bar: SectionNav | undefined = $state();
  const entryId = (entry: any) => `achievement-${entry.id}`;
  openNamedEntry((id) => {
    for (const group of data.groups) {
      const entry = group.entries.find((e: any) => entryId(e) === id);
      if (!entry) continue;
      query = '';
      if (checklist.done.has(markOf(entry))) hideDone = false;
      expanded[group.id] = true;
      return true;
    }
    return false;
  }, () => bar);
  let navItems = $derived(groups.map((g: any) => ({ id: `ach-${g.id}`, label: display(g.name, locale).text ?? `#${g.id}`, count: g.shown.length })));
</script>

<svelte:head><title>{t(locale, 'achievements.title')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="systems" microLabel={t(locale, 'domain.systems.micro')} title={t(locale, 'achievements.title')} description={t(locale, 'achievements.subtitle')} />

{#if data.groups.length}
  <SectionNav bind:this={bar} items={navItems} label={t(locale, 'common.onThisPage')} paged={!query} />
  <ChecklistBar entries={marked} bind:hideDone {locale} />
  <div class="mb-4"><ListFilter bind:value={query} placeholder={t(locale, 'achievements.filterPlaceholder')} shown={shownCount} total={total} /></div>
  {#if !groups.length}{#if hideDone && !query}<EmptyState icon="trophy" title={t(locale, 'check.allDone')} />{:else}<NoMatch {locale} {query} onreset={() => ((query = ''), (hideDone = false))} />{/if}{/if}
  <div class="{query ? '' : 'parts'} space-y-6">
    {#each groups as group (group.id)}
      <section id={`ach-${group.id}`} class="anchor-target min-w-0">
        <h2 class="section-title mb-2 flex items-center gap-2.5">
          {#if r2Src(group.iconSrc)}<span class="glyph-plate h-9 w-9"><img src={r2Src(group.iconSrc)} alt="" width="26" height="26" loading="lazy" decoding="async" /></span>{/if}
          <RubyText text={display(group.name, locale).text ?? `#${group.id}`} />
          <span class="digits text-xs font-normal tabular-nums text-foam-400">{doneIn(group)}/{group.entries.length}</span>
        </h2>
        <ul class="slips md:grid-cols-2">
          {#each expanded[group.id] || query ? group.shown : group.shown.slice(0, LIMIT) as entry (entry.id)}
            {@const title = display(entry.title, locale).text}
            {@const desc = display(entry.description, locale).text}
            {@const done = checklist.done.has(markOf(entry))}
            <li id={entryId(entry)} class="slip {entry.rewards.length === 1 ? 'slip-row' : 'slip-wide'}" class:slip-done={done}>
              <div class="slip-main">
                <label class="check-hit"><input type="checkbox" class="check-box check-done mt-0.5" checked={done} disabled={!checklist.ready} aria-label={tf(locale, 'check.mark', { name: title ?? '' })} onchange={(event) => checklist.mark(markOf(entry), event.currentTarget.checked)} /></label>
                <div class="min-w-0 flex-1">
                  <p class="text-sm font-medium {done ? 'text-foam-400 line-through' : 'text-foam-100'}"><RubyText text={title} /></p>
                  {#if desc}<p class="mt-0.5 text-xs leading-5 text-foam-400"><RubyText text={desc} /></p>{/if}
                </div>
              </div>
              {#if entry.rewards.length}<div class="slip-stub"><RewardList rewards={entry.rewards} {locale} /></div>{/if}
            </li>
          {/each}
        </ul>
        {#if !query}<ShowMore bind:expanded={() => expanded[group.id] ?? false, (v) => (expanded[group.id] = v)} total={group.shown.length} limit={LIMIT} {locale} />{/if}
      </section>
    {/each}
  </div>
{:else}
  <EmptyState icon="trophy" title={t(locale, 'common.noData')} />
{/if}
