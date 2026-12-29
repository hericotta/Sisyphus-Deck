# Design system

Visual language of the wiki (ZeroERA palette, typography, layout patterns) and the reference analysis it was derived from.

## Contents

- [ZeroERA design language adaptation](#zeroera-design-language-adaptation)
- [UI/UX Reference Analysis](#uiux-reference-analysis)

## ZeroERA design language adaptation


Date: 2026-12-08
Branch: `dev/zeroera-hosting`

### Repository and architecture inspected

- SvelteKit 3 / Svelte 5 / TypeScript.
- Tailwind CSS v4 with design tokens declared in `src/app.css` under `@theme`.
- Shared dark industrial palette: ink surfaces, ember red, gold, jade, sky and
  violet accents.
- Existing component conventions under `src/lib/components`.
- Existing entity-card, placeholder and manifest-backed asset resolver.
- Sidebar and topbar shell with a mobile drawer.
- Existing `prefers-reduced-motion` handling and visible focus ring.

### Official reference availability

The supplied HTML and CSS files from `https://zeroera.global/` are not present
in the repository. No file containing `--zr-bg-dark`, `Ephesis`, or `ZR Noto`
was found outside unrelated progress text.

The source-confirmed values used below are therefore the palette, typography
roles, navigation traits, card characteristics and interaction notes included
in the task. Missing details are marked as Wiki-specific provisional decisions
rather than invented official values.

### Confirmed source-derived tokens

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

### Provisional Wiki-specific decisions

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

### Implemented foundations

`src/app.css` now includes:

- The official palette mapped into Tailwind theme tokens.
- Explicit Chinese and Japanese fallback stacks.
- Language-aware body font selection via `:lang()`.
- Heading balance and paragraph wrapping.
- `.zr-nav-active` with white navigation text, red state and subtle shadow.
- `.zr-hero` with asymmetric industrial corners.
- `.surface-light` for readable editorial content.
- Restrained `zr-rise` entrance animation, disabled by the existing
  reduced-motion rule.

### Components implemented or refined

- `RosterCard` (3:4 art of a character or Tidemark) and `LinkTile` (icon or portrait,
  name, one line of facts, rarity strip) for every other list.
- `PageHeader`: display typography and restrained entrance animation.
- `Breadcrumbs`: new accessible, wrapping breadcrumb primitive.
- `Sidebar`: official-style active navigation treatment and `aria-current`.
- `Topbar`: darker translucent header shadow and red locale selector state.

Existing `EntityPlaceholder`, `SplashArt`, `FilterBar` patterns and the R2 asset
resolver were preserved.

### Pages refactored

- Home hero and featured-character cards.
- Character detail breadcrumbs.
- Tidemark detail breadcrumbs.
- Story detail breadcrumbs and light reading surface.

Other pages inherit the shared tokens and component changes. No route,
business logic, calculation, localization value or data contract was changed.

### Responsive viewport results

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

### Accessibility and performance

- Breadcrumbs use `nav`, `aria-label`, ordered list and `aria-current`.
- Sidebar links expose the current page.
- Existing focus-visible styling remains.
- Existing reduced-motion handling covers the new entrance animation.
- No new JavaScript dependency or font asset was added.
- Cards preserve stable media dimensions and lazy-loaded images.

### Build and tests

```text
svelte-check: 0 errors, 0 warnings
npm run build: PASS
Route smoke: PASS
  /, /characters, /characters/3001, /tidemarks, /tidemarks/300301,
  /items, /skills, /equipment, /enemies, /story, /story/avg-1,
  /database, /admin (303), /admin/login
Design marker checks:
  home zr-hero: 1
  home zr-card: 18
  story surface-light: 1
  story breadcrumb: 1
  character breadcrumb: 1
```

### Remaining limitations

- The official HTML/CSS files were not supplied in the repository.
- No screenshots or recordings were available for comparison.
- No Playwright or real Android viewport testing.
- Admin styling inherits foundations but was not individually redesigned.
- Several database list pages still use dense table layouts rather than fully
  bespoke card variants.
- Light-surface usage is intentionally limited to story reading.

### 2026-12-14 — Official palette and Vietnamese-capable type

Source: the repository's recorded inspection of the official site
and of hsr.nanoka.cc (see the reference analysis below). Neither site was reachable from this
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
  download the `unicode-range` subsets a page needs. `src/fonts.css` declares
  the large latin-ext file before the Vietnamese one, which covers the same
  letters in a tenth of the size.
- Layout patterns adopted from the Nanoka analysis: a dense 3:4 roster grid
  (`RosterCard` in `EntityGrid columns="roster"`) for character
  and Tidemark lists, and a two-column detail hero (`EntityDetailLayout split`)
  with art on the left and identity, summary and key stats on the right.

### 2026-12-14 — Light theme and less technical presentation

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

## UI/UX Reference Analysis


Cycle: `UIUX-20261209-01` · Base commit: `656a25a` · Locale used for inspection: English where available.

This document records what was actually inspected. It is not a screenshot gallery and it does not claim that a site was studied beyond the evidence below.

### 1. Method and evidence

- External pages were opened with the read-only web fetch tool; local Nanoka/ZeroERA snapshots were read directly from `/storage/emulated/0/Download/EI Source pages/` without modification.
- Rendered browser inspection was used for the ZeroERA app itself. Reference sites were not authenticated, crawled deeply or scraped at scale.
- No anti-bot or access control was bypassed.
- Local HTML snapshots are treated as evidence for layout/DOM patterns, not as a license to copy another project's visual identity.

### 2. Reference sources

| Reference | Strength studied | Evidence | Access status |
| --- | --- | --- | --- |
| Nanoka (`hsr.nanoka.cc`, `gi.nanoka.cc`) | Character database UX | Local snapshots: homepage, character list, character detail (Ellen), light-cone list/detail | **Inspected locally**; live fetch returned no inspectable body |
| Gachabase (`hsr.gachabase.net`, `gi.gachabase.net`) | Technical game data UX | Live homepage/changelog pages | **Inspected** |
| Lunaris (`lunaris.moe`) | Large-scale database UX | Live homepage | **Inspected** |
| HoYolab Wiki (`wiki.hoyolab.com/m/genshin`, `/m/hsr`) | Encyclopedia IA | Fetch returned no inspectable body | **BLOCKED** |
| ZeroERA Official | Brand identity | `EI/ei_dsp_1796739340630.html` (official React site snapshot) | **Inspected locally** |

#### Local Nanoka files inspected

- `ei_dsp_1796736592783.html` — Nanoka home
- `ei_dsp_1796738785609.html` — Characters listing
- `ei_dsp_1796738794407.html` — Character detail (Ellen)
- `ei_dsp_1796738806231.html` — Light Cones listing
- `ei_dsp_1796738812685.html` — Light Cone detail

#### Local ZeroERA official file inspected

- `ei_dsp_1796739340630.html` — official ZeroERA website, React 18 snapshot.

### 3. What each reference does well

#### Nanoka — character database UX

Observed on the local snapshots:

- A compact global shell: language selector, data-version selector, quick-access shortcuts, then category navigation.
- Character listing uses one search field plus faceted filters (Path, Element, Rating) and a reset action. Filters are visible rather than hidden behind a modal.
- Character detail uses a hero block, then a real ARIA tablist:
  - `role="tablist"` with `aria-label="Character detail sections"`.
  - Tabs: Overview, Story, Gallery.
  - Active tab uses `aria-selected="true"` and roving `tabindex`.
- Detail sections expose only the next useful layer: Level, base stats, Voice Cast, Ascension Materials, Skill Materials, Combat Skills, Bonus Ability, Total Stat Bonus, Eidolons, Recommended Build.
- Skill parameters are collapsed behind buttons with `aria-expanded` and `aria-controls`; the summary is readable before expanding.
- Recommended builds are grouped by purpose (Light Cones, Teams, Gear) rather than dumped into one list.

**Use for ZeroERA:** section-level tabs, progressive disclosure, filters that show their state, grouped recommendations.

#### Gachabase — technical game data UX

Observed live:

- A persistent category rail with icon + label for Characters, Light Cones/Weapons, Relics/Artifacts, Items, Tutorials and Archive.
- Category-specific subgroups instead of one flat menu.
- A changelog landing page with version filters and explicit diff links (`See Changes`) between revisions.
- Entity rows combine a thumbnail, name and a link to the diff view.
- Data version and revision identifiers are visible but de-emphasised in the footer of the navigation.

**Use for ZeroERA:** hierarchical navigation for large data sets, version/diff affordances, consistent icon+label vocabulary. Do not expose raw revision IDs in ordinary entity detail pages.

#### Lunaris — large-scale database UX

Observed live:

- Global navigation with many categories (Characters, Weapons, Artifacts, Living Beings, Materials, Quest Log, Achievements, Banners, Events, Endgames, Runs, Namecards, Tutorials).
- A prominent `Ctrl K` search entry point.
- Data version block with a countdown to the next update.
- “New in version” cards with compact character portraits and rarity.
- An endgame schedule card group.
- A “What changed” section showing old → new text and change counts.
- Latest community runs with compact stats.

**Use for ZeroERA:** unified search entry point, data freshness display, a change summary, compact entity cards. Keep ZeroERA's own brand and information model.

#### ZeroERA Official — brand identity

Observed from the official HTML snapshot:

- Cream/light text: `#f6ece3` (most frequent brand light).
- Neutral dark: `#383838`.
- Crimson family: `#d6284b`, `#c41d3b`, `#e2334f`, deep `#8f142b`-like values.
- Navy/deep surface family: `#262b60`, `#131b50`, `#0d164a`.
- Display typography: `'ZR Noto Black', 'Archivo Black', sans-serif`.
- Body/CJK stack includes `PingFang SC`, `Microsoft YaHei`, `Noto Sans SC`.
- The verified `ember-300` value is **`#FF5A74`**. The old `#F05A73` value is incorrect and must not be reintroduced.

**Use for ZeroERA:** this is the authority for palette, type voice and brand surfaces. Do not replace it with Nanoka/Gachabase/Lunaris palettes.

### 4. Reference hierarchy

| Need | Primary reference | Secondary |
| --- | --- | --- |
| Character journey and detail tabs | Nanoka | HoYolab (blocked) |
| Dense technical tables | Gachabase | Lunaris |
| Large-database navigation/search | Lunaris | Gachabase |
| Encyclopedia IA | HoYolab (blocked) | Lunaris |
| Brand, colour, type, surface | ZeroERA Official | none |

### 5. Problems in ZeroERA suggested by the comparison

- Public detail pages exposed raw JSON, provenance and internal IDs; reference sites keep those behind data/debug contexts.
- Character detail is a long single page with an anchor nav; the reference pattern is a smaller tab set plus progressive disclosure.
- Skill media is a placeholder; dimensions are present but asset mapping is incomplete.
- Listing pages lacked rarity badges until the current cycle fixed them.
- Navigation vocabulary is inconsistent between list, detail and sidebar contexts.
- The app has a data version model but does not foreground it on public pages.

### 6. Access limitations

- `hsr.nanoka.cc` and `gi.nanoka.cc` live pages returned no inspectable content to the fetch tool. Local snapshots were used instead.
- `wiki.hoyolab.com/m/genshin` and `/m/hsr` returned no inspectable content. **BLOCKED**; no claim is made about their current DOM.
- External pages were not tested at every breakpoint. Responsive claims for references are limited to what the returned markup showed.
- No reference site was modified.

### 7. Evidence index

- Local reference directory: `/storage/emulated/0/Download/EI Source pages/`
- ZeroERA official snapshot: `ei_dsp_1796739340630.html`
- Pattern catalogue: reference-pattern-library.md
- Design tokens: design-system.md
- Improvement backlog: improvement-backlog.md

## Official-site motifs (zeroera.global, checked 2026-12-16)

Recreated in CSS (no official UI images are copied):

| Official asset | Wiki class | Notes |
| --- | --- | --- |
| `reserve-*.webp` crimson pill button with white inner ring and ▶ | `.btn-primary` | inner ring via inset shadows, arrow via `::after` |
| `nav-active.webp` red tape behind the current nav item | `.rail-link[aria-current]` | ragged `clip-path` |
| `news/tab-on.webp` red bar under the current tab | `.tab-link[aria-current]::after` | |
| `count-label.webp` black tape label | `.tape-label` | page eyebrow in `PageHeader` |
| `ch` CV / Affiliation two-part tag | `.tag-pair` | role / formation / damage chips |
| `rw` milestone tickets | `.ticket` | side notches via mask, dotted perforation |
| `news/page-l/r.webp`, red current page dot | `.page-step`, `Pagination` | |
| `ft/frame.webp` dark footer | `.site-footer` | |
| light sections #f2f2f2 + blueprint grid | light `--color-hull-*`, body grid | 64px grid, `--grid-line` |
| Archivo Black numerals | `--font-num`, `.font-num` | Latin only: digits/ASCII, never localized text |

Added 2026-12-23, in `src/official.css` (components layer):

| Official element | Wiki class or component | Where |
| --- | --- | --- |
| Name behind the character, half filled, half outlined | `GhostWord.svelte`, `.ghost-word` | character and Tidemark hero, headers without a scene |
| Map contour lines | `ContourLines.svelte`, `.contour-lines` | the same boxes and single cards; inline SVG drawn for this site, because `img-src` allows no `data:` picture. The shape is on the page once (`ContourShape.svelte` in the layout), every copy points to it |
| Light disc with a rim | `.detail-hero-overlay` | character and Tidemark hero |
| Fine crossed lines around the name, crimson name | `.crosshair`, `.title-crimson` | character hero |
| "01/04 Character INFO" ticket | `.info-ticket` in `.hero-place` | every detail page: place of the record in its list (`placeOf`); on a phone over the scene of the header. Below 1024 px a character or Tidemark shows it above the name, in place of the type label, so that it never covers the art |
| Red-to-orange info tag | `.tag-pair` | role, formation, damage type |
| News label, numbered cards, "›››" | `.news-tag`, `.numeral`, `.chevrons` | home page, news, goals of the mini-games |
| Red ring with the tick running out of it | `.check-box.check-done` | "I have done this" marks; an option (hide, count) keeps the square `.check-box` |
| Thin rail with a node at its tip | `.progress-bar` | reading, checklists, planner |
| Reward tickets, stub with a number | `.reward-ticket`, `.goal-stub` | star rewards of the abyss, goals of the mini-games |
| Digits in the display face inside a sentence | `.digits` | counts such as 4/69; its font face covers "/" and the digits only |
| Grid with nodes, line with a diamond | `body`, `.section-title::after` | background, section titles |
| Card with map lines in its free corner, its number at the right | `.map-card` with `ContourLines`, `.map-card-number`, `.numbered-head` | single cards that open a page or a section; at most about eight on a page, never the tiles of a grid |
| Ticket stub with a code | `.chip.stage-stub`, `.stage-stubs` around lists of links, `ScriptLinks.svelte` | every stage code: stages, drops, dungeon floors, story parts |
| Torn slips | `.pity-ticket`, `.tear-head`, `.torn-ticket` | guarantees of the channels, heads of price and level tables, red goal tickets |
| Red half of a tag pair, followed by "›››" | `.tag-lead` | condition and effect, e.g. "2 pieces" |
| Two sides over a slanted cut | `.versus` | the two armies of Deck Defense |
| Small red diamond, red triangles, red foot bar | `.sub-head`, `.point-list`, `.topic` | headings under a section title, points of a list, boxes that fold out |
| Counts in the display digits | `.count` | behind section titles; a box of fixed size, because its font comes late |
| Ticket in two parts, torn between the notches | `.settings-head`, `.settings-body` | settings window; the languages turn on a wheel (`LanguagePicker.svelte`) whose middle row lies on a red stub like the current link of the side bar, and change with the button beside it |
| Latin word cut off by the edge of a red ticket | `.ticket-word` | settings window, crew card of the profile |
| Slip torn off along both long sides, numbered stubs, "or" between them | `ChoiceList.svelte` | everything the player may choose to say: story scripts, messages, crew talks, Tidemark openers. A line that is said is a bubble of its own, also when one person says several in a row; an option never is |
| Picture in a red ring | `PostCard.svelte` | posts of the crew (Moments), laid out like a social network. The data has no hour and no likes, so none are shown |

Phones show the same elements as a desktop, arranged for the width: the scene of a header is a band
across its top with the ticket on it (`.page-head-scene`), the red ticket of the home page and the
crew card of the profile lie flat. Do not hide one of them on phones without a reason.

Decorative words are Latin and drawn with `content: … / ''`, so they are not read out or found by a
search in the page. Print and `forced-colors` leave the decoration out.

## Logo (2026-12-26)

Our own drawing in the manner of the logo of the game, as the owner asked; no part of that logo is
copied. The outlines are in `src/lib/logo.ts`, the colours and sizes in `src/app.css`
(`.site-mark`, `.site-logo`), so it stays sharp at every size.

| Form | Component | Where |
| --- | --- | --- |
| Horizontal: flame, word, slit caption bar | `SiteLogo.svelte` | top of the menu, link previews |
| Square: S of two flames, starfish, bubbles | `SiteMark.svelte` | folded menu, home page |
| Square on a dark tile, without bubbles | `static/favicon.svg` | browser tab |

- What it takes from the game: strokes that lean 18 degrees, feet cut to a point, barbs at the end of
  the bars, long tails, one red flame beside black strokes, a starfish with a star in it, uneven
  bubbles, a caption bar with two slits.
- Flames `#cb2043` and `#ff5a74` in both themes. Everything else takes the colour of the text.
- The caption is text in the language of the page. After a change of an outline, change the favicon as
  well (`tests/logo.test.mjs` compares them) and build the link previews again
  (`scripts/assets/og-image.ts`).

## Drawn after the game (2026-12-24)

Drawn in CSS after screenshots of the interface of the game; none of its pictures are copied. The two
drawings, `src/drawings/compass.svg` and `chevrons.svg`, are our own and serve as masks. The colours
(`--frame-ground`, `--pill`, `--plate*`, `--slip*`) are in `src/game.css`, for both themes.

| Element of the game | Wiki class | Where |
| --- | --- | --- |
| Frame whose ground takes the colour of the rarity, bar at the foot | `.mat-tile`, `.portrait-rarity`, `.reward-chip-rarity` | materials, portraits, rewards |
| Red pill with a cream line, compass and chevrons | `.btn-primary` | the one main action of a view |
| Dark pill | `.btn` | other actions; `.btn-ghost` stays plain |
| Beige with dots: received | `.btn-done`, `.slip-done` | what has just been saved or is marked as done |
| Dark plate with dots; chosen: cream with a red right edge | `.chip-option`, `.floor-picker`, `.section-nav-link`, `.plate` | filters, floors, section bar, tabs. Use `.plate` on a button with `aria-selected` or `aria-pressed` |
| Ticket with a red edge and the reward on its stub | `.slips` > `.slip` > `.slip-main` + `.slip-stub` | missions, achievements. `.slip-row`: stub always at the right; `.slip-wide`: from 640 px |
| Round red bar | `.progress-bar` | reading, checklists, planner |
| Black band with a red line, one large corner | `.dialog-band`, `.dialog-corner`, `.settings-head` | level tables, quick search, settings |
| Red dot in a dark ring | `.range`, `.range-line` | sliders. A labelled one is a single line without a frame: name, track, value |
| Tilted star with two cuts | `.star` | every ★ in a text shown with `RubyText` |
| Round dark button with a thin ring | `.disc` | settings, profile, pages, previous and next, voice lines (`aria-pressed`) |
| White disc with a dark cross | `.disc.disc-close` | closing a window or a picture |
| Dark square button | `.key` | a button inside a panel; `.section-step` has the same ground |
| Red dot of a setting that is on | `.settings-switch` | music |
| Solid icons | `Icon.svelte`, drawn in `src/lib/icons.ts` | everywhere |

The icons are vector paths of our own on a 24 × 24 grid, solid like those of the game and coloured by
`currentColor`. To add one, write its path in `src/lib/icons.ts`; `tests/icons.test.mjs` fails when the
code names an icon that is not drawn, and when a drawing is no longer used. A section takes the icon
the game shows for the same feature (`src/lib/domain.ts`).

Never print a text that can hold ★ as `{text}`: use `<RubyText text={…} />`, which draws the star over
the character and keeps "5★" on one line. The character stays in the text for screen readers, search
and copying. Page titles, tooltips, `aria-label` and `<option>` hold plain text only and keep ★.

These replace the rail with a node, the red head of the settings window and the crimson chips
described above.

### Festive windows (2026-12-25)

The window of an announcement can carry a theme (`theme` in `src/lib/server/updates.ts`). It stays the
ticket in two parts, and only adds to it. For `christmas`: snow on the upper edge, a string of lights along
the tear line, a red ticket ground with the map lines, and a gift that opens on a ticket.

- Everything is drawn in `ChristmasScene.svelte` and `NewsPopup.svelte`; no pictures.
- What moves for good moves by `transform` and `opacity` only, and not under a `filter`.
- The end of every animation is the still picture, which is what visitors with reduced motion get.
- The decoration is `aria-hidden`, lets presses through, and says nothing the text does not.

## Screens of every size (2026-12-23)

Phone, tablet and desktop layouts use the Tailwind breakpoints. Everything outside that range is
in `src/screens.css`, which is not in a cascade layer and therefore wins over the utilities.

| Screen | Rule |
| --- | --- |
| From 2200 px (`3xl`) and 3000 px (`4xl`) | Wider content column (`--content-max`), more grid columns; lists of a name and a value in two columns (`row-pairs`, `table-pairs`) |
| Large in both directions (from 2400 × 1300, 3200 × 1800) | Larger root size; write sizes in rem so they follow |
| Televisions (`html[data-tv]`, set from the user agent in `app.html`) | Larger root size, thick focus marks for a remote control |
| Up to 500 px high | The top bar and section bars scroll away; menu and settings scroll as a whole |
| Up to 639 px wide | Settings window as wide as the page (`app.css`) |
| Up to 368 px wide | Settings window lined up with the screen edge |
| Up to 248 px wide (watches) | One column, search box on its own line |
| 680 to 1023 px wide | Art and level panel of a detail page side by side |
| Folded devices (`horizontal-` / `vertical-viewport-segments: 2`) | Columns meet at the fold, dialogs stay on one side of it |
| High contrast (`forced-colors: active`) | Slider bars, chosen items and the focus of sliders are drawn as lines |
| Slow screens (`update: slow`) | Same as reduced motion |
| Paper (`print`) | Light colours, no bars or menu |

### Long pages (2026-12-24)

Below 640 px a long page shows one section at a time, and a character page (below 1024 px) one of
its four parts. Nothing is left out: the sections are in the document at any width, `src/lib/parts.ts`
only marks those that are not shown, and wide screens and paper get the whole page.

| To | Do |
| --- | --- |
| Show one section at a time | `paged` on `SectionNav`, and the class `parts` on the element whose children are the sections (`.anchor-target` with an `id`) |
| Group the sections of a detail page | `parts` on `EntityDetailLayout`, and a `part` on each tab; the parts are the children with these ids |
| Link to a section | `/page#id` as before; the section, or the part that holds it, opens |
| List many small things | `columns="bag"` on `EntityGrid`: square picture over the name, four in a row on phones |
| Show a long table of numbers | Rows in steps with `.floor-picker`, on every width (`/player-level`) |
| Link to one entry of a page (`/tasks#task-main-1030`) | An `id` on the entry and `openNamedEntry()` (`src/lib/named-entry.ts`), which opens whatever keeps the entry back, scrolls to it and marks it with `data-named` |
| Open a section from a button | `go(id)` of the `SectionNav`, then scroll to the section (`/gacha`) |
| Fold a long list | `<details class="fold">`, with the entry the reader needs next open |

A bar of more than three sections is a button with the list behind it on phones, not a row to swipe.
Two or three sections share one row; a long name takes two lines. Pictures keep their square in every
list: a width in a phone rule goes to `span:not(.portrait)`, not to every `span` of a tile.
Without JavaScript the first section shows, and the list opens the others.

Running text stops at `--measure` (about 100 characters a line) at any width.

Checked in Chromium with emulated viewports, display features and user agents, not on the devices.
