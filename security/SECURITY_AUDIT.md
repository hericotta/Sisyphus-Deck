# Security Audit - Sisyphus · ZeroERA Database

> Audit date: 2026-12-19 · Target: `sisyphus-ze.vercel.app` (non-destructive) and the
> repository at `main` · Auditor: autonomous agent session (owner-authorized).
> Evidence labels: PASS / FAIL / BLOCKED / NOT TESTED. No claim of "100% secure".

## 1. Scope

- Entire repository: routes, server endpoints, hooks, libraries, scripts, workflows,
  configuration, dependency lockfile, Git history.
- Public interface: `https://sisyphus-ze.vercel.app` (read-only probes only).
- Out of scope: Vercel dashboard settings, R2 bucket policy, DNS zone, third-party
  services - no credentials or CLI exist on this host (BLOCKED).

## 2. Architecture and attack surface

| Element | Fact |
| --- | --- |
| App | SvelteKit 3 / Svelte 5 SSR, adapter-node locally, adapter-vercel in production |
| Data | Static generated JSON read from disk; no database, no SQL, no write API |
| Accounts | None - no login, sessions, JWT, roles, admin console (removed; routes 404) |
| Server endpoints | `/api/locale/[locale]`, `/characters/[id]/story`, `/sitemap.xml` |
| User input | URL path/query (search `q`, filters, locale, redirect, page), locale cookie |
| Storage | Public R2 bucket for game art; no upload endpoint in the application |
| Secrets | Outside the repo: `~/.config/zeroera/r2.env`, `~/.config/zeroera-crowdin/agent.env`, `.env` |
| Deployment | Vercel (GitHub integration), Termux self-hosting, optional Netlify |

Trust boundary: everything from the browser is untrusted; the app is read-only, so the
worst realistic outcomes are XSS, open redirect, resource exhaustion and information
disclosure.

## 3. Findings

Severity uses P0 (critical) … P3 (low). Only confirmed, reproduced findings are listed.

### F-01 - Open redirect bypass in `/api/locale/[locale]` (P2, CONFIRMED, FIXED)

- Component: `src/routes/api/locale/[locale]/+server.ts`.
- Root cause: the `redirect` parameter was checked with string prefixes
  (`startsWith('/')`, not `//`, not `/\`) *before* URL path normalisation. The
  payload `/..//evil.example` normalises to the pathname `//evil.example`, which a
  browser treats as a protocol-relative URL - leaving the origin.
- Evidence: reproduced in a unit test; `/..//evil.example` and `/.//evil.example`
  both produced `//evil.example` before the fix.
- Remediation: extracted `safeRedirectTarget()` (`src/lib/server/safe-redirect.ts`)
  which re-parses the target and rejects results starting with `//` or containing a
  backslash after normalisation. Covered by 12 redirect payloads in
  `tests/security.test.mjs`.

### F-02 - CSP missing `form-action` (P3, CONFIRMED, FIXED)

- Root cause: CSP was `frame-ancestors 'none'; base-uri 'self'; object-src 'none'`.
- Impact: a hypothetical injected form could post off-origin.
- Remediation: added `form-action 'self'` in `src/hooks.server.ts`. All forms post
  to the app itself; verified by the build and the security test.

### F-03 - Credential-shaped fixture in a test file (P3, CONFIRMED, MITIGATED)

- `tests/crowdin-validation.test.mjs` contained a fake `ghp_…` fixture. It matches
  token heuristics and pollutes secret-scanning signal.
- Remediation: annotated `gitleaks:allow` (fake fixture), and the new scanner skips
  documented allow-lists. The value is not a credential.

### F-04 - No automated security regression gate (P3, CONFIRMED, FIXED)

- Remediation: `scripts/security/secret-scan.mjs`, `tests/security.test.mjs` and
  `.github/workflows/security.yml` (secret scan, production dependency audit,
  security tests, full suite, production build).

### F-05 - Dev-only transitive `tar` advisory (P3, DOCUMENTED)

- `npm audit`: 1 high (`tar@7.5.24` via `@mapbox/node-pre-gyp`, a **dev** dependency).
- No production dependency is affected (`npm audit --omit=dev` is clean).
- Not force-upgraded: the override would cross a major version for a build-time tool
  sharing the symlinked `node_modules` on this host. Track the upstream update.

### Historical secret-shaped strings (P3, DOCUMENTED - rotate to be safe)

The history scan reports two hits in **test files** (commits `998bd8f`,
`2ea30de`). Both are fixtures, not proven credentials. Because any real value could
not be verified, the playbook requires rotating a GitHub token if one ever matched.
The R2 API token used during the 2026-12-17/19 asset import was pasted into a chat
session - it should be rotated.

## 4. Verified controls (PASS)

| Control | Evidence |
| --- | --- |
| Security headers | `nosniff`, `DENY`, referrer-policy, permissions-policy, HSTS set in `hooks.server.ts`; QA API-004 checks them live |
| Script policy (2026-12-22) | CSP of pages in `vite.config.ts`: scripts only from the site, inline ones by hash; the smoke test compares it with the built pages, the QA crawl fails on anything it blocks |
| Page data (2026-12-22) | Pages no longer carry the list of source files and their hashes; checked by the smoke test |
| No raw HTML sinks | Only `JsonLd.svelte`, which renders our own data with `<` escaped as `\u003c`; no `innerHTML`, `eval`, `document.write` - enforced by test |
| Removed admin/raw surface | `/admin*`, `/database*`, `/api/raw/*`, `/api/search` return 404 (QA API-001/007) |
| Locale cookie | `sameSite=lax`, `secure` on HTTPS, path `/`, one-year expiry |
| R2 credentials | Never in browser code; bucket is public by design for game art; no upload endpoint |
| Actions permissions | `contents: read` in `ci.yml`, `qa.yml`, `security.yml`; no `pull_request_target`/`workflow_run`; actions pinned by commit SHA |
| Client source maps | 0 in `build/client` |

## 5. Not tested / blocked

- **Vercel project settings** (env vars, deployment protection, domains), **R2 bucket policy**,
  **DNS**: BLOCKED - no Vercel/Cloudflare credentials or CLI on this host.
- **Dynamic web scan** (OWASP ZAP, Burp): NOT TESTED - tools absent; the production probe
  is non-destructive only. The QA browser suite partially substitutes.
- **Branch protection / repo settings**: BLOCKED (no admin API access verified).
- **Rate limiting**: platform-level (Vercel/Cloudflare) - not configurable from the repo.

## 6. Acceptance checklist

- [x] Entire repository reviewed
- [x] Git history and secret exposure assessed
- [x] Search Bar security reviewed and tested
- [x] API endpoints reviewed
- [x] Authentication/authorization reviewed (surface: none exists)
- [x] Admin functionality protected (removed; 404 verified)
- [x] File uploads/R2 reviewed (no upload endpoint; public art bucket)
- [x] Dependencies scanned
- [x] Security headers verified
- [x] Confirmed findings remediated (P2/P3; no P0/P1 found)
- [x] Regression tests implemented
- [x] GitHub Actions security checks integrated
- [x] Existing functionality preserved (build + suites)
- [x] Production build passes
- [ ] Vercel deployment configuration reviewed - BLOCKED (no dashboard credentials)
- [ ] Dynamic scanner run - NOT TESTED (no tool on host)
