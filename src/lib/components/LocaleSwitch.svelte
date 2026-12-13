<script lang="ts">
  import { t, type Locale } from '#lib/i18n';

  type LocaleEntry = {
    code: string;
    label?: string;
    short?: string;
    nativeName?: string;
    htmlLang?: string;
    /** Registry entries without a UI catalog are shown, but cannot be selected. */
    ui?: boolean;
    /** LanguageOption eligibility flag from the Crowdin registry. */
    selectable?: boolean;
  };

  let {
    languages,
    current,
    redirectTo
  }: { languages: LocaleEntry[]; current: Locale; redirectTo: string } = $props();

  const nameOf = (entry: LocaleEntry) => entry.nativeName ?? entry.label ?? entry.code;
  const shortOf = (entry: LocaleEntry) => entry.short ?? entry.code.toUpperCase();
  const langOf = (entry: LocaleEntry) => entry.htmlLang ?? entry.code;
  const selectable = (entry: LocaleEntry) => entry.ui !== false && entry.selectable !== false;
</script>

<div
  class="flex items-center rounded-md border border-hull-600 bg-hull-900 p-0.5"
  role="group"
  aria-label={t(current, 'common.language')}
>
  {#each languages as item}
    {#if selectable(item)}
      <a
        href={`/api/locale/${item.code}?redirect=${encodeURIComponent(redirectTo)}`}
        class="rounded px-2 py-1.5 text-2xs font-semibold tracking-wide transition-[color,background-color,box-shadow] duration-[var(--duration-fast)] {current === item.code
          ? 'bg-crimson-500 text-white shadow-[0_0_14px_rgb(196_29_59/0.35)]'
          : 'text-foam-400 hover:bg-hull-800 hover:text-foam-100'}"
        title={nameOf(item)}
        aria-label={nameOf(item)}
        aria-current={current === item.code ? 'true' : undefined}
        hreflang={langOf(item)}
        lang={langOf(item)}
      >{shortOf(item)}</a>
    {:else}
      <span
        class="cursor-not-allowed rounded px-2 py-1.5 text-2xs font-semibold tracking-wide text-foam-500/50"
        title={nameOf(item)}
        aria-disabled="true"
        lang={langOf(item)}
      >{shortOf(item)}</span>
    {/if}
  {/each}
</div>
