<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { enhance } from '$app/forms';
  import type { PageProps } from './$types';
  import { t, tf } from '#lib/i18n';
  import { display } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import { avatarGroups, avatarName } from '#lib/avatars';
  import { cleanName, NAME_LIMIT } from '#lib/player';
  import { PLAYER_WORDS, withPlayerName } from '#lib/player-name';
  import { checklist } from '#lib/checklist.svelte';
  import { loadOwned, loadPlans, saveOwned, savePlans } from '#lib/planner-store';
  import { reading } from '#lib/reading.svelte';
  import { readTransfer, writeTransfer } from '#lib/transfer-code';
  import ContourLines from '#lib/components/ContourLines.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import ReadingBar from '#lib/components/ReadingBar.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data, form }: PageProps = $props();
  let locale = $derived(data.locale);
  let title = $derived(t(locale, 'nav.profile'));

  // What the form holds; it starts again from the saved profile when that changes.
  let name = $derived(data.profile?.name ?? '');
  let avatar = $derived<string>(String(data.profile?.avatar ?? ''));
  let shownName = $derived(cleanName(name) || PLAYER_WORDS[locale] || PLAYER_WORDS.en);
  let groups = $derived(avatarGroups<any>(data.avatars, locale));
  let chosen = $derived(data.avatars.find((entry: any) => String(entry.id) === avatar) ?? null);
  let sample = $derived(data.sample && display(data.sample.text, locale).text);

  let ready = $state(false);
  let code = $state('');
  let pasted = $state('');
  let transferNote = $state<'copied' | 'restored' | 'badCode' | null>(null);
  let formElement: HTMLFormElement;
  let codeField = $state<HTMLTextAreaElement>();

  onMount(() => {
    reading.load();
    ready = 'CompressionStream' in window;
  });

  async function makeCode() {
    reading.load();
    checklist.load();
    code = await writeTransfer({
      player: data.profile,
      reading: { read: [...reading.read], last: reading.last },
      plan: loadPlans(),
      owned: loadOwned(),
      done: [...checklist.done]
    });
    transferNote = null;
    await tick();
    codeField?.select();
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      transferNote = 'copied';
    } catch {
      codeField?.select(); // not allowed: the text is selected for copying by hand
    }
  }

  async function restore(event: SubmitEvent) {
    event.preventDefault();
    const found = await readTransfer(pasted);
    if (!found) {
      transferNote = 'badCode';
      return;
    }
    reading.merge(found.reading);
    checklist.merge(found.done);
    if (found.plan.length) savePlans(found.plan);
    if (found.owned.size) saveOwned(found.owned);
    if (found.player) {
      name = found.player.name;
      avatar = String(found.player.avatar ?? '');
      await tick();
      formElement.requestSubmit();
    }
    pasted = '';
    transferNote = 'restored';
  }
</script>

<svelte:head>
  <title>{title} · {t(locale, 'site.title')}</title>
</svelte:head>

<PageHeader domain="profile" microLabel={t(locale, 'profile.role')} {title} description={t(locale, 'profile.subtitle')} />

<form
  method="POST"
  action="?/save"
  bind:this={formElement}
  class="profile"
  use:enhance={() =>
    ({ update }) =>
      update({ reset: false })}
>
  <div class="profile-side">
    <!-- The visitor's crew card, as the official red ticket. -->
    <section class="profile-ticket" aria-label={t(locale, 'profile.preview')}>
      <div class="ticket ticket-red profile-card">
        <ContourLines />
        <span class="ticket-word" data-word="PROFILE" aria-hidden="true"></span>
        <p class="tape-label relative">{t(locale, 'site.title')}</p>
        <span class="profile-avatar">
          {#if r2Src(chosen?.iconSrc)}
            <img src={r2Src(chosen?.iconSrc)} alt="" width="112" height="112" decoding="async" />
          {:else}
            <Icon name="user" size={48} />
          {/if}
        </span>
        <p class="profile-name crosshair" translate="no">{shownName}</p>
        <span class="ticket-perf w-full" aria-hidden="true"></span>
        <p class="text-xs font-semibold uppercase tracking-wide text-white/85">{t(locale, 'profile.role')}</p>
      </div>
    </section>
    {#if data.sample && sample}
      <div class="mt-4 flex items-start gap-3">
        <Portrait src={data.sample.iconSrc} size={40} />
        <div class="min-w-0">
          <p class="text-xs font-semibold text-foam-300"><RubyText text={display(data.sample.name, locale).text} /></p>
          <p class="tile mt-1 text-sm leading-6 text-foam-100"><RubyText text={withPlayerName(sample, locale, shownName)} /></p>
        </div>
      </div>
    {/if}
  </div>

  <div class="panel map-card min-w-0 space-y-5 p-4 sm:p-5">
    <ContourLines />
    <div>
      <label for="profile-name" class="section-title mb-2">{t(locale, 'profile.name')}</label>
      <input
        id="profile-name"
        name="name"
        class="input h-10 max-w-sm"
        bind:value={name}
        maxlength={NAME_LIMIT}
        placeholder={PLAYER_WORDS[locale] ?? PLAYER_WORDS.en}
        aria-describedby="profile-name-hint"
        autocomplete="nickname"
        spellcheck="false"
      />
      <p id="profile-name-hint" class="mt-1.5 text-xs leading-5 text-foam-400">{tf(locale, 'profile.nameHint', { n: NAME_LIMIT })}</p>
    </div>

    <fieldset class="min-w-0">
      <legend class="section-title mb-2">{t(locale, 'profile.avatar')}</legend>
      <div class="space-y-4">
        {#each groups as group, index (group.id)}
          <div>
            <h2 class="sub-head mb-2"><RubyText text={group.label} /></h2>
            <div class="avatars">
              {#if index === 0}
                <label class="avatar" title={t(locale, 'profile.avatarNone')}>
                  <input type="radio" name="avatar" value="" bind:group={avatar} class="sr-only" />
                  <span class="avatar-frame"><Icon name="user" size={26} /></span>
                  <span class="sr-only">{t(locale, 'profile.avatarNone')}</span>
                </label>
              {/if}
              {#each group.avatars as entry (entry.id)}
                {@const label = avatarName(entry, locale)}
                <label class="avatar" title={label}>
                  <input type="radio" name="avatar" value={String(entry.id)} bind:group={avatar} class="sr-only" />
                  <span class="avatar-frame"><img src={r2Src(entry.iconSrc)} alt="" width="64" height="64" loading="lazy" decoding="async" /></span>
                  <span class="sr-only">{label}</span>
                </label>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    </fieldset>

    <div class="flex flex-wrap items-center gap-3">
      <button type="submit" class="btn btn-primary h-10">{t(locale, 'profile.save')}</button>
      {#if data.profile}<button type="submit" formaction="?/remove" class="btn btn-ghost h-10">{t(locale, 'profile.remove')}</button>{/if}
      <p class="text-sm {form?.result === 'empty' ? 'text-crimson-300' : 'text-foam-200'}" role="status"><RubyText text={form ? t(locale, `profile.${form.result}`) : ''} /></p>
    </div>
    <p class="max-w-2xl text-xs leading-5 text-foam-400">{t(locale, 'profile.storage')}</p>
  </div>
</form>

<ReadingBar scripts={data.scripts} {locale} />

<section class="panel map-card mt-4 p-4 sm:p-5" aria-labelledby="profile-transfer">
  <ContourLines />
  <h2 id="profile-transfer" class="section-title mb-1"><RubyText text={t(locale, 'profile.transfer')} /></h2>
  <p class="max-w-2xl text-xs leading-5 text-foam-400"><RubyText text={t(locale, 'profile.transferDesc')} /></p>
  <noscript><p class="mt-2 text-sm text-foam-200">{t(locale, 'profile.noScript')}</p></noscript>
  <div class="transfer mt-4">
    <div class="min-w-0">
      <button type="button" class="btn" disabled={!ready} onclick={makeCode}>{t(locale, 'profile.makeCode')}</button>
      {#if code}
        <label for="profile-code" class="mt-3 block text-xs font-medium text-foam-300">{t(locale, 'profile.code')}</label>
        <textarea id="profile-code" bind:this={codeField} class="input mt-1 h-24 resize-none break-all py-2 font-mono text-xs" readonly value={code}></textarea>
        <button type="button" class="btn mt-2" onclick={copyCode}>{t(locale, 'profile.copy')}</button>
      {/if}
    </div>
    <span class="chevrons text-lg max-md:hidden" aria-hidden="true"></span>
    <form onsubmit={restore} class="min-w-0">
      <label for="profile-paste" class="block text-xs font-medium text-foam-300">{t(locale, 'profile.paste')}</label>
      <textarea id="profile-paste" bind:value={pasted} class="input mt-1 h-24 resize-none break-all py-2 font-mono text-xs" placeholder="ZE1.…" autocomplete="off" spellcheck="false" aria-describedby="profile-paste-note"></textarea>
      <p id="profile-paste-note" class="mt-1 text-xs leading-5 text-foam-400"><RubyText text={t(locale, 'profile.planNote')} /></p>
      <button type="submit" class="btn mt-2" disabled={!ready || !pasted.trim()}>{t(locale, 'profile.restore')}</button>
    </form>
  </div>
  <p class="mt-3 text-sm {transferNote === 'badCode' ? 'text-crimson-300' : 'text-foam-200'}" role="status"><RubyText text={transferNote ? t(locale, `profile.${transferNote}`) : ''} /></p>
</section>

<style>
  .profile {
    display: grid;
    gap: 1.5rem;
  }
  @media (min-width: 768px) {
    .profile {
      grid-template-columns: 15rem minmax(0, 1fr);
      gap: 2rem;
    }
    .profile-side {
      position: sticky;
      top: calc(var(--topbar-height-lg) + 1rem);
      align-self: start;
    }
  }
  .profile-ticket {
    width: min(100%, 26rem);
    margin-inline: auto;
    filter: drop-shadow(0 10px 16px rgb(196 29 59 / 0.28));
  }
  /* Phones: the card lies flat, the picture beside the name. */
  .profile-card {
    --notch-y: 50%;
    --contour: rgb(255 255 255 / 0.14);
    --crosshair: rgb(255 255 255 / 0.6);
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: 1.25rem;
    justify-items: start;
    overflow: hidden;
    padding: 1.375rem 1.375rem 1.5rem;
  }
  .profile-card > :global(*) {
    grid-column: 2;
  }
  .profile-name {
    margin-top: 0.75rem;
    max-width: 100%;
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: 900;
    line-height: 1.2;
    overflow-wrap: break-word;
    color: #fff;
  }
  /* A light disc with a rim, as behind the characters. */
  .profile-avatar {
    display: grid;
    grid-area: 1 / 1 / span 4;
    place-items: center;
    align-self: center;
    overflow: hidden;
    width: 6.5rem;
    height: 6.5rem;
    border: 3px solid #fff;
    border-radius: 50%;
    outline: 1px solid rgb(255 255 255 / 0.5);
    outline-offset: 4px;
    background: rgb(0 0 0 / 0.25);
    color: #fff;
  }
  @media (max-width: 23rem) {
    .profile-card {
      column-gap: 1rem;
      padding-inline: 1.25rem 1rem;
    }
    .profile-avatar {
      width: 5rem;
      height: 5rem;
    }
    .profile-name {
      font-size: 1.1875rem;
    }
  }
  @media (min-width: 768px) {
    .profile-ticket {
      width: 15rem;
    }
    .profile-card {
      --notch-y: calc(100% - 3.6rem);
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 1.5rem 1.25rem;
      text-align: center;
    }
    .profile-avatar {
      width: 7rem;
      height: 7rem;
      margin-top: 1.25rem;
      align-self: auto;
    }
    .profile-name {
      margin-top: 1.125rem;
    }
  }
  /* Two steps: make the code here, paste it there. */
  .transfer {
    display: grid;
    gap: 1.25rem;
  }
  .transfer > form {
    border-top: 1px dashed color-mix(in oklab, var(--color-foam-500) 70%, transparent);
    padding-top: 1.25rem;
  }
  @media (min-width: 768px) {
    .transfer {
      grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    }
    .transfer > form {
      border: 0;
      padding: 0;
    }
  }
  .profile-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .avatars {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(4rem, 1fr));
    gap: 0.625rem;
  }
  .avatar {
    position: relative;
    display: block;
    width: 4rem;
    cursor: pointer;
  }
  /* A red seal with a tick on the chosen one. */
  .avatar:has(input:checked)::before,
  .avatar:has(input:checked)::after {
    content: '';
    position: absolute;
    right: -0.125rem;
    bottom: -0.125rem;
    z-index: 1;
    width: 1.375rem;
    height: 1.375rem;
    border: 2px solid var(--color-hull-850);
    border-radius: 50%;
    background: var(--color-crimson-500);
  }
  .avatar:has(input:checked)::after {
    border-color: transparent;
    background: #fff content-box;
    clip-path: polygon(28% 52%, 36% 44%, 46% 54%, 66% 32%, 74% 40%, 46% 70%);
  }
  .avatar-frame {
    display: grid;
    place-items: center;
    overflow: hidden;
    width: 4rem;
    height: 4rem;
    border: 2px solid color-mix(in oklab, var(--color-hull-600) 90%, transparent);
    border-radius: 50%;
    background: var(--color-hull-900);
    color: var(--color-foam-300);
    transition: border-color var(--duration-fast);
  }
  .avatar-frame img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .avatar:hover .avatar-frame {
    border-color: var(--color-foam-500);
  }
  .avatar input:checked + .avatar-frame {
    border-color: var(--color-crimson-500);
    box-shadow: 0 0 0 2px var(--color-crimson-500);
  }
  .avatar input:focus-visible + .avatar-frame {
    outline: 2px solid var(--color-foam-100);
    outline-offset: 4px;
  }
</style>
