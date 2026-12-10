# ZeroERA — Frontend & UI/UX Audit (Phase 4)

Generated: 2026-12-10 · Browser: headless Chromium 158 (Termux) over CDP ·
Harness: `qa/` Playwright suite · Design authority: `docs/ui-ux/design-system.md` (`DS-20261209-01`)

Browser evidence from this session:
- Full local QA run: **124 tests · 122 passed · 0 failed · 2 skipped · 0 blocked · 0 bugs**
  (40 pages discovered, 34 desktop + 6 mobile, **0 discovery anomalies**).
- Visual regression suite: **20/20 passed** (home, characters, equipment detail, story detail ×
  desktop 1440, desktop 1366, tablet 768, mobile 390, mobile 360) against Termux baselines.
- Accessibility suite: 3/3 passed (accessible names, one H1, unique IDs, image alt, obscured controls).
- Responsive suite: 5/5 passed (mobile navigation and overflow).

---

## Summary

| # | Severity | Finding |
|---|---|---|
| U-1 | **P2** | `ink-500` text fails WCAG AA for normal text: **3.15:1** on `ink-900`, **3.51:1** on `ink-950` (required 4.5:1). It is used for metadata at 10–11 px in **189** places (breadcrumbs, hints, counts, placeholders). |
| U-2 | P3 | Six uses of undefined theme tokens (`text-gold-200` ×2, `text-ember-200` ×4) silently produce no color, so warning/active/error text is not tinted. |
| U-3 | P3 | `.kicker` (10 px uppercase) uses `ember-400`, which measures **4.40:1** on `ink-950` — just below AA. `ember-300` (6.36:1) is the safe choice. |
| U-4 | P3 | Sidebar mobile close button is ~30×30 px (`p-1.5` + 18 px icon) and the desktop collapse button ~32 px high; the design system requires ≥44 px touch targets on mobile. |
| U-5 | P3 | Backlog items UX-014…UX-019 remain open (changelog view, filter-bar consistency, image lazy policy, spacing polish, motion tokens). They need evidence per item, not a blanket redesign. |

No P0/P1 UI defect was found in this session. The delivered UX-020/021 presentation layer, global
search, section tabs, detail headers and data-freshness work are all in place and verified.

---

## 1. Visual consistency

| Area | Assessment | Evidence |
|---|---|---|
| Palette & tokens | Strong: one theme in `src/app.css`, ZeroERA crimson/ink/cream identity | token audit; 3 hardcoded hex values only (Sidebar SVG gradient) |
| Typography | Display Archivo Black (self-hosted), body Noto/Inter, CJK locale-aware | `app.css:4-9,80-86,102-107` |
| Spacing / radius / shadows | Consistent utility classes and `--radius-*`/`--shadow-*` tokens | design system §4 |
| Undefined tokens | **6 occurrences** (U-2) | `grep -rn "gold-200\|ember-200" src` |
| Images | All `<img>` have `alt` (decorative placeholders use `alt=""`), fixed aspect ratios, lazy except hero | `EntityCard`, `SplashArt`, `EntityPlaceholder` |
| Loading / empty / error states | `EmptyState`, `+error.svelte`, search dialog states | components |
| Visual regression | 20/20 baselines match | `qa` visual suite |

## 2. User experience

- **Information hierarchy:** home has one H1, a hero, a 6-module nav and a search form; detail pages
  follow identity → stats → relationships → story via `DetailHeader` + section tabs.
- **Navigation:** sidebar (explore + reference groups, active `aria-current`), topbar with global
  search, breadcrumbs on detail routes, mobile drawer with Escape/scroll-lock/focus handling.
- **Search:** full `/search` page plus a shell dialog (Ctrl/Cmd+K, `/` shortcut, arrow-key
  navigation, loading/empty/error/retry, `aria-live` counts) verified by GS-001…GS-006.
- **Language switching:** dynamic registry (11 target languages; vi/en selectable today), keyboard
  focus model, `aria-current`, invalid locale rejected. QA locale tests pass for vi/zh/en/invalid.
- **Touch targets:** mostly compliant; two shell buttons below 44 px (U-4).
- **Feedback after actions:** form submissions show action results in `/admin`; locale switch
  redirects; search has explicit states.

## 3. Responsive design

| Viewport | Result |
|---|---|
| 360×800 (mobile-360) | passed (visual + responsive) |
| 390×844 (mobile) | passed |
| 768×1024 (tablet) | passed |
| 1366×768 (desktop-1366) | passed |
| 1440×900 (desktop) | passed |

No horizontal page overflow was detected; tables scroll inside `.table-wrap`; the character grid
stays three columns on mobile. Wide viewports are capped at `max-w-[1600px]`.

## 4. Accessibility

| Check | Result |
|---|---|
| Semantic HTML, one H1, heading order | passed (QA a11y) |
| Accessible names / form labels | passed |
| Image alt text | passed; decorative images `alt=""` |
| Duplicate IDs | none detected |
| Keyboard navigation (drawer, language menu, search dialog, section tabs) | implemented with roving focus / Escape / focus restore |
| Focus visibility | global `:focus-visible` 2 px ember outline |
| Reduced motion | `prefers-reduced-motion` CSS + splash falls back to still |
| Colour contrast | **U-1/U-3** are the failures; all other measured pairs pass (ink-100 16.45:1, ink-200 12.93:1, ink-300 7.91:1, ink-400 5.51:1, ember-300 6.36:1, jade-400 8.36:1) |

Measured contrast pairs (WCAG formula, implemented in this session):

| Pair | Ratio | AA verdict |
|---|---:|---|
| ink-100 on ink-950 | 16.45:1 | pass |
| ink-200 on ink-950 | 12.93:1 | pass |
| ink-300 on ink-950 | 7.91:1 | pass |
| ink-400 on ink-900 | 4.94:1 | pass |
| **ink-500 on ink-900** | **3.15:1** | **FAIL (normal text)** |
| **ink-500 on ink-950** | **3.51:1** | **FAIL (normal text)** |
| **ember-400 on ink-950** | **4.40:1** | borderline fail |
| ember-300 on ink-950 | 6.36:1 | pass |

## 5. Implementation decisions

| Finding | Decision | Rationale |
|---|---|---|
| U-1 | Lighten the single `ink-500` token `#6C6965 → #86837F` (4.56:1 on ink-900, 5.08:1 on ink-950) | One-line, fixes all 189 uses, keeps the muted hierarchy; 189 ad-hoc class edits would risk inconsistency |
| U-2 | Replace with the nearest defined token (`gold-300`, `ember-300`) | Restores the intended tint |
| U-3 | `.kicker` → `ember-300` | AA-compliant while staying on-brand |
| U-4 | Grow the mobile close/collapse hit areas to 44 px | Design-system requirement |
| U-5 | Do not restyle without per-item evidence | Backlog rule "evidence before redesign" |

Because U-1/U-3 intentionally change rendered colours, the Termux visual baselines must be
regenerated after the change (`QA_VISUAL_UPDATE=1 node run-qa.mjs --suite=visual`) and the new
baselines reviewed. They are platform-specific and explicitly excluded from the default suite.

The design system document is updated with these decisions.

---

## Verification

Browser commands: `QA_BASE_URL=http://127.0.0.1:3010 node run-qa.mjs --suite=all --no-production`
(124 tests) and `--suite=visual` (20 tests) against the Vite dev server, with headless Chromium
158 over CDP 9222. Static: token audit via `grep` + a Node contrast calculator, `grep` for `<img>`
without `alt`, `{@html}`, `aria-live`, `addEventListener` cleanup. Unverified: cross-browser
parity, real-device touch ergonomics, Core Web Vitals.
