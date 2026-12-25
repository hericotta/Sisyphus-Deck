<script lang="ts">
  // The horizontal logo: flame, word and the slit caption bar. All sizes are in em, where 1em is the
  // height of the letters (.site-logo in app.css). The caption is text, in the language of the page.
  import { t, type Locale } from '#lib/i18n';
  import { LOGO, MARK } from '#lib/logo';
  let { locale, className = '' }: { locale: Locale; className?: string } = $props();
</script>

<span class="site-logo {className}">
  <svg viewBox={LOGO.viewBox} aria-hidden="true">
    <g transform={LOGO.flame}>
      <path class="logo-flame" d={MARK.flame} />
      <path class="logo-echo" d={MARK.echo} />
    </g>
    <path d={LOGO.word} />
    <path d={LOGO.extra} />
  </svg>
  <span class="site-logo-caption"><i></i><i></i><span><b>{t(locale, 'site.subtitle')}</b></span></span>
</span>
