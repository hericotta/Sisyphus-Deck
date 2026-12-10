# ZeroERA — Refactoring Plan (Phase 6)

Generated: 2026-12-10 · Derived from the architecture, data, UI/UX, performance and security
audits. Every task has an ID, priority, severity, affected files, root cause, solution, expected
outcome, dependencies, test criteria and status. Status is tracked live in
`ENGINEERING_PROGRESS.md`.

Legend: **P0** stop-the-line · **P1** high value · **P2** medium · **P3** polish.

---

## Principles applied

Preserve behavior, public routes, data IDs, localization keys, existing deployment compatibility and
tests. Prefer small, reviewable batches. Do not rewrite working subsystems. Do not upgrade
dependencies without a concrete need. Keep the existing design identity.

---

## Batch 1 — High value, low risk (implement now)

| ID | Pri | Sev | Task | Files | Root cause | Solution | Expected outcome | Deps | Test criteria | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| ENG-001 | **P1** | High | Home route serializes unused data | `src/routes/+page.server.ts` | Loader returns 6 full character + 6 full story records; the page renders neither | Delete the unused loads; return `{ meta }` | Home HTML 917 KB → ~100 KB (−89%) | none | `npm test`, `npm run check`, home HTTP 200, byte size re-measured, QA `NAV-001`/discovery pass | TODO |
| ENG-002 | P3 | Low | Undefined Tailwind color tokens silently do nothing | `Sidebar.svelte:114`, `admin/login/+page.svelte:21`, `LanguageSelector.svelte:128`, `admin/+page.svelte:69,282,304` | `text-gold-200` / `text-ember-200` are not in the theme, so no CSS is emitted | Map to the nearest defined token (`gold-300`, `ember-300`) | Warning/active/error text is actually tinted | none | `grep` shows no undefined tokens; built CSS contains the classes; visual QA pass | TODO |
| ENG-003 | P3 | Low | `languageOptions()` re-derived per call (per request in hooks) | `src/lib/languages.ts` | Pure function over static registry re-runs on every call | Memoize the derived array at module scope | Same behavior; less per-request work | none | `npm test` (language-registry), `npm run check` | TODO |
| ENG-004 | P3 | Low | Login limiter map unbounded | `src/lib/server/admin-auth.js` | Expired keys are removed only when re-queried | Prune expired entries when inserting beyond a cap | Bounded memory | none | `tests/admin-auth.test.mjs` | TODO |
| ENG-005 | P3 | Low | HSTS emitted on HTTP responses | `src/hooks.server.ts:32` | Header set unconditionally | Set only for `https:` (or trusted forwarded proto) | Semantically correct headers | none | smoke test headers over HTTP; no HSTS assertion breaks | TODO |
| ENG-006 | P2 | Medium | Server `.js` modules are not type-checked | `tsconfig.json` (`checkJs:false`), `src/lib/server/*.js` | JS allowed but unchecked | Try `checkJs: true`; fix surfaced issues, or convert modules to `.ts` | Type safety on auth/import-analysis/rust-ops | none | `npm run check` 0/0, `npm test`, `npm run test:auth` | TODO |

## Batch 2 — Structural improvements (after Batch 1 is green)

| ID | Pri | Sev | Task | Files | Root cause | Solution | Expected outcome | Deps | Test criteria | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| ENG-007 | P3 | Low | `i18n.ts` 1,916-line monolith | `src/lib/i18n.ts` → `src/lib/i18n/*` | Three dictionaries + helpers in one file | Split per locale, re-export from `#lib/i18n` | Smaller reviewable modules | Batch 1 | `npm run check`, build, all routes render same strings | TODO |
| ENG-008 | P2 | Medium | Untyped normalized data boundary | `src/lib/server/data.ts`, new `src/lib/types/normalized.ts` | Accessors return `any` | Add interfaces for the most-used entities and type accessors incrementally | Compile-time shape safety | Batch 1 | `npm run check` 0/0 after each entity | TODO |
| ENG-009 | P2 | Medium | Duplicated list-loader pipeline | 11 × `src/routes/*/+page.server.ts`, new `src/lib/server/list-loader.ts` | Copy-paste of haystack/filter/sort/paginate | Extract a shared helper; migrate route by route asserting identical results | One implementation | ENG-008 | `tests/pagination.test.mjs`, QA module tests, manual query comparison | TODO |
| ENG-010 | P2 | Medium | CSP hardening | `src/hooks.server.ts`, `vite.config.ts` (`csp` config) | Only 3 CSP directives | Move CSP to SvelteKit config with hashes/nonces; verify inline scripts | Stronger CSP without breakage | Batch 1 | QA full suite passes; headers inspected | TODO |
| ENG-011 | P3 | Low | Concurrent-writer hazard for commits | process/workflow | Ops/localization agents modify the tree concurrently | Stage explicit paths only; document in recovery report | No accidental commits of others' work | none | `git status` review before each commit | IN PROGRESS |

## Batch 3 — Deferred / blocked (documented, not implemented)

| ID | Pri | Sev | Task | Reason |
|---|---|---|---|---|
| ENG-012 | P3 | Low | Admin persistent sessions + revocation + roles | Product scope decision; needs server-side store. Documented limitation. |
| ENG-013 | P3 | Low | Skill icon assets | **BLOCKED**: no verified skill assets supplied (UX-005). |
| ENG-014 | P3 | Low | Element/career/stage/attr-id presentation mappings | **BLOCKED** on verified sources (UX-020). |
| ENG-015 | P3 | Low | Cross-browser / real-device visual parity | Only Chromium available in this environment. |
| ENG-016 | P3 | Low | Core Web Vitals (LCP/INP/CLS) | Not measurable headlessly here; do not fabricate. |
| ENG-017 | P3 | Low | `jekyll-gh-pages.yml` workflow review | Ownership/deployment intent unknown; do not delete unilaterally. |

---

## Documentation drift to correct (part of Phase 9 reporting)

| Item | Drift | Action |
|---|---|---|
| `README.md` localization priority | Omits the **legacy VI TextMap** layer that supplies 8,187 of 10,237 VI keys | Document the full six-step precedence |
| `README.md` VI counts | 1,164 Crowdin / 203 reuse vs current build 1,172 / 209 | Refresh from the latest `localization.json` |
| `README.md` asset docs | References `docs/ASSET_AUDIT_AND_REPAIR.md`, `docs/asset-manifest.json`, `docs/asset-derivatives.json` which are absent from the repo | Note as missing or restore if intended |
| `PROGRESS.md` test counts | 34–41 tests vs current 142 | Add a current entry (not rewrite history) |
| `README.md` "nothing has been pushed" | Remote exists; `main` is at `22f6d2d` | Correct the statement |
| `PROGRESS.md` phase log | Stops at Rust Phase 11; UX-013/020/021, domain portability, ops hardening, localization intelligence are not logged | Point to the newer docs |

## Execution order

1. ENG-001 (biggest measurable win) → re-measure.
2. ENG-002, ENG-003, ENG-004, ENG-005 (small, independent).
3. ENG-006 (types) → ENG-007 → ENG-008 → ENG-009 if time permits.
4. ENG-010 separately, with full QA evidence.
5. Documentation drift corrections at the end.
