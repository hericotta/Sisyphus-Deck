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
  import { reading } from '#lib/reading.svelte';
  import { readTransfer, writeTransfer } from '#lib/transfer-code';
  import Icon from '#lib/components/Icon.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import ReadingBar from '#lib/components/ReadingBar.svelte';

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

  const PLANNER_KEY = 'planner.v1';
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

  function plan(): unknown[] {
    try {
      const saved = JSON.parse(localStorage.getItem(PLANNER_KEY) ?? '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  async function makeCode() {
    reading.load();
    code = await writeTransfer({ player: data.profile, reading: { read: [...reading.read], last: reading.last }, plan: plan() });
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
    if (found.plan.length) {
      try {
        localStorage.setItem(PLANNER_KEY, JSON.stringify(found.plan));
      } catch {
        /* storage full or blocked: the plan just isn't kept */
      }
    }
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
      <div class="ticket ticket-red flex flex-col items-center px-5 pb-6 pt-6 text-center">
        <span class="ticket-watermark" aria-hidden="true">ZEROERA</span>
        <p class="tape-label relative">{t(locale, 'site.title')}</p>
        <span class="profile-avatar">
          {#if r2Src(chosen?.iconSrc)}
            <img src={r2Src(chosen?.iconSrc)} alt="" width="112" height="112" decoding="async" />
          {:else}
            <Icon name="user" size={48} />
          {/if}
        </span>
        <p class="mt-3 max-w-full break-words font-display text-xl leading-tight text-white" translate="no">{shownName}</p>
        <span class="ticket-perf w-full" aria-hidden="true"></span>
        <p class="text-xs font-semibold uppercase tracking-wide text-white/85">{t(locale, 'profile.role')}</p>
      </div>
    </section>
    {#if data.sample && sample}
      <div class="mt-4 flex items-start gap-3">
        <Portrait src={data.sample.iconSrc} size={40} />
        <div class="min-w-0">
          <p class="text-xs font-semibold text-foam-300">{display(data.sample.name, locale).text}</p>
          <p class="tile mt-1 text-sm leading-6 text-foam-100">{withPlayerName(sample, locale, shownName)}</p>
        </div>
      </div>
    {/if}
  </div>

  <div class="min-w-0 space-y-5">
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
            <h2 class="mb-2 text-sm font-semibold text-brass-300">{group.label}</h2>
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
      <p class="text-sm {form?.result === 'empty' ? 'text-crimson-300' : 'text-foam-200'}" role="status">{form ? t(locale, `profile.${form.result}`) : ''}</p>
    </div>
    <p class="max-w-2xl text-xs leading-5 text-foam-400">{t(locale, 'profile.storage')}</p>
  </div>
</form>

<ReadingBar scripts={data.scripts} {locale} />

<section class="panel-flat mt-4 p-4 sm:p-5" aria-labelledby="profile-transfer">
  <h2 id="profile-transfer" class="section-title mb-1">{t(locale, 'profile.transfer')}</h2>
  <p class="max-w-2xl text-xs leading-5 text-foam-400">{t(locale, 'profile.transferDesc')}</p>
  <noscript><p class="mt-2 text-sm text-foam-200">{t(locale, 'profile.noScript')}</p></noscript>
  <div class="mt-4 grid gap-5 md:grid-cols-2">
    <div class="min-w-0">
      <button type="button" class="btn" disabled={!ready} onclick={makeCode}>{t(locale, 'profile.makeCode')}</button>
      {#if code}
        <label for="profile-code" class="mt-3 block text-xs font-medium text-foam-300">{t(locale, 'profile.code')}</label>
        <textarea id="profile-code" bind:this={codeField} class="input mt-1 h-24 resize-none break-all py-2 font-mono text-xs" readonly value={code}></textarea>
        <button type="button" class="btn mt-2" onclick={copyCode}>{t(locale, 'profile.copy')}</button>
      {/if}
    </div>
    <form onsubmit={restore} class="min-w-0">
      <label for="profile-paste" class="block text-xs font-medium text-foam-300">{t(locale, 'profile.paste')}</label>
      <textarea id="profile-paste" bind:value={pasted} class="input mt-1 h-24 resize-none break-all py-2 font-mono text-xs" placeholder="ZE1.…" autocomplete="off" spellcheck="false" aria-describedby="profile-paste-note"></textarea>
      <p id="profile-paste-note" class="mt-1 text-xs leading-5 text-foam-400">{t(locale, 'profile.planNote')}</p>
      <button type="submit" class="btn mt-2" disabled={!ready || !pasted.trim()}>{t(locale, 'profile.restore')}</button>
    </form>
  </div>
  <p class="mt-3 text-sm {transferNote === 'badCode' ? 'text-crimson-300' : 'text-foam-200'}" role="status">{transferNote ? t(locale, `profile.${transferNote}`) : ''}</p>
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
    width: min(100%, 15rem);
    margin-inline: auto;
    filter: drop-shadow(0 10px 16px rgb(196 29 59 / 0.28));
  }
  .profile-ticket .ticket {
    --notch-y: calc(100% - 3.6rem);
  }
  .profile-avatar {
    display: grid;
    place-items: center;
    overflow: hidden;
    width: 7rem;
    height: 7rem;
    margin-top: 1rem;
    border: 3px solid #fff;
    border-radius: 50%;
    background: rgb(0 0 0 / 0.25);
    color: #fff;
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
    display: block;
    width: 4rem;
    cursor: pointer;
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
