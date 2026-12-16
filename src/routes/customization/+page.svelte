<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { cardSrc } from '#lib/assets';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import Icon from '#lib/components/Icon.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let custom = $derived(data.customization ?? { avatars: [], backgrounds: [] });
  const text = (value: any) => display(value, locale).text;
  let title = $derived(t(locale, 'nav.customization'));
  const heroName = (hero: any) => text(hero?.name) ?? '—';

  let characterAvatars = $derived(custom.avatars.filter((a: any) => a.kind === 'default' || a.kind === 'character').sort((a: any, b: any) => Number(b.kind === 'default') - Number(a.kind === 'default')));
  let outfitAvatars = $derived(custom.avatars.filter((a: any) => a.kind === 'outfit'));
  let affinityAvatars = $derived(custom.avatars.filter((a: any) => a.kind === 'affinity'));

  // Avatar names: a character avatar is the character's name, an outfit avatar
  // "Character · Outfit", an affinity avatar "<Character>'s Memory".
  function avatarName(avatar: any): string {
    if (avatar.kind === 'outfit') return `${heroName(avatar.hero)} · ${text(avatar.skin) ?? ''}`;
    if (avatar.kind === 'affinity') return tf(locale, 'cust.memoryName', { hero: heroName(avatar.hero) });
    return heroName(avatar.hero) ?? text(avatar.name) ?? '—';
  }
  // Scale the art so the measured face box spans half the circle, centred a
  // little below the middle so hair and ears stay in frame.
  function faceStyle(crop: { cx: number; cy: number; s: number; ar: number }): string {
    const width = 60 / crop.s; // face box = 60% of the circle, as on the HSR round icons
    const height = width * crop.ar;
    return `width:${width}%;height:${height}%;left:${50 - crop.cx * width}%;top:${60 - crop.cy * height}%`;
  }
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
    { id: 'cu-avatars', label: t(locale, 'cust.avatars'), count: custom.avatars.length },
    { id: 'cu-backgrounds', label: t(locale, 'cust.backgrounds'), count: custom.backgrounds.length }
  ]}
  label={t(locale, 'common.onThisPage')}
/>

{#snippet avatarGrid(list: any[])}
  <ul class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
    {#each list as avatar (avatar.id)}
      {@const src = cardSrc(avatar.crop?.src)}
      <li class="panel-flat flex min-w-0 items-center gap-3 p-2.5">
        <span class="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full border border-hull-600/70 bg-hull-900/60 text-foam-500">
          {#if src}<img {src} alt="" loading="lazy" class="absolute max-w-none" style={faceStyle(avatar.crop)} />{:else}<Icon name="users" size={16} />{/if}
        </span>
        <div class="min-w-0">
          {#if avatar.hero}
            <a href={avatar.hero.path} class="block truncate text-sm font-semibold text-foam-100 hover:text-brass-300">{avatarName(avatar)}</a>
          {:else}
            <p class="truncate text-sm font-semibold text-foam-100">{avatarName(avatar)}</p>
          {/if}
          <p class="text-xs leading-5 text-foam-400">{unlockText(avatar)}</p>
        </div>
      </li>
    {/each}
  </ul>
{/snippet}

<div class="space-y-6">
  <section id="cu-avatars" class="anchor-target space-y-4">
    <div>
      <h2 class="section-title mb-1">{t(locale, 'cust.avatars')}</h2>
      <p class="text-xs text-foam-400">{t(locale, 'cust.avatarsDesc')}</p>
    </div>
    <div>
      <h3 class="mb-2 text-sm font-semibold text-brass-300">{t(locale, 'cust.group.character')} <span class="text-foam-500">· {characterAvatars.length}</span></h3>
      {@render avatarGrid(characterAvatars)}
    </div>
    {#if outfitAvatars.length}
      <div>
        <h3 class="mb-2 text-sm font-semibold text-brass-300">{t(locale, 'cust.group.outfit')} <span class="text-foam-500">· {outfitAvatars.length}</span></h3>
        {@render avatarGrid(outfitAvatars)}
      </div>
    {/if}
    {#if affinityAvatars.length}
      <div>
        <h3 class="mb-2 text-sm font-semibold text-brass-300">{t(locale, 'cust.group.affinity')} <span class="text-foam-500">· {affinityAvatars.length}</span></h3>
        {@render avatarGrid(affinityAvatars)}
        <p class="mt-2 text-xs text-foam-500">{t(locale, 'cust.affinityNote')}</p>
      </div>
    {/if}
    <p class="text-xs text-foam-500">{t(locale, 'cust.thumbNote')}</p>
  </section>

  <section id="cu-backgrounds" class="anchor-target">
    <h2 class="section-title mb-1">{t(locale, 'cust.backgrounds')}</h2>
    <p class="mb-3 text-xs text-foam-400">{t(locale, 'cust.backgroundsDesc')}</p>
    <div class="grid gap-3 md:grid-cols-2">
      {#each custom.backgrounds as bg (bg.id)}
        <article class="panel p-4">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <h3 class="font-display text-base text-foam-100">{text(bg.name)}</h3>
            <span class="chip chip-jade">{bg.unlock ? t(locale, 'cust.bg.locked') : t(locale, 'cust.unlock.default')}</span>
          </div>
          {#if bg.description}<p class="mt-2 text-sm leading-6 text-foam-200">{text(bg.description)}</p>{/if}
          <dl class="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
            {#if bg.music}<dt class="text-foam-500">{t(locale, 'cust.bg.music')}</dt><dd class="text-foam-200">{text(bg.music)}</dd>{/if}
            <dt class="text-foam-500">{t(locale, 'cust.bg.type')}</dt><dd class="text-foam-200">{bg.animated ? t(locale, 'cust.bg.animated') : t(locale, 'cust.bg.static')}</dd>
          </dl>
        </article>
      {/each}
    </div>
  </section>
</div>
