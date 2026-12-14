# ZeroERA design language adaptation

Date: 2026-12-08
Branch: `dev/zeroera-hosting`

## Repository and architecture inspected

- SvelteKit 3 / Svelte 5 / TypeScript.
- Tailwind CSS v4 with design tokens declared in `src/app.css` under `@theme`.
- Shared dark industrial palette: ink surfaces, ember red, gold, jade, sky and
  violet accents.
- Existing component conventions under `src/lib/components`.
- Existing entity-card, placeholder and manifest-backed asset resolver.
- Sidebar and topbar shell with a mobile drawer.
- Existing `prefers-reduced-motion` handling and visible focus ring.

## Official reference availability

The supplied HTML and CSS files from `https://zeroera.global/` are not present
in the repository. No file containing `--zr-bg-dark`, `Ephesis`, or `ZR Noto`
was found outside unrelated progress text.

The source-confirmed values used below are therefore the palette, typography
roles, navigation traits, card characteristics and interaction notes included
in the task. Missing details are marked as Wiki-specific provisional decisions
rather than invented official values.

## Confirmed source-derived tokens

| Token | Value | Use |
| --- | --- | --- |
| `--zr-bg-dark` | `#0D0F14` | Main background |
| `--zr-bg-primary` | `#1B1B1D` | Primary dark surface |
| `--zr-bg-light` | `#F2F2F2` | Light reading surface |
| `--zr-accent` | `#C41D3B` | Brand red |
| `--zr-accent-bright` | `#E2334F` | Interactive red |
| `--zr-accent-deep` | `#CB2043` | Strong emphasis |
| `--zr-text-light` | `#F6ECE3` | Warm light text |
| `--zr-text-white` | `#FFFFFF` | High contrast text |
| `--zr-text-dark` | `#313133` | Text on light surfaces |
| `--zr-text-muted` | `#A9A6A2` | Secondary text |
| `--zr-border-light` | `#D4D4D4` | Light separators |

## Provisional Wiki-specific decisions

These are not official brand values:

- `--color-zr-surface-raised: #202126`
- `--color-zr-surface-muted: #17181C`
- `--color-zr-accent-soft: #7E1830`
- `--shadow-card`, `--shadow-nav`
- Asymmetric entity-card radius: `0 1.125rem 0 1.125rem`
- Hero radius: `0 2rem 0 2rem`
- Light surface applied only to long-form story body content.
- CJK font stacks are language-aware but always retain Vietnamese-capable
  system fallbacks.

No new font was downloaded or bundled.

## Implemented foundations

`src/app.css` now includes:

- The official palette mapped into Tailwind theme tokens.
- Explicit Chinese and Japanese fallback stacks.
- Language-aware body font selection via `:lang()`.
- Heading balance and paragraph wrapping.
- `.zr-card`, `.zr-card-media`, `.zr-card-title`.
- `.zr-nav-active` with white navigation text, red state and subtle shadow.
- `.zr-hero` with asymmetric industrial corners.
- `.surface-light` for readable editorial content.
- Restrained `zr-rise` entrance animation, disabled by the existing
  reduced-motion rule.

## Components implemented or refined

- `EntityCard`: asymmetric geometry, card shadow, image hover scale `1.04`,
  red title hover, stable media container.
- `PageHeader`: display typography and restrained entrance animation.
- `Breadcrumbs`: new accessible, wrapping breadcrumb primitive.
- `Sidebar`: official-style active navigation treatment and `aria-current`.
- `Topbar`: darker translucent header shadow and red locale selector state.

Existing `EntityPlaceholder`, `SplashArt`, `FilterBar` patterns and the R2 asset
resolver were preserved.

## Pages refactored

- Home hero and featured-character cards.
- Character detail breadcrumbs.
- Tidemark detail breadcrumbs.
- Story detail breadcrumbs and light reading surface.

Other pages inherit the shared tokens and component changes. No route,
business logic, calculation, localization value or data contract was changed.

## Responsive viewport results

**BLOCKED.** Playwright is not installed, and no browser automation is
available in Termux. No screenshots were captured at 360, 375, 390, 430, 768,
1024, 1440 or 1920px.

What was verified:

- Production build succeeds.
- Route smoke checks pass at desktop dimensions.
- Layout uses wrapping breadcrumbs, fluid widths and existing single-column
  mobile grids.
- No fixed official-site pixel coordinates were copied.

Physical Android verification was not performed.

## Accessibility and performance

- Breadcrumbs use `nav`, `aria-label`, ordered list and `aria-current`.
- Sidebar links expose the current page.
- Existing focus-visible styling remains.
- Existing reduced-motion handling covers the new entrance animation.
- No new JavaScript dependency or font asset was added.
- Cards preserve stable media dimensions and lazy-loaded images.

## Build and tests

```text
svelte-check: 0 errors, 0 warnings
npm run build: PASS
Route smoke: PASS
  /, /characters, /characters/3001, /tide-scars, /tide-scars/300301,
  /items, /skills, /equipment, /enemies, /story, /story/avg-1,
  /database, /admin (303), /admin/login
Design marker checks:
  home zr-hero: 1
  home zr-card: 18
  story surface-light: 1
  story breadcrumb: 1
  character breadcrumb: 1
```

## Remaining limitations

- The official HTML/CSS files were not supplied in the repository.
- No screenshots or recordings were available for comparison.
- No Playwright or real Android viewport testing.
- Admin styling inherits foundations but was not individually redesigned.
- Several database list pages still use dense table layouts rather than fully
  bespoke card variants.
- Light-surface usage is intentionally limited to story reading.

## 2026-12-14 — Official palette and Vietnamese-capable type

Source: the repository's recorded inspection of the official site
(`docs/ui-ux/reference-analysis.md`) and of hsr.nanoka.cc
(`docs/NANOKA_UI_UX_ANALYSIS.md`). Neither site was reachable from this
session, so no new values were taken from them live.

- Surface ramp `hull-*` now starts at the official `--zr-bg-dark` `#0D0F14`
  and steps through `#17181C` / `#1B1B1D` (`--zr-bg-primary`) / `#232328`.
- Text ramp `foam-*` is warm: `#F6ECE3` (`--zr-text-light`) down to
  `#A9A6A2` (`--zr-text-muted`). `crimson-300` is the verified `#FF5A74`.
- Decorative teal (section bars, tile hover, background glow) became crimson
  or the official navy `#131B50`; teal stays only as a success/verified status.
- Typography: the official stack is `'ZR Noto Black'` over Noto Sans.
  Archivo Black had no Vietnamese subset, so diacritics fell back to another
  face. Display and body now use self-hosted `@fontsource-variable/noto-sans`
  (display at weight 900), which includes the Vietnamese subset; browsers only
  download the `unicode-range` subsets a page needs.
- Layout patterns adopted from the Nanoka analysis: a dense 3:4 roster grid
  (`EntityCard variant="roster"`, `EntityGrid columns="roster"`) for character
  and Tidemark lists, and a two-column detail hero (`EntityDetailLayout split`)
  with art on the left and identity, summary and key stats on the right.

## 2026-12-14 — Light theme and less technical presentation

Source: a saved snapshot of the official site supplied by the project owner.
Values taken from its CSS: cream `#F6ECE3`, white, alternating rows
`#F4F4F4`, text `#383838` / `#222`, muted `#8A8A8A`, hairlines `#D4D4D4` /
`#C9C4C4`, crimson `#C41D3B` / focus `#D6284B`, navy `#262B60` / `#131B50`.

- Themes are switched by `data-theme` on `<html>` (`dark` | `light`). An inline
  script in `src/app.html` applies the saved choice (`localStorage.theme`) or
  `prefers-color-scheme` before first paint; `ThemeToggle.svelte` in the top
  bar switches and saves it.
- Both themes share one token set. `html[data-theme='light']` in `app.css`
  remaps the ramps (hull = surfaces, foam = text, both invert) plus the accent
  text shades, rarity colours, shadows and decorative gradients. Components
  use only tokens, so a new component gets both themes without extra rules.
- Public pages no longer show raw identifiers: no `ID …` subtitles, source
  table names, provenance panels, raw JSON blocks, localisation keys,
  fallback-language badges, secondary-language names, record counts or
  monospace upper-case micro labels. The raw view stays on `/database`.
