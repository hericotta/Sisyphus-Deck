<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';

  let { data, form }: { data: any; form: any } = $props();
  let locale: Locale = $derived(data.locale);
</script>

<svelte:head><title>{t(locale, 'admin.loginTitle')} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader
  domain="dock"
  microLabel={t(locale, 'domain.dock.micro')}
  title={t(locale, 'admin.loginTitle')}
  description={t(locale, 'admin.loginDesc')}
/>

<div class="mx-auto max-w-md">
  {#if !data.configured}
    <section class="panel relative p-4">
      <span class="pointer-events-none absolute left-0 top-0 h-4 w-4 border-l border-t border-brass-500/50" aria-hidden="true"></span>
      <span class="pointer-events-none absolute bottom-0 right-0 h-4 w-4 border-b border-r border-brass-500/50" aria-hidden="true"></span>
      <div class="flex items-start gap-2 rounded-md border border-brass-500/30 bg-brass-500/5 p-2.5 text-xs leading-5 text-brass-200">
        <Icon name="alert" size={15} className="mt-0.5 shrink-0" />
        <span>{t(locale, 'admin.loginNotConfigured')}</span>
      </div>
      <h2 class="mt-4 text-sm font-medium text-foam-100">{t(locale, 'admin.authSetup')}</h2>
      <p class="mt-1 text-xs leading-5 text-foam-400">{t(locale, 'admin.authSetupDesc')}</p>
      <a href="/admin" class="btn btn-ghost mt-4"><Icon name="arrow-left" size={14} /> {t(locale, 'admin.backToAdmin')}</a>
    </section>
  {:else}
    <section class="panel relative p-4">
      <span class="pointer-events-none absolute left-0 top-0 h-4 w-4 border-l border-t border-tide-500/50" aria-hidden="true"></span>
      <span class="pointer-events-none absolute bottom-0 right-0 h-4 w-4 border-b border-r border-tide-500/50" aria-hidden="true"></span>
      <p class="mb-3 flex items-center gap-2 font-mono text-2xs uppercase tracking-[var(--tracking-label)] text-foam-500">
        <span class="h-1.5 w-1.5 rounded-full bg-tide-400"></span>
        {t(locale, 'nav.dock')} · {t(locale, 'admin.auth')}
      </p>
      <form method="POST" action="?/login" class="space-y-3">
        <input type="hidden" name="redirect" value={data.redirectTo} />
        <label class="block">
          <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'admin.password')}</span>
          <input
            class="input"
            type="password"
            name="password"
            autocomplete="current-password"
            required
          />
        </label>
        <button class="btn btn-primary w-full" type="submit"><Icon name="lock" size={14} /> {t(locale, 'admin.signIn')}</button>
      </form>

      {#if form?.error}
        <div class="mt-3 rounded-md border border-crimson-500/40 bg-crimson-500/10 p-2 text-xs text-crimson-300" role="alert">
          {#if form.error === 'empty'}{t(locale, 'admin.loginEmpty')}
          {:else if form.error === 'invalid-credentials'}{t(locale, 'admin.invalidCredentials')}
          {:else if form.error === 'rate-limited'}{t(locale, 'admin.rateLimited')}
          {:else if form.error === 'not-configured'}{t(locale, 'admin.loginNotConfigured')}
          {:else}{form.error}{/if}
        </div>
      {/if}

      <p class="mt-3 text-2xs leading-5 text-foam-500">{t(locale, 'admin.sessionNote')}</p>
    </section>
  {/if}
</div>
