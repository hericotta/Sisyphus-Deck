# Security Response Playbook - Sisyphus · ZeroERA Database

Operational procedures for the owner and future agents. Never paste a secret into
this file, an issue, a chat or a commit.

## 1. Secret exposure

1. **Do not print the value.** Refer to it by variable name and location only.
2. Identify the credential: Cloudflare/R2 (`CLOUDFLARE_API_TOKEN`,
   `R2_ACCESS_KEY_ID`/`R2_SECRET_ACCESS_KEY`), GitHub (`GH_TOKEN`, `gho_…`), Vercel,
   or a deploy key.
3. **Rotate immediately at the provider** - assume any value that appeared in a chat
   transcript, log, screenshot or commit is compromised:
   - R2/Cloudflare: Cloudflare dashboard → R2 API tokens / Manage API tokens →
     create a new token with the minimum scope, delete the old one.
   - GitHub: Settings → Developer settings → tokens → revoke and reissue.
   - Vercel: Account settings → Tokens → revoke and reissue.
4. Update the local env file (`~/.config/zeroera/r2.env`, `.env`) - never the repo.
5. Re-run `npm run security:scan` and confirm the working tree is clean.
6. Record the incident (date, credential *name*, rotation done) in the audit log.

## 2. Credential rotation schedule

| Credential | Trigger | Owner |
| --- | --- | --- |
| R2 API token / S3 keys | shared in chat (2026-12-17/19), staff change, annually | owner |
| GitHub token | any leak, annually | owner |
| Vercel token / deploy hook | any leak, staff change | owner |

## 3. Incident containment

1. Rotate the credential (above) before anything else.
2. If the repository is affected: `git push` a revert of the offending commit (do not
   rewrite shared history without owner approval).
3. If R2 is affected: review the bucket listing for unexpected objects; the bucket is
   public art by design, so check for *modified/deleted* keys rather than presence.
4. If Vercel is affected: redeploy from a clean `main`, review deployment logs and
   environment variables in the dashboard.
5. Block further exposure: revoke old tokens, check GitHub Actions secrets, review
   recent deployments and PRs.

## 4. Vulnerability triage

1. Reproduce with an evidence label (PASS / FAIL / BLOCKED / NOT TESTED).
2. Assign severity: P0 critical, P1 high, P2 medium, P3 low (see `SECURITY_AUDIT.md`).
3. Prefer a minimal fix that preserves functionality; add a regression test with it.
4. Verify the fix by re-running the original test and the full suite.
5. Merge only when CI (`CI`, `Security`, `QA`) passes.
6. Document the finding, fix, and remaining risk.

## 5. Recovery

1. Confirm production serves the fixed build: `curl -I https://sisyphus-ze.vercel.app/`
   plus the affected route.
2. Re-run the QA suites and the production probe.
3. Re-run `npm run security:scan -- --history` and `npm audit`.
4. Update `security/SECURITY_AUDIT.md` with the outcome.
5. Notify the owner in Vietnamese with: what happened, what was rotated/fixed, what
   evidence proves recovery, and what remains.

## 6. Known deferred items

- Dev-only `tar` advisory via `@mapbox/node-pre-gyp`: track upstream; no production
  exposure.
- Historical test-fixture token strings: rotate a GitHub token only if one ever
  matched them.
- Vercel/R2/DNS configuration review is blocked on owner credentials.
