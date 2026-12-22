# Security Testing - Sisyphus · ZeroERA Database

## Methodology

Standard black-box probing of the public site plus white-box review of every tracked
file, following the repo's evidence rule (PASS / FAIL / BLOCKED / NOT TESTED).

## Tools actually used

| Purpose | Tool | Notes |
| --- | --- | --- |
| Secret scanning | `scripts/security/secret-scan.mjs` (new) | Working tree + full Git history; values never printed |
| Dependency scanning | `npm audit` | Registry reached through a `proot` hosts override (host DNS is down); 1 dev-only high |
| Static review | `grep`-based review of sinks and server code | No Semgrep/ESLint-security on the host |
| Browser checks | Playwright over Termux headless Chromium (CDP) | QA suites: search 11/11, navigation 8/8, API 4/4 PASS |
| HTTP checks | `curl` against the local build and production | Non-destructive GET only |
| Unit security tests | `node --test tests/security.test.mjs` | 4 tests |

Not available: OWASP ZAP, Burp, Semgrep, OSV-Scanner, Gitleaks, Checkov, Trivy.

## Test catalogue (executed)

### Redirect / open redirect
Payloads: `null`, `''`, `//evil.example`, `/\evil.example`, `https://evil.example/`,
`javascript:alert(1)`, `/..//evil.example`, `/.//evil.example`, `/%2F%2Fevil.example`,
`/api/locale/vi`, `/characters?x=1`, parameter-merging cases.
Result: **PASS** - all pinned to the origin; the two normalisation bypasses are
regression cases for F-01.

### XSS / injection
- Static: no `{@html}` outside the reviewed JSON-LD component (escaped `<`), no
  `innerHTML`, `eval`, `new Function`, `document.write` in `src`.
- Svelte escapes interpolated text by default; search output is plain text.
- No SQL/NoSQL: the app reads static JSON; search uses string comparison, no
  user-controlled regular expressions.

### API surface
- `/admin*`, `/database*`, `/api/raw/*`, `/api/search`, `/assets/splash/*` return 404.
- `/api/locale/<bad>` returns 400; valid locales set a `lax`, HTTPS-only cookie.
- `/characters/<id>/story` returns public data only; unknown ids 404.
- `/sitemap.xml` is generated from the read model with no user input.

### Headers
`x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy:
strict-origin-when-cross-origin`, `permissions-policy: camera=(), microphone=(),
geolocation=(), payment=(), usb=()`, `cross-origin-opener-policy: same-origin`,
`cross-origin-resource-policy: same-origin`, `content-security-policy: frame-ancestors 'none'; base-uri 'self';
object-src 'none'; form-action 'self'`, `strict-transport-security: max-age=31536000`.
Verified by the QA API suite against a running build.
Since 2026-12-22 pages carry a full policy with `script-src` (`vite.config.ts`); the short one
above is for every other answer.

### Secrets
Working tree: **0 hits**. History: 2 hits in test fixtures (commits `998bd8f`,
`2ea30de`); no value was printed. See the playbook for rotation.

### Dependencies
`npm audit`: 1 high (`tar@7.5.24`, dev-only via `@mapbox/node-pre-gyp`), 0 in
production dependencies.

### Artifacts
`build/client`: 0 source maps. `build/server`: 172 maps (server bundle is not
publicly served). No secrets found in build output.

## Regression coverage

- `tests/security.test.mjs` runs in `npm test` and in the `Security` workflow.
- Any future open-redirect, raw-HTML sink or tracked credential fails CI.

## Not tested

- Authenticated flows: none exist in the product.
- ZAP/Burp dynamic scan (tools absent) - BLOCKED.
- Vercel/R2/DNS configuration - BLOCKED (no credentials).
