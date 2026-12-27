<script lang="ts">
  /**
   * Every character in one strip, as on the left of the game's character screen: beside the page on
   * computers, behind a round button over the bar of sections on smaller screens. The next
   * character opens at the section being read.
   */
  import Icon from './Icon.svelte';
  import { t, type Locale } from '#lib/i18n';
  import { rarityLabel } from '#lib/format';
  import { roundHead, rosterPlate } from '#lib/hero-screen';

  type Member = { id: number; path: string; name: string; base: string; rarity: number };
  let { members, current, section = '', locale }: { members: Member[]; current: number; section?: string; locale: Locale } = $props();

  let open = $state(false);
  let list = $state<HTMLElement | null>(null);
  let me = $derived(members.find((member) => member.id === current));

  // The current one in the middle of the strip; only the strip itself scrolls.
  $effect(() => {
    void current;
    void open;
    const here = list?.querySelector<HTMLElement>('[aria-current]');
    if (!list || !here) return;
    list.scrollTo({ top: here.offsetTop - (list.clientHeight - here.offsetHeight) / 2, left: here.offsetLeft - (list.clientWidth - here.offsetWidth) / 2 });
  });

  /** Reading below the header: the link takes the section along. Before the router sees the click. */
  function keepSection(event: MouseEvent) {
    const link = (event.target as Element).closest('a');
    if (!link) return;
    const top = document.querySelector('.parts-wide')?.getBoundingClientRect().top ?? Infinity;
    link.hash = section && top < innerHeight * 0.4 ? section : '';
    open = false;
  }
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && (open = false)} />

<nav class="roster-strip" class:roster-strip-open={open} aria-label={t(locale, 'characters.roster')}>
  {#if me}
    <button type="button" class="roster-toggle" aria-expanded={open} aria-controls="roster-list" aria-label={t(locale, 'characters.roster')} onclick={() => (open = !open)}>
      <img src={rosterPlate(me.rarity)} alt="" width="94" height="100" decoding="async" />
      <img src={roundHead(me.base)} alt="" width="128" height="128" decoding="async" />
      <span><Icon name={open ? 'x' : 'swap'} size={11} /></span>
    </button>
  {/if}
  <ul id="roster-list" class="roster-list" bind:this={list} onclickcapture={keepSection}>
    {#each members as member (member.id)}
      <li>
        <a href={member.path} class="roster-head" aria-current={member.id === current ? 'page' : undefined} aria-label={`${member.name}, ${rarityLabel(member.rarity, locale)}`} title={member.name}>
          <img src={rosterPlate(member.rarity)} alt="" width="94" height="100" loading="lazy" decoding="async" />
          <img src={roundHead(member.base)} alt="" width="128" height="128" loading="lazy" decoding="async" />
        </a>
      </li>
    {/each}
  </ul>
</nav>
