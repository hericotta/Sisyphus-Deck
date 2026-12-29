<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { avatarGroups, avatarName } from '#lib/avatars';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { r2Src } from '#lib/assets';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let custom = $derived(data.customization ?? { avatars: [], backgrounds: [] });
  const text = (value: any) => display(value, locale).text;
  let title = $derived(t(locale, 'nav.customization'));
  const heroName = (hero: any) => text(hero?.name) ?? '—';

  let groups = $derived(avatarGroups<any>(custom.avatars, locale));
  const groupId = (group: any, index: number) => (index ? `cu-${group.id}` : 'cu-avatars');

  function unlockText(avatar: any): string {
    if (avatar.kind === 'default') return t(locale, 'cust.unlock.default');
    if (avatar.kind === 'character') return tf(locale, 'cust.unlock.character', { hero: heroName(avatar.hero) });
    if (avatar.kind === 'outfit') return tf(locale, 'cust.unlock.outfit', { outfit: text(avatar.skin) ?? '' });
    return tf(locale, 'cust.unlock.affinity', { hero: heroName(avatar.hero), level: avatar.level ?? '?' });
  }
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="systems" microLabel={t(locale, 'domain.systems.micro')} {title} description={t(locale, 'cust.subtitle')} />

<SectionNav
  items={[
    ...groups.map((group, index) => ({ id: groupId(group, index), label: group.label, count: group.avatars.length })),
    { id: 'cu-backgrounds', label: t(locale, 'cust.backgrounds'), count: custom.backgrounds.length }
  ]}
  label={t(locale, 'common.onThisPage')}
  paged
/>

{#snippet avatarGrid(list: any[])}
  <!-- outfit avatars have long names: two of them side by side only where both have room -->
  <ul class="fit-columns {list.some((avatar) => avatar.kind === 'outfit') ? '[--col:13rem]' : '[--col:9rem]'} sm:[--col:15rem]">
    {#each list as avatar (avatar.id)}
      <li class="panel-flat flex min-w-0 items-center gap-2 p-2 sm:gap-3 sm:p-2.5">
        <Portrait src={avatar.iconSrc} size={56} round />
        <div class="min-w-0">
          {#if avatar.hero}
            <a href={avatar.hero.path} class="tap-room block break-words text-xs font-semibold leading-4 text-foam-100 hover:text-crimson-300 sm:text-sm sm:leading-5"><RubyText text={avatarName(avatar, locale)} /></a>
          {:else}
            <p class="break-words text-xs font-semibold leading-4 text-foam-100 sm:text-sm sm:leading-5"><RubyText text={avatarName(avatar, locale)} /></p>
          {/if}
          <p class="mt-0.5 text-2xs leading-4 text-foam-400 sm:text-xs sm:leading-5"><RubyText text={unlockText(avatar)} /></p>
        </div>
      </li>
    {/each}
  </ul>
{/snippet}

<div class="parts space-y-6">
  {#each groups as group, index (group.id)}
    <section id={groupId(group, index)} class="anchor-target">
      {#if !index}
        <h2 class="section-title mb-1">{t(locale, 'cust.avatars')}</h2>
        <p class="mb-4 text-xs text-foam-400">{t(locale, 'cust.avatarsDesc')}</p>
      {/if}
      <!-- A level 2 heading: on phones the group shows without the title above. -->
      <h2 class="sub-head mb-2"><RubyText text={group.label} /> <span class="count">{group.avatars.length}</span></h2>
      {@render avatarGrid(group.avatars)}
      {#if group.id === 'affinity'}<p class="mt-2 text-xs text-foam-500">{t(locale, 'cust.affinityNote')}</p>{/if}
      {#if index === groups.length - 1}<p class="mt-2 text-xs text-foam-500">{t(locale, 'cust.thumbNote')}</p>{/if}
    </section>
  {/each}

  <section id="cu-backgrounds" class="anchor-target">
    <h2 class="section-title mb-1">{t(locale, 'cust.backgrounds')}</h2>
    <p class="mb-3 text-xs text-foam-400">{t(locale, 'cust.backgroundsDesc')}</p>
    <div class="grid gap-3 md:grid-cols-2">
      {#each custom.backgrounds as bg (bg.id)}
        <article class="panel map-card p-4 sm:p-5">
          <ContourLines />
          {#if r2Src(bg.imageSrc)}<img class="card-scene" src={r2Src(bg.imageSrc)} alt="" width="1600" height="675" loading="lazy" decoding="async" />{/if}
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <h3 class="font-display text-base text-foam-100"><RubyText text={text(bg.name)} /></h3>
            <span class="chip chip-jade">{bg.unlock ? t(locale, 'cust.bg.locked') : t(locale, 'cust.unlock.default')}</span>
          </div>
          {#if bg.description}<p class="mt-2 text-sm leading-6 text-foam-200"><RubyText text={text(bg.description)} /></p>{/if}
          <dl class="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
            {#if bg.music}<dt class="text-foam-500">{t(locale, 'cust.bg.music')}</dt><dd class="text-foam-200"><RubyText text={text(bg.music)} /></dd>{/if}
            <dt class="text-foam-500">{t(locale, 'cust.bg.type')}</dt><dd class="text-foam-200">{bg.animated ? t(locale, 'cust.bg.animated') : t(locale, 'cust.bg.static')}</dd>
          </dl>
        </article>
      {/each}
    </div>
  </section>
</div>
