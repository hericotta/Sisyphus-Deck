<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import ClampText from '#lib/components/ClampText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  const RARES = ['5', '4', '3'] as const;

  // Limited banners repeat the standard pools. When a banner's pool is exactly
  // the union of earlier banners' pools, its list is folded and names them.
  const memberIds = (banner: any) => new Set(RARES.flatMap((rare) => (banner.pools[rare] ?? []).map((m: any) => `${rare}:${m.id}`)));
  let coveredBy = $derived.by(() => {
    const out: Record<string, any[]> = {};
    data.banners.forEach((banner: any, index: number) => {
      const own = memberIds(banner);
      if (!own.size) return;
      const parts = data.banners.slice(0, index).filter((other: any) => [...memberIds(other)].every((id) => own.has(id)));
      const union = new Set(parts.flatMap((other: any) => [...memberIds(other)]));
      if (parts.length && union.size === own.size) {
        // Prefer one identical earlier banner over a list of parts.
        const same = parts.find((other: any) => memberIds(other).size === own.size);
        out[banner.id] = same ? [same] : parts;
      }
    });
    return out;
  });
</script>

<svelte:head><title>{t(locale, 'gacha.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader domain="recruit" microLabel={t(locale, 'domain.recruit.micro')} title={t(locale, 'gacha.title')} description={t(locale, 'gacha.subtitle')} />

<SectionNav
  items={data.banners.map((banner: any) => ({ id: `banner-${banner.id}`, label: display(banner.name, locale).text ?? `#${banner.id}` }))}
  label={t(locale, 'common.onThisPage')}
/>

<div class="space-y-5">
  {#each data.banners as banner (banner.id)}
    {@const name = display(banner.name, locale).text ?? `#${banner.id}`}
    {@const desc = display(banner.description, locale).text}
    <section id={`banner-${banner.id}`} class="panel anchor-target p-4 sm:p-5">
      <div class="flex flex-wrap items-center gap-2">
        <Icon name="star" size={18} className="text-brass-300" />
        <h2 class="font-display text-lg text-foam-100">{name}</h2>
        <span class="chip">{banner.kind === 'tidemark' ? t(locale, 'nav.tidemarks') : t(locale, 'nav.characters')}</span>
      </div>
      {#if desc}<ClampText text={desc} {locale} class="mt-2 text-sm leading-6 text-foam-300" />{/if}
      <div class="mt-3 flex flex-wrap gap-2 text-xs">
        {#if banner.pity5}<span class="chip chip-ember">{tf(locale, 'gacha.pity5', { n: banner.pity5 })}</span>{/if}
        {#if banner.pity4}<span class="chip chip-gold">{tf(locale, 'gacha.pity4', { n: banner.pity4 })}</span>{/if}
        {#if banner.costItem}
          <span class="chip">{t(locale, 'gacha.cost')}: {display(banner.costItem.name, locale).text} ×{banner.costItem.num}{#if banner.costDiamond} / {formatNumber(banner.costDiamond, locale)}{/if}</span>
        {/if}
      </div>
      {#snippet pools()}
        <div class="mt-4 grid gap-3 lg:grid-cols-3">
          {#each RARES as rare (rare)}
            {@const members = banner.pools[rare] ?? []}
            {@const rate = display(banner.rates[rare], locale).text}
            <div class="rounded-lg border border-hull-600/60 bg-hull-900/40 p-3">
              <p class="text-xs font-semibold text-brass-300">{tf(locale, 'gacha.pool', { rare })}</p>
              {#if rate}<p class="mt-1 text-2xs leading-4 text-foam-500">{rate}</p>{/if}
              {#if members.length}
                <ul class="mt-2 flex flex-wrap gap-1.5">
                  {#each members as member (member.id)}
                    <li>
                      <a href={member.path} class="reward-chip gap-1.5 hover:border-brass-500/50 hover:text-brass-300 {member.image ? 'pl-1' : ''}">
                        {#if member.image}<span class="avatar-dot" aria-hidden="true"><img src={member.image} alt="" width="22" height="22" loading="lazy" decoding="async" /></span>{/if}
                        {display(member.name, locale).text ?? `#${member.id}`}
                      </a>
                    </li>
                  {/each}
                </ul>
              {:else}
                <p class="mt-2 text-2xs text-foam-500">—</p>
              {/if}
            </div>
          {/each}
        </div>
      {/snippet}
      {#if coveredBy[banner.id]}
        <details class="mt-4 rounded-lg border border-hull-600/60 bg-hull-900/30 px-3 py-2">
          <summary class="cursor-pointer text-xs text-foam-300">
            {tf(locale, 'gacha.samePool', { names: coveredBy[banner.id].map((other) => display(other.name, locale).text ?? `#${other.id}`).join(' + ') })}
          </summary>
          {@render pools()}
        </details>
      {:else}
        {@render pools()}
      {/if}
    </section>
  {/each}
</div>
