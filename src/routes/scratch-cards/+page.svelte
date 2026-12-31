<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber, numberFormat } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import { averageReturn, profitChance, scratch } from '#lib/scratch';
  import Icon from '#lib/components/Icon.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import RewardList from '#lib/components/RewardList.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let tickets: any[] = $derived(data.cards.tickets);
  const text = (value: any) => display(value, locale).text ?? '';
  let title = $derived(text(data.cards.name));
  let currency = $derived(text(data.cards.currency.name));
  const percent = (share: number) => `${numberFormat(locale, 0, 4).format(share * 100)}%`;
  const roundPercent = (share: number) => `${numberFormat(locale, 0, 1).format(share * 100)}%`;

  let chosenId = $state(1);
  let ticket = $derived(tickets.find((entry) => entry.id === chosenId) ?? tickets[0]);
  let run = $state<ReturnType<typeof scratch> | null>(null);
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="modes" microLabel={t(locale, 'domain.modes.micro')} {title} description={tf(locale, 'scratch.subtitle', { currency })} />

<p class="mb-4 flex items-start gap-2 text-sm text-foam-300"><Icon name="info" size={16} className="mt-0.5 shrink-0" />{t(locale, 'scratch.closed')}</p>

<fieldset class="chip-group mb-4">
  <legend>{t(locale, 'scratch.kind')}</legend>
  <div class="chip-row">
    {#each tickets as entry (entry.id)}
      <label class="chip-option"><input type="radio" name="ticket" value={entry.id} bind:group={chosenId} onchange={() => (run = null)} /><span><RubyText text={text(entry.name)} /></span></label>
    {/each}
  </div>
</fieldset>

{#if ticket.howTo}
  <section class="panel mb-4 flow-root p-4">
    {#if r2Src(data.cards.screenSrc)}<img class="event-shot" src={r2Src(data.cards.screenSrc)} alt="" width="512" height="292" loading="lazy" decoding="async" />{/if}
    <h2 class="section-title mb-2">{t(locale, 'scratch.how')}</h2>
    <!-- The Chinese text is broken into lines to fit the card. -->
    <p class="text-sm leading-6 text-foam-100"><RubyText text={text(ticket.howTo).replaceAll('\n', '')} /></p>
    <!-- After UI.Scratch.ActRules, whose last sentence names another free item than the table: the table is shown. -->
    <p class="mt-2 text-xs leading-5 text-foam-400"><RubyText text={t(locale, 'scratch.howNote')} /></p>
  </section>
{/if}

<div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
  <section class="panel self-start overflow-x-auto p-0">
    <table class="w-full text-sm tabular-nums">
      <caption class="sr-only"><RubyText text={text(ticket.name)} /></caption>
      <thead class="text-2xs uppercase tracking-wide text-foam-500">
        <tr class="border-b border-hull-600/60">
          <th class="p-3 text-left">{t(locale, 'scratch.prize')}</th>
          <th class="p-3 text-right"><RubyText text={currency} /></th>
          <th class="p-3 text-right">{t(locale, 'drops.chance')}</th>
          {#if run}<th class="p-3 text-right">{t(locale, 'scratch.hits')}</th>{/if}
        </tr>
      </thead>
      <tbody>
        {#each ticket.prizes as prize, index (prize.rank)}
          <tr class="border-b border-hull-700/40 last:border-0">
            <td class="p-3 text-foam-100">{prize.amount ? tf(locale, 'scratch.rank', { n: prize.rank }) : t(locale, 'scratch.none')}</td>
            <td class="p-3 text-right {prize.amount > ticket.price ? 'text-brass-300' : 'text-foam-300'}">{prize.amount ? formatNumber(prize.amount, locale) : '—'}</td>
            <td class="p-3 text-right text-foam-300">{percent(prize.chance)}</td>
            {#if run}<td class="p-3 text-right text-foam-100">{formatNumber(run.hits[index], locale)}</td>{/if}
          </tr>
        {/each}
      </tbody>
    </table>
  </section>

  <div class="grid content-start items-start gap-4 md:max-lg:grid-cols-2">
    <section class="torn-ticket">
      <div class="ticket ticket-edge flex items-center gap-4 px-5 pb-3.5 pt-5">
        {#if r2Src(ticket.imageSrc)}<img src={ticket.imageSrc} alt="" width="336" height="436" decoding="async" class="h-28 w-auto shrink-0" />{/if}
        <h2 class="font-display text-xl"><RubyText text={text(ticket.name)} /></h2>
      </div>
      <div class="ticket ticket-edge ticket-bonus px-5 pb-6 pt-4">
        <dl class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 text-sm">
          {#each [['scratch.price', `${formatNumber(ticket.price, locale)} ${currency}`], ['scratch.limit', formatNumber(ticket.dailyLimit, locale)], ['scratch.average', roundPercent(averageReturn(ticket))], ['scratch.profit', roundPercent(profitChance(ticket))]] as const as [label, value] (label)}
            <dt><RubyText text={t(locale, label)} /></dt>
            <dd class="text-right font-bold tabular-nums">{value}</dd>
          {/each}
        </dl>
        <p class="mb-1.5 mt-4 text-sm">{t(locale, 'scratch.bonus')}</p>
        <RewardList rewards={[ticket.bonus]} {locale} />
      </div>
    </section>

    <section class="panel p-4">
      <h2 class="section-title mb-1">{t(locale, 'scratch.try')}</h2>
      <p class="mb-3 text-xs leading-5 text-foam-400">{t(locale, 'scratch.tryNote')}</p>
      <div class="flex flex-wrap gap-2">
        {#each [ticket.dailyLimit, 100, 1000] as cards (cards)}
          <button type="button" class="btn" onclick={() => (run = scratch(ticket, cards))}>{tf(locale, 'scratch.cards', { n: formatNumber(cards, locale) })}</button>
        {/each}
      </div>
      <div aria-live="polite">
        {#if run}
          <dl class="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 border-t border-hull-600/50 pt-3 text-sm tabular-nums">
            <dt class="text-foam-400">{t(locale, 'scratch.spent')}</dt><dd class="text-right text-foam-100">{formatNumber(run.spent, locale)}</dd>
            <dt class="text-foam-400">{t(locale, 'scratch.won')}</dt><dd class="text-right text-foam-100">{formatNumber(run.won, locale)}</dd>
            <dt class="text-foam-400">{t(locale, 'scratch.net')}</dt><dd class="text-right font-semibold {run.won >= run.spent ? 'text-jade-400' : 'text-crimson-300'}">{run.won >= run.spent ? '+' : '−'}{formatNumber(Math.abs(run.won - run.spent), locale)}</dd>
          </dl>
        {/if}
      </div>
    </section>
  </div>
</div>

<style>
  /* The chip of the reward is half transparent: on the red ticket it needs a ground of its own. */
  .ticket-bonus :global(.reward-chip) {
    background: var(--color-hull-850);
  }
</style>
