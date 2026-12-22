# Security Hardening - Sisyphus · ZeroERA Database

Implemented in this audit (see `SECURITY_AUDIT.md` for findings).

## Code changes

| Change | File | Purpose |
| --- | --- | --- |
| Extracted `safeRedirectTarget()` | `src/lib/server/safe-redirect.ts` (new) | Re-validate the locale `redirect` parameter *after* URL normalisation; reject `//host`, backslashes and cross-origin results |
| Locale endpoint uses it | `src/routes/api/locale/[locale]/+server.ts` | Removes the open-redirect bypass (`/..//evil.example`) |
| CSP `form-action 'self'` | `src/hooks.server.ts` | Forms can only post to the app itself |
| Full CSP of pages (2026-12-22) | `vite.config.ts` | Scripts only from the site itself, inline scripts by hash, art and sound also from the asset bucket |
| Trusted Types (2026-12-22) | `vite.config.ts`, `JsonLd.svelte` | A browser refuses to turn plain text into markup or script; only Svelte's own policy and the one for the JSON-LD block may |
| `cross-origin-opener-policy`, `cross-origin-resource-policy`, no access to camera, location, USB, sensors and the like (2026-12-22) | `src/hooks.server.ts` | Other sites cannot control the window or load the answers as their own resources |
| Headers of static files (2026-12-22) | `vercel.json` | Files served by the CDN never pass through `hooks.server.ts`, so they get `nosniff`, `DENY` and the referrer policy there |
| No install scripts (2026-12-22) | `.npmrc` | A compromised npm package of the site cannot run code while it is installed (`qa/` keeps its own Termux shim) |
| `persist-credentials: false` (2026-12-22) | `.github/workflows/*.yml` | Later steps of a job do not find the GitHub token in the checkout |
| `tar` 8 for the build tools (2026-12-22) | `package.json` (`overrides`) | `@vercel/nft` still asks for a version with open advisories; nothing of it runs on the site |
| Neutral client name (2026-12-22) | `scripts/archive/*.mjs` | Requests to the archive site no longer name this repository |
| Fake-token fixture annotated | `tests/crowdin-validation.test.mjs` | Keeps secret scanning signal clean without changing the test |

## Automated security gates

- `scripts/security/secret-scan.mjs` (`npm run security:scan`): scans every tracked
  file for Cloudflare/GitHub/AWS-style tokens, R2 key assignments, private-key headers
  and long bearer literals; `--history` also scans all Git history. It never prints the
  matched value, and honours `gitleaks:allow` / `security:allow-secret` markers.
- `tests/security.test.mjs`:
  - 12 open-redirect payloads against the real sanitiser;
  - no raw-HTML/code-execution sinks in `src` (reviewed allow-list: `JsonLd.svelte`);
  - zero credential-shaped strings in the working tree;
  - the six security headers and the CSP directives exist in the shell.
- `.github/workflows/security.yml` (PR to main/dev/zeroera-hosting, push main,
  dispatch, `contents: read`): `npm ci` → secret scan → `npm audit --omit=dev
  --audit-level=high` → security tests → `data:build` → full suite → production build.

## Existing architecture (verified, unchanged)

- Read-only SSR application: no authentication, sessions, roles, admin console, write
  API or database - so the classic authz/IDOR/CSRF/JWT classes have no surface. The
  removed admin/raw routes stay 404 (regression-tested).
- Security headers are set centrally in `hooks.server.ts` and checked live by the QA
  API suite.
- Game art is served from a public R2 bucket by design; the application has no upload
  route, and R2 credentials are never exposed to the browser.
- Workflows use `permissions: contents: read`, no `pull_request_target`/`workflow_run`,
  and actions pinned to commit SHAs.

## Operational recommendations (owner action)

1. Rotate the R2 API token used during the asset import (it appeared in a chat
   transcript). See `SECURITY_RESPONSE_PLAYBOOK.md`.
2. Confirm no real GitHub token ever matched the historical test fixtures; rotate if
   in doubt.
3. Keep Vercel "Deployment Protection" to preview deployments only; production stays
   public (owner decision).
4. Let the branch ruleset target the default branch and require the `CI`, `Security` and `QA`
   checks before merge.
5. Turn on Dependabot security updates and CodeQL default setup. Secret scanning and push
   protection are on (checked 2026-12-22).
