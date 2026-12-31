<script lang="ts">
  import { matchesQuery } from '#lib/search-text';
  import { t, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import NoMatch from '#lib/components/NoMatch.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { openNamedEntry } from '#lib/named-entry';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let categories: any[] = $derived(data.guides ?? []);
  let query = $state('');
  // Topics start closed, as an index of the page. A search opens what it finds.
  let openAll = $state(false);
  // The topic that the address names.
  let named = $state('');
  const topicId = (category: any, group: any) => `topic-${category.id}-${group.id}`;
  openNamedEntry((id) => {
    if (!categories.some((category) => category.groups.some((group: any) => topicId(category, group) === id))) return false;
    query = '';
    named = id;
    return true;
  });

  // Game strings carry Unity rich-text tags and an undefined {0} in a few rules: show plain text.
  const clean = (value: any) =>
    (display(value, locale).text ?? '')
      .replace(/<\/?(b|i|u|size|color)(=[^>]*)?>/gi, '')
      .replace(/\{\d+\}/g, 'X')
      .trim();
  const titleOf = (value: any) => (value ? clean(value) : '');

  const matches = (item: any) => matchesQuery(`${titleOf(item.title)} ${titleOf(item.owner)} ${clean(item.text)} ${titleOf(item.more)}`, query);
  let filtered = $derived(
    categories
      .map((category) => ({
        ...category,
        groups: category.groups.map((group: any) => ({ ...group, items: group.items.filter(matches) })).filter((group: any) => group.items.length)
      }))
      .filter((category) => category.groups.length)
  );
  let total = $derived(categories.reduce((sum, category) => sum + category.groups.reduce((n: number, group: any) => n + group.items.length, 0), 0));
</script>

<svelte:head><title>{t(locale, 'nav.guide')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="systems" microLabel={t(locale, 'domain.systems.micro')} title={t(locale, 'nav.guide')} description={t(locale, 'guide.subtitle')} />

{#if categories.length}
  <SectionNav
    label={t(locale, 'common.onThisPage')}
    items={categories.map((category) => ({
      id: `guide-${category.id}`,
      label: titleOf(category.title),
      count: category.groups.reduce((n: number, group: any) => n + group.items.length, 0)
    }))}
  />

  <label class="mb-4 flex items-center gap-2 rounded-md border border-hull-600/60 bg-hull-900/40 px-3 py-2 text-sm">
    <Icon name="search" size={14} className="text-foam-500" />
    <input type="search" class="w-full bg-transparent text-foam-100 outline-none placeholder:text-foam-500" placeholder={t(locale, 'guide.search')} bind:value={query} aria-label={t(locale, 'guide.search')} />
  </label>
  <div class="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
    <p class="min-w-0 flex-1 basis-60 text-xs text-foam-500">{t(locale, 'guide.note')} · {total}</p>
    <button type="button" class="btn btn-ghost h-8 text-xs" onclick={() => (openAll = !openAll)}><RubyText text={t(locale, openAll ? 'common.closeAll' : 'common.openAll')} /></button>
  </div>

  <div class="space-y-8">
    {#each filtered as category (category.id)}
      <section id={`guide-${category.id}`} class="anchor-target" aria-labelledby={`guide-${category.id}-title`}>
        <h2 id={`guide-${category.id}-title`} class="section-title mb-3"><RubyText text={titleOf(category.title)} /></h2>
        <!-- Groups of very different length, read down each column. -->
        <div class="gap-4 lg:columns-2">
          {#each category.groups as group (group.id)}
            <details id={topicId(category, group)} class="fold topic panel anchor-target mb-3 break-inside-avoid" open={openAll || Boolean(query.trim()) || named === topicId(category, group)}>
              <summary class="cursor-pointer p-4">
                <h3 class="min-w-0 flex-1 font-display text-base text-foam-100"><RubyText text={titleOf(group.title)} /></h3>
                <span class="count justify-end">{group.items.length}</span>
              </summary>
              <div class="px-4 pb-4 sm:px-5 sm:pb-5">
              {#if group.items.some((item: any) => item.title)}
                <dl class="space-y-2 text-sm leading-6">
                  {#each group.items as item, index (index)}
                    <div>
                      <dt class="font-semibold text-foam-100"><RubyText text={titleOf(item.title)} />{#if item.owner}<span class="ml-2 text-xs font-normal text-foam-500"><RubyText text={titleOf(item.owner)} /></span>{/if}</dt>
                      <dd class="whitespace-pre-line text-foam-300"><RubyText text={clean(item.text)} />{#if item.more}<span class="block text-foam-400">{t(locale, 'guide.stronger')} <RubyText text={clean(item.more)} /></span>{/if}</dd>
                    </div>
                  {/each}
                </dl>
              {:else}
                <ol class="list-decimal space-y-1.5 pl-5 text-sm leading-6 text-foam-300 marker:text-foam-500">
                  {#each group.items as item, index (index)}<li class="whitespace-pre-line"><RubyText text={clean(item.text)} /></li>{/each}
                </ol>
              {/if}
              </div>
            </details>
          {/each}
        </div>
      </section>
    {:else}
      <NoMatch {locale} {query} onreset={() => (query = '')} />
    {/each}
  </div>
{:else}
  <EmptyState icon="notebook" title={t(locale, 'common.noData')} />
{/if}
