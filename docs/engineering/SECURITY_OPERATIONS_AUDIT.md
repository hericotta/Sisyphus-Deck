# ZeroERA — Security & Operational Reliability Audit (Phase 8)

Generated: 2026-12-10 · Read-only inspection. No secret value is reproduced here.

---

## Summary

| # | Severity | Finding |
|---|---|---|
| S-1 | **FIXED** | CSP was minimal (only `frame-ancestors`, `base-uri`, `object-src`). Now emitted by SvelteKit from `csp` in `vite.config.ts`: `default-src 'self'`, `script-src 'self' 'nonce-…'` (per-request nonce), `style-src 'self' 'unsafe-inline'` (3 dynamic inline style attributes remain), `img-src/font-src/connect-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`. Enabling it exposed two Svelte SSR inline `onerror` handlers (`SplashArt`, `EntityCard`) that CSP blocked; both now attach their error listener client-side. |
| S-2 | **P2** | Admin sessions are stateless HMAC tokens: no server-side revocation, no roles, single identity. Logout only clears the cookie; a copied cookie stays valid for its 8 h TTL. (Documented project limitation.) |
| S-3 | **P3** | Login throttle is in-process memory: resets on restart, not shared across instances, and its map is not pruned. |
| S-4 | **P3** | `strict-transport-security` is sent on plain-HTTP responses too (browsers ignore it over HTTP). |
| S-5 | **P3** | `.github/workflows/jekyll-gh-pages.yml` appears unrelated to this Node project and grants a Pages deployment path that is not part of the real deployment model. |
| S-6 | **P3** | Concurrent localization/ops processes can modify the working tree (observed during this session); by design the deploy scripts refuse dirty trees, but engineers must stage explicit paths. |

No P0/P1 security defect was found. No secret is tracked in Git. `npm audit` reports
**0 vulnerabilities**.

---

## 1. Authentication & authorization

| Check | Result | Evidence |
|---|---|---|
| Password storage | scrypt (N=16384, r=8, p=1, 32-byte key), random 16-byte salt, `timingSafeEqual` | `src/lib/server/admin-auth.js:7-13,36-87` |
| Verifier parsing | validates N power-of-two ≥ 2, r/p ≥ 1, salt/hash ≥ 16 bytes | `admin-auth.js:36-49` |
| Session signing | HMAC-SHA256 over base64url payload; signature compared with `timingSafeEqual` **before** payload parse | `admin-auth.js:102-141` |
| Session expiry | `exp` checked, 8 h TTL | `admin-auth.js:4,136` |
| Min secret length | 32 bytes; auth disabled otherwise | `admin-auth.js:151` |
| Cookie flags | httpOnly, SameSite=Strict, Secure when HTTPS | `src/routes/admin/login/+page.server.ts` |
| Auth gate | `hooks.server.ts:10-18` sets `locals.admin`; admin routes/actions check `requireAdmin` | `admin/+page.server.ts` |
| Roles / multiple identities | **Not implemented** | documented in `README.md` |
| Session revocation | **Not implemented** (stateless) | S-2 |

The design is conservative and correct for a single-admin, read-only panel. S-2 is a known,
documented scope limitation, not a hidden bug.

## 2. Input validation & admin dry-run

- Size limits are enforced: JSON 1,000,000 B; ZIP 4,000,000 B; per-entry 1,000,000 B; total
  uncompressed 8,000,000 B; bounded entry count (`src/lib/server/import-analysis.js:3-8,168-216`).
- ZIP entries reject absolute paths, drive letters, backslashes, NUL bytes and `..` segments; duplicate
  entries, oversized entries and invalid JSON are reported (`import-analysis.js`, dry-run only).
- **Nothing is written to disk** by the dry-run analysis.
- `/api/raw/[table]` resolves the requested table against `tables-index.json` and verifies the
  resolved path stays inside the source-table directory (`src/lib/server/data.ts:149-157`).
- `/api/search` caps the query at 100 characters, filters out `/admin` paths, bounds results to
  40 items and returns a structured 503 on failure (`src/routes/api/search/+server.ts:36-82`).
- `/api/locale/[locale]` validates the locale against the registry before setting the cookie and
  only redirects to same-origin relative paths (`src/routes/api/locale/[locale]/+server.ts`).

## 3. Secrets hygiene

| Check | Result |
|---|---|
| `.env` / `.env.*` tracked? | **No** (`.gitignore` ignores them; `.env.example` is the only tracked one) |
| `.runtime/admin-password.txt` tracked? | **No** (`.runtime/.gitignore`) |
| Secret literals in tracked source | **None found** (grep for `api_key/secret/password/token = "…16+"` returned nothing after redaction) |
| `.env.example` | Contains only empty placeholders + generation instructions |
| Worktree `.env` present? | Checked via `git ls-files` only; contents never read |

## 4. Headers, CSP, XSS, SSRF

- Response headers (`src/hooks.server.ts:24-32`): `x-content-type-options: nosniff`,
  `x-frame-options: DENY`, `referrer-policy: strict-origin-when-cross-origin`,
  `permissions-policy: camera=(), microphone=(), geolocation=()`, HSTS. Good baseline.
- CSP: `frame-ancestors 'none'; base-uri 'self'; object-src 'none'` only → **S-1**.
- XSS surface: **no `{@html}` anywhere** in `src`; Svelte escapes all interpolations. No
  `innerHTML`/`eval` in application code. Risk is low even with the current CSP.
- SSRF: no server-side fetch of user-supplied URLs was found. The only `fetch` calls are in the
  browser client (`GlobalSearch` → `/api/search`) and QA/ops scripts.
- CORS: no permissive CORS headers are set; same-origin only.

## 5. Dependency vulnerabilities

`npm audit` (prod-only and full) → **0 vulnerabilities**. Runtime dependencies are only
`@fontsource/archivo-black` and `fflate`. Dev toolchain is current (SvelteKit 3.5, Svelte 5.60,
Vite 8.4, TypeScript 6.0, Tailwind 4.3).

## 6. Deployment & operational reliability

| Area | Assessment |
|---|---|
| Deploy locking | `flock` on fd 9; children close fd 9 to avoid inherited locks (`production-auto-deploy.sh:27-28,334-419`) — correct and subtle. |
| Dirty tree | Deploy refuses to pull when the working tree is dirty (`localization-sync-agent.sh:100-105`). |
| Divergence | Refuses reset/force checkout; reports `diverged` and stops (`localization-sync-agent.sh:110-115`). |
| Rollback | Snapshots `data/normalized` before update and restores last-known-good; candidate restart failures roll back build + paired data (covered by `tests/production-watcher.test.mjs`). |
| State files | Normalized snapshot under `STATE_DIR/last-good/normalized`; `rm -rf` targets are fixed derived paths, not user input. |
| CI permissions | Least privilege: `contents: read` everywhere except the Crowdin PR job (`contents: write`, `pull-requests: write`) which must open the translation PR (`.github/workflows/*`). |
| Portability | Tunnel/DNS adapters (`tunnel-adapter.mjs`, `dns-adapter.mjs`, `domain-config.mjs`) with Cloudflare/zrok providers and a documented migration runbook (`docs/DOMAIN_PORTABILITY.md`) — no hard vendor lock-in in application code. |
| Hosting integrations | Cloudflare Tunnel + zrok documented; production supervisor is fail-safe and bounded. |
| **Live processes observed** | `production-auto-deploy.sh run`, `zeroera-supervisor.sh`, the production Node server and the zrok supervisor are running on this device. This session performed **no production write**. |

## 7. Prioritized recommendations

1. ~~**S-1**: move CSP into SvelteKit's `csp` configuration~~ — **done**: strict nonce-based
   `script-src`, self-only resource directives, verified with a full browser QA run on the
   production build.
2. **S-2**: if the admin panel is ever exposed beyond localhost, add a server-side session store
   with revocation (also fixes S-3) and role support.
3. **S-3**: bound/prune the limiter map (done in the refactor batch: capped at 10,000 entries with
   expiry pruning and oldest-window eviction).
4. **S-4**: emit HSTS only over HTTPS (rejected: behind the HTTPS tunnel the origin sees HTTP, so
   gating would drop HSTS in the real deployment; browsers ignore HSTS over plain HTTP anyway).
5. **S-5**: review/remove the Jekyll Pages workflow if it is not part of the intended hosting model.

---

## Verification

Commands used: `git ls-files` with `grep -iE "env|secret|password|runtime"`, `cat .env.example`,
redacted `grep -rnE "(api[_-]?key|secret|password|token)\s*[:=]…"`, `grep -rn "{@html"`,
`grep -rn "addEventListener"`, `grep -rn "flock"`, `grep -rnE "rm -rf|git reset --hard|git clean -fd"`,
`grep -n "permissions:" .github/workflows/*.yml`, `npm audit`, plus reading
`hooks.server.ts`, `admin-auth.js`, `import-analysis.js`, `data.ts`, the API handlers and the
deploy scripts. Untested/unverified items are marked as such; no secret was printed.
