# ZeroERA — Architecture & Code Quality Audit (Phase 2)

Generated: 2026-12-10 · Scope: `src/**`, `vite.config.ts`, `tsconfig.json`, `package.json`,
dependency tree. Read-only audit; no source file was modified to produce it.

Baseline at audit time: `svelte-check` **0 errors / 0 warnings**, `npm test` **141 pass / 0 fail /
1 skipped**, `npm audit` **0 vulnerabilities** (prod and full).

---

## Summary (most important findings)

| # | Severity | Finding |
|---|---|---|
| A-1 | **FIXED** | Normalized data boundary was fully untyped: `src/lib/server/data.ts` returned `any` for all 16 entities. Now `src/lib/types/normalized.ts` defines `LocalizedValue`, `Provenance`, `NormalizedRecord<Id>` and per-entity types wired into every accessor (unknown fields stay permissive for incremental typing). `svelte-check` 0/0, build and 39/39 smoke pass. |
| A-2 | P2 | List-loader logic (haystack → filter → sort → paginate) is duplicated across **11** `+page.server.ts` files. The haystack normalization is now shared (`src/lib/search-text.ts`, ENG-019); the remaining filter/sort/paginate skeleton differs per route and a full abstraction was judged unjustified without repeated defects (deferred, see `REFACTORING_PLAN.md` ENG-009). |
| A-3 | **P2** | Three security-sensitive server modules are `.js` with `checkJs: false`, so they are **not type-checked**: `admin-auth.js`, `import-analysis.js`, `rust-operations.js`. |
| A-4 | **P3** | `src/lib/i18n.ts` is a 1,916-line / 88 KB monolith holding three full dictionaries. |
| A-5 | **P3** | `languageOptions()` rebuilds its array on every call; `hooks.server.ts` calls `isAvailableLocale()` per request. Negligible today, trivially memoizable. |
| A-6 | **P3** | `createLoginLimiter`'s `Map` only prunes an entry when that key is queried again; unbounded growth under many distinct client addresses. |
| A-7 | **P3** | `search()` sorts the full match set on every query before slicing to the limit. Fine at 2,573 docs; note for scale. |
| A-8 | **P3** | `export type Locale = string` weakens every locale-aware signature; `MESSAGE_LOCALES` is hardcoded to 3 while the language registry is dynamic (acceptable fallback today). |
| A-9 | **P3** | `strict-transport-security` is sent on plain-HTTP responses too (ignored by browsers, but semantically wrong). |
| A-10 | **P3** | Minimal CSP (`frame-ancestors`, `base-uri`, `object-src` only) — no `default-src`/`script-src`; a hardening opportunity, not a regression. |

---

## 1. Architecture findings

| ID | Severity | Location | Problem | Evidence | Recommended fix |
|---|---|---|---|---|---|
| A-1 | P2 | `src/lib/server/data.ts:33-143` | Untyped read-model boundary | Every accessor is `any`; e.g. `getCharacters(): any[]`, `getMeta(): any`. Normalized JSON shapes are only documented in `README.md`. | Add `src/lib/types/normalized.ts` with interfaces (`Character`, `Skill`, `Enemy`, `StoryEntry`, `LocalizedValue`, `Provenance`, `Meta`…) and type the accessors. Incrementally: start with the entities used by typed routes. Risk: medium (errors may surface real shape mismatches). |
| A-2 | P2 | 11 × `src/routes/*/+page.server.ts` | Duplicated list pipeline | `characters/+page.server.ts:5-20` defines `haystack()`; `skills/+page.server.ts:5` defines its own variant. Each loader repeats filter → sort → `paginate(filtered, …, 24)`. | Extract `src/lib/server/list-loader.ts` with `createListLoader({ items, haystack, facets, sorters })`. Migrate route by route, asserting identical query results. Risk: medium. |
| A-3 | P2 | `tsconfig.json:5` (`checkJs: false`) | Server JS not type-checked | `admin-auth.js` (213 lines, auth), `import-analysis.js` (290), `rust-operations.js` (274) contain no type errors today only because they are never checked. | Enable `checkJs` for `src` (try it; fix surfaced issues), or convert the three modules to `.ts` with JSDoc→TS types. Auth change requires `npm run test:auth` after. Risk: medium. |
| A-10 | P2/P3 | `src/hooks.server.ts:28-31` | Weak CSP | Only `frame-ancestors 'none'; base-uri 'self'; object-src 'none'`. No `default-src`/`script-src`/`img-src`. | Add a CSP using SvelteKit `csp` config (hashes/nonces) rather than hand-setting a header, then verify inline scripts still run in the QA suite. Risk: high to get wrong; do as a separate reviewed batch. |
| A-9 | P3 | `src/hooks.server.ts:32` | HSTS always set | Header is added to HTTP responses as well. | Set only when `event.url.protocol === 'https:'` or behind a trusted proxy. Risk: low. |
| A-5 | P3 | `src/lib/languages.ts:65-118` | Repeated derivation | `languageOptions()` is called by `availableLocaleCodes()`/`isAvailableLocale()`/`languageOption()`; `hooks.server.ts:8` runs `isAvailableLocale()` on every request. | Memoize the registry-derived arrays at module scope (it is static per build). Risk: low. |
| A-6 | P3 | `src/lib/server/admin-auth.js:162-212` | Unbounded limiter map | Expired entries are removed only when the same key is queried. | Prune on insert when `attempts.size` exceeds a cap, or sweep expired entries periodically. Risk: low. |
| A-7 | P3 | `src/lib/server/data.ts:223-226` | Full sort per search | Sorts all matches, then slices. | Use a bounded top-k selection if the index grows. Not worth changing at 2,573 docs. Risk: low. |
| A-4 | P3 | `src/lib/i18n.ts` | Monolithic dictionary | 1,916 lines; `vi` (line 10), `en` (634), `zh` (1256), helpers (1878+). | Split into `src/lib/i18n/{vi,en,zh,index}.ts` re-exported from `#lib/i18n`. Pure move; risk: low, verify with `svelte-check` + build. |
| A-8 | P3 | `src/lib/i18n.ts:1`, `8`; `src/lib/languages.ts` | Weak locale typing | `type Locale = string`; `MESSAGE_LOCALES = ['vi','en','zh']` hardcoded while registry is dynamic. | Acceptable: unknown selectable locales fall back to English in `t()`. Document it; optionally derive `MESSAGE_LOCALES` from the dictionary object. Risk: low. |

### What is already well-designed

- **Clean layering and acyclic dependencies.** Routes → components → `#lib`; server loaders →
  `#lib/server/data` → generated JSON. No client import of server modules (`src/lib/server/` is
  isolated, and SvelteKit enforces it).
- **No global state library.** URL + cookie + local runes only; state ownership is explicit.
- **Server data caching.** `readJson()` parses each file once per process and caches it; the search
  index is lowercased once (`data.ts:173-187`).
- **Event-listener lifecycle.** All five `addEventListener` sites have matching cleanup returned
  from `$effect` (`GlobalSearch`, `LanguageSelector`, `SplashArt`, `+layout.svelte`).
- **Path containment.** `getRawTable()` resolves and verifies the path stays inside the table
  directory (`data.ts:149-157`).
- **Error handling.** Detail loaders consistently `throw error(404, …)`; the search API caps input
  length and returns a structured 503 on failure; no unhandled `.then()` chains and no
  `console.log` in `src`.
- **Type discipline in Svelte/TS code.** No `@ts-ignore` / `@ts-expect-error` anywhere; `strict: true`.
- **No `{@html}` anywhere** → no template XSS surface.
- **Small, single-purpose detail loaders** (9 lines each) and a mature shared component library.

---

## 2. Code-quality findings

| ID | Severity | Location | Problem | Evidence |
|---|---|---|---|---|
| Q-1 | P2 | `src/lib/server/data.ts` | `any` erases the data contract | 33 occurrences; see A-1 |
| Q-2 | P3 | `src/routes/admin/+page.svelte`, `characters/[id]/+page.svelte`, `story/[slug]/+page.svelte` | `any`-typed props/data in views | 8/6/5 occurrences respectively; typically page data passed from loaders |
| Q-3 | P3 | `src/lib/i18n.ts` | 88 KB module; slow to navigate/review | A-4 |
| Q-4 | P3 | `src/routes/characters/[id]/+page.svelte` (384), `admin/+page.svelte` (378), `GlobalSearch.svelte` (366) | Borderline "large view" files | Below the 400-line threshold; no god component. Track only. |
| Q-5 | P3 | `src/lib/format.ts`, `entity-display.ts`, `attribute-registry.ts` | Three overlapping presentation helpers | Introduced deliberately by UX-020/021; keep unless a concrete duplication is proven. |

No dead code, unused imports, duplicate functions, fragile parsing or missing validation were
confirmed in the inspected application code. `svelte-check` reports none.

---

## 3. Dependency audit

Runtime dependencies: `@fontsource/archivo-black` (self-hosted display font) and `fflate` (ZIP
dry-run). Dev dependencies: SvelteKit 3, Svelte 5, Vite 8, TypeScript 6, Tailwind 4,
`svelte-check`, `@types/node` 24, both adapters.

| Check | Result |
|---|---|
| Known vulnerabilities (`npm audit`, prod + full) | **0** |
| Unused dependencies | none found (both adapters are referenced by `vite.config.ts` / `package.json` scripts; `@types/node` is used by `tsconfig`) |
| Duplicate packages | none found in the direct dependency set |
| Bundle-heavy runtime deps | none (`fflate` is only imported by the admin ZIP path; the font is one display face) |
| Node/engine compatibility | Node 24 verified; `@types/node` 24; `netlify.toml` pins `NODE_VERSION=24` |

**Recommendation:** no upgrades are justified without a specific need. Versions are current
(`^` ranges) and `package-lock.json` is committed. Do not "upgrade for its own sake".

---

## 4. Prioritized recommendations

1. **A-3** (cheap, high safety): enable `checkJs` for `src` or convert server modules to TS.
2. **A-5** (tiny, zero risk): memoize `languageOptions()`.
3. **A-6** (small): bound the login-limiter map.
4. **A-9** (small): set HSTS only on HTTPS.
5. **A-4** (mechanical): split `i18n.ts`.
6. **A-1** (larger): introduce normalized-data types, starting with entities used by typed routes.
7. **A-2** (larger): extract the shared list loader once A-1 exists.
8. **A-10** (needs care): CSP hardening via SvelteKit's CSP configuration, verified by QA.

---

## Verification

Commands used: `npm run check` (0/0), `npm test` (141/0/1), `npm audit` (0 vulns), `git ls-files`,
`find src -type f`, `wc -l` on `src/**`, `grep -rn` for `: any`, `@ts-ignore`, `@ts-expect-error`,
`console.log`, `TODO/FIXME`, `addEventListener`, `{@html`, `<img` (multi-line inspected with `-A8`),
`#RRGGBB` literals, and `diff` between list loaders. Runtime files were read directly
(`data.ts`, `hooks.server.ts`, `admin-auth.js`, `languages.ts`, `+layout.*`, `vite.config.ts`,
`tsconfig.json`, `app.css`).
