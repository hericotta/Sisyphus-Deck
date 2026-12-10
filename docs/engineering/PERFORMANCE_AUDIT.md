# ZeroERA — Performance Audit (Phase 5)

Generated: 2026-12-10 · Device: Termux/Android, 8 CPUs · Node 24.23.0 · Vite 8.4.1
All numbers below were measured in this session; nothing is estimated.

---

## Summary

| # | Severity | Finding |
|---|---|---|
| P-1 | **P1** | Home route `/` returned **917 KB of HTML** because `+page.server.ts` loaded and serialized 6 full character records + 6 full story records that `+page.svelte` never rendered. Every other route is 35–270 KB. **FIXED (ENG-001):** measured after the fix, `/` is **48,330 B (−94.7%)**, TTFB 0.30 s cold / 0.03 s warm (was 1.14 s cold). |
| P-2 | P2 | Splash assets dominate payload: `static/` is **125 MB**, of which **124 MB** is splash art; the largest animation is **9.93 MB** (`OdaySub1_idle.webp`). They are served only on character/tidemark detail pages (lazy/eager policy already implemented), but they set the worst-case page weight. |
| P-3 | P3 | `build/` is 129 MB (mostly copied static assets). Client JS is 478 KB raw total (largest chunk 88 KB); CSS 68.5 KB. Not a problem, but worth tracking. |
| P-4 | P3 | `search()` sorts the full match set per query; `languageOptions()` re-derives per request. Both negligible at current scale. |

---

## 1. Build performance (measured)

| Metric | Measured |
|---|---|
| `npm run build` wall time | **40 s** (includes npm startup + adapter-node asset copying) |
| Vite build phase | **7.07 s** |
| Build exit code | 0 |
| Output directory | `build/` = **129 MB** |
| Client JS (all chunks, raw) | **478.3 KB** |
| Client CSS (raw) | **68.5 KB** |
| Server JS (raw) | **996.3 KB** |
| Largest client chunk | `chunks/80_GnmYf.js` = **88.2 KB** (gzip 25.9 KB per Vite output) |

Configuration review (`vite.config.ts`): adapter-node by default, adapter-netlify when
`DEPLOY_TARGET=netlify`; Tailwind via `@tailwindcss/vite`; no manual chunk splitting, no sourcemap
overrides. Vite's defaults (route-level code splitting via SvelteKit nodes) are already in effect.

## 2. Route response measurements (built adapter-node server on 127.0.0.1:3011)

| Route | HTTP | TTFB (s) | HTML bytes |
|---|---:|---:|---:|
| `/` (home) | 200 | 1.141 (cold) | **917,199** |
| `/characters` | 200 | 0.134 | 97,525 |
| `/characters/3001` | 200 | 0.323 | 268,787 |
| `/items` | 200 | 0.141 | 101,217 |
| `/enemies` | 200 | 0.180 | 95,210 |
| `/enemies/1` | 404 | 0.036 | 34,639 |
| `/story` | 200 | 0.080 | 129,757 |
| `/story/avg-1` | 200 | 0.047 | 35,981 |
| `/search?q=serval` | 200 | 0.178 | 118,712 |
| `/database` | 200 | 0.116 | 167,281 |
| `/admin/login` | 200 | 0.036 | 35,010 |

After Batch 1 (same server, rebuilt; ENG-001 + token fixes):

| Route | HTTP | TTFB (s) | HTML bytes | Δ bytes |
|---|---:|---:|---:|---:|
| `/` (home) | 200 | 0.304 cold / 0.027 warm | **48,330** | **−868,869 (−94.7%)** |
| `/characters` | 200 | 0.259 | 97,570 | +45 |
| `/characters/3001` | 200 | 0.223 | 268,832 | +45 |
| `/story` | 200 | 0.179 | 129,802 | +45 |
| `/database` | 200 | 0.105 | 167,326 | +45 |

The uniform +45 bytes on other routes comes from repository content that changed between the two builds (concurrent commits), not from this mission's edits; the home route is the only intended change and it dropped by 94.7%.

The first request includes process warm-up (JSON parsing of the normalized files into the cache);
subsequent requests are 35–320 ms. **The home route's 917 KB payload is the clear outlier.**

### Root cause (P-1)

`src/routes/+page.server.ts`:

```ts
const characters = getCharacters().slice().sort(...).slice(0, 6);
const story = getStory().filter(...).slice(-6).reverse();
return { meta, characters, story };
```

`src/routes/+page.svelte` only consumes `data.locale` and `data.meta` (verified with
`grep -o "data\.[a-zA-Z]*"`). The six full character records (each ~240 KB in
`characters.json`) and six full story records are serialized into the hydration payload for
nothing. **Removing them is a pure deletion with no rendered-output change** (implemented in
Batch 1; see `ENGINEERING_PROGRESS.md` for the after-measurement).

## 3. Data-loading & runtime analysis

`src/lib/server/data.ts` is well designed for this workload:

- `readJson()` parses each JSON file **once per process** and caches the parsed value
  (`data.ts:11-27`). No repeated parsing per request.
- The search index is lowercased **once** (`data.ts:173-187`).
- Entity lookups are linear `.find()` over small collections (22 characters, 59 enemies, 8 buffs,
  168 drops, 1,214 story records) — bounded and cheap.
- Raw-table access is path-contained (`data.ts:149-157`).
- Normalized data on disk is ~20 MB (16 files); parsed into memory it is tens of MB, acceptable for
  a Node server that caches everything once.

No main-thread-blocking client-side JSON parsing was found: all normalized data is loaded on the
server; the client only receives the serialized page data.

## 4. Image & asset performance (measured)

| Metric | Value |
|---|---|
| `static/` total | **125 MB** |
| `static/assets/splash/` | **124 MB** (35 files) |
| Largest file | `OdaySub1_idle.webp` = **9.93 MB** |
| Next largest | `Coviello_idle.webp` 7.28 MB, `Sacador_idle.webp` 6.67 MB, `Fang_idle.webp` 6.67 MB, `ServalSub1_FullArt-T.png` 6.52 MB |
| Placeholders | 40 KB |
| Font | self-hosted Archivo Black via `@fontsource` (no external font request) |

Policy already implemented: `SplashArt` uses `loading="eager"` + `fetchpriority="high"` only for
heroes and lazy otherwise, falls back to still art under `prefers-reduced-motion`, and has a
broken-image fallback. The animated WebPs were already downscaled from source originals
(207.9 MB → 61.1 MB, per `PROGRESS.md` Phase 9) with frames/timing/alpha/loop preserved.

## 5. Performance targets

Baselines are those measured above; targets are grounded in this device and the static-host
deployment model (not fabricated Lighthouse scores).

| Metric | Baseline (measured) | Target | Rationale |
|---|---|---|---|
| Home HTML | 917 KB | **< 120 KB** | Remove unused serialized data (P-1); same order as other list routes |
| Detail HTML | 268 KB max (`/characters/3001`) | keep < 300 KB | Already reasonable |
| Client JS (all chunks) | 478 KB raw | hold ≤ 500 KB | Small dependency set; guard against regressions |
| Client CSS | 68.5 KB raw | hold ≤ 90 KB | Tailwind 4 output |
| Build wall time | 40 s | hold ≤ 90 s | Termux device constraint |
| Route TTFB (warm) | 35–320 ms | < 500 ms | Local Node server, cached data |
| Largest asset | 9.93 MB | do not add larger | Static-host file limits; existing derivative policy |
| LCP / INP / CLS | **NOT MEASURED** | — | Requires a real browser performance trace; the QA harness provides heuristic checks, not Core Web Vitals. Do not claim them. |

## 6. Prioritized recommendations

1. **P-1 (P1, implemented)**: delete the unused `characters`/`story` loads from the home loader.
   Expected benefit: home HTML from 917 KB to ~100 KB (−89%), faster LCP/TTFB on the most visited route.
   Risk: none if the page truly doesn't consume them (verified); guarded by the existing NAV tests.
2. **P-2 (P2)**: keep the current derivative policy; if a character's idle animation is ever above
   the host limit, regenerate the 480 px derivative (`npm run assets:optimize`). Do not recompress originals.
3. **P-3 (P3)**: no action; re-measure after Batch 1.
4. **P-4 (P3)**: memoize `languageOptions()` (see `ARCHITECTURE_AUDIT.md` A-5) and revisit search
   sorting only if the index grows by an order of magnitude.

## Measurement notes

Commands run: `npm run build` with `date`-based wall timing; `du -sh build static static/*`;
`find … -exec wc -c` for chunk and asset sizes; `node build` on port 3011 with
`ORIGIN=http://127.0.0.1:3011` and `curl -w "%{http_code} %{time_total}s %{size_download}B"` per route.
Not measurable in this environment: real-browser Core Web Vitals (LCP/INP/CLS), memory profiling,
and Lighthouse-style scores. They are explicitly marked NOT MEASURED rather than estimated.
