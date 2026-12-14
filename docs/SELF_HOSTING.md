# Self-hosting (Termux, tunnels, domains)

Running the wiki on your own device behind a tunnel. The managed deployment (Railway) is described in [DEPLOYMENT.md](DEPLOYMENT.md); this file covers the local Termux stack: supervisor, auto-deploy watcher, zrok/Cloudflare tunnels, DNS and TLS.

## Contents

- [Local hosting and secure remote access](#local-hosting-and-secure-remote-access)
- [zrok Reserved Share hosting](#zrok-reserved-share-hosting)
- [Tunnel Adapter Architecture](#tunnel-adapter-architecture)
- [Domain Portability Architecture](#domain-portability-architecture)
- [Domain Deployment Runbook](#domain-deployment-runbook)
- [DNS Provider Migration](#dns-provider-migration)
- [TLS and Certificate Management](#tls-and-certificate-management)
- [Deployment Automation Investigation](#deployment-automation-investigation)
- [Termux production watcher](#termux-production-watcher)
- [ZeroERA self-operating architecture](#zeroera-self-operating-architecture)
- [ZeroERA supervisor runbook](#zeroera-supervisor-runbook)
- [ZeroERA recovery matrix](#zeroera-recovery-matrix)

## Local hosting and secure remote access


Date: 2026-12-07  
Target: Termux on Android, SvelteKit + Rust data engine

### Architecture

```text
Internet
  |
  | HTTPS (Cloudflare edge certificate)
  v
Cloudflare Quick Tunnel  <---- outbound QUIC/HTTP2 ----  cloudflared
                                                        (Termux)
                                                           |
                                                           | HTTP to loopback only
                                                           v
                                              SvelteKit adapter-node
                                              127.0.0.1:3000
                                                           |
                                     +---------------------+---------------------+
                                     |                                           |
                              local JSON/data                           Rust CLI (offline)
                              data/source, data/normalized              tools/zeroera
```

- The public TLS endpoint is Cloudflare.
- The origin listens only on `127.0.0.1:3000`.
- `cloudflared` forwards requests to the loopback origin.
- The Rust engine has no network listener and is never exposed.
- Data and assets stay on the Android device.

### Current access

The current URL is provider-generated:

```sh
scripts/zeroera-local-hosting.sh url
```

It is read from `.runtime/public-url`. The URL is a `*.trycloudflare.com` Quick
Tunnel hostname and changes when the tunnel restarts. It is not a stable domain.

### Prerequisites

```sh
node --version          # 24.x
cloudflared --version   # installed
curl --version
```

The production build must exist:

```sh
npm run build
```

Admin authentication must be configured:

```sh
node scripts/setup-local-admin-auth.mjs
```

This writes a scrypt password verifier and a 32-byte session secret to `.env`
(mode 600). The generated one-time password is written to
`.runtime/admin-password.txt` (mode 600, gitignored). Save it in a password
manager and delete the file when no longer needed. The password is never printed
by the setup script.

### Start and stop

Combined start:

```sh
scripts/zeroera-local-hosting.sh up
```

This:

1. starts a supervised production server on `127.0.0.1:3000`,
2. waits for the local health check,
3. starts the Cloudflare Quick Tunnel,
4. writes the public URL to `.runtime/public-url`.

Show the URL:

```sh
scripts/zeroera-local-hosting.sh url
```

Health check:

```sh
scripts/zeroera-local-hosting.sh health
node scripts/check-public-access.mjs
```

The second command checks HTTPS, public routes, a static asset, the admin
redirect, an unauthenticated admin action, and (when the password file exists)
a Secure/HttpOnly admin session. It never prints the password or cookie.

Stop everything:

```sh
scripts/zeroera-local-hosting.sh down
```

### Separable operation

The site works locally without a tunnel.

```sh
# App only
scripts/zeroera-local-hosting.sh start
scripts/zeroera-local-hosting.sh status          # structured JSON
scripts/zeroera-local-hosting.sh status --human  # concise text
scripts/zeroera-local-hosting.sh health
scripts/zeroera-local-hosting.sh stop
scripts/zeroera-local-hosting.sh restart

# Tunnel only (requires a healthy local app)
scripts/zeroera-local-hosting.sh tunnel-start
scripts/zeroera-local-hosting.sh tunnel-stop

# Recover only unhealthy components; does not duplicate healthy processes
scripts/zeroera-local-hosting.sh recover
```

`status` reports the server process, local HTTP health, tunnel process,
tunnel supervisor, active connector count when the cloudflared metrics endpoint
is available, current public hostname, last health success/failure, restart
counters, and recent error lines. `host:status` emits the same JSON.

Logs:

```sh
scripts/zeroera-local-hosting.sh logs app
scripts/zeroera-local-hosting.sh logs tunnel
scripts/zeroera-local-hosting.sh logs supervisor
scripts/zeroera-local-hosting.sh logs tunnel-supervisor
```

Log files live under `.runtime/`:

- `app.log`
- `cloudflared.log`
- `supervisor.log`
- `tunnel-supervisor.log`
- `url-changes.log`

Runtime files are gitignored by `.runtime/.gitignore`. Logs are appended, not
truncated on restart; a log larger than 5 MiB is rotated to a timestamped file.

### Structured status

`status` emits JSON with these top-level objects:

- `server`: app PID, supervisor PID, running/supervisor flags, HTTP health, host,
  port.
- `tunnel`: cloudflared PID, supervisor PID, running/supervisor flags, active
  connector count when metrics are available, connected flag, public URL.
- `recovery`: server and tunnel restart counters plus last restart timestamps.
- `health`: last check, last success, last failure, and the current public HTTP
  status code.
- `recentErrors`: the last five matching error lines from app, tunnel, and
  server-supervisor logs.
- `issues`: machine-readable problem codes such as `server-process-down`,
  `tunnel-no-active-connector`, or `public-http-502`.

Use `status --human` for a concise terminal view.

### Process behavior

- The app runs in production mode with `NODE_ENV=production`.
- The server supervisor restarts the app after an unexpected exit with bounded
  backoff (2–10 seconds). It also terminates the app after three consecutive
  local HTTP health failures 30 seconds apart (90 seconds unhealthy).
- The tunnel supervisor restarts `cloudflared` after an unexpected exit with
  bounded backoff (5–60 seconds). It also terminates cloudflared after three
  consecutive checks with zero active tunnel connectors (90 seconds).
- The tunnel supervisor writes the new Quick Tunnel URL to
  `.runtime/public-url` whenever the hostname changes and appends the old/new
  values to `.runtime/url-changes.log`.
- Health checks run every 30 seconds while a supervisor is active. This is a
  low-power interval, not a busy poll.
- `SIGTERM` stops the processes; the script escalates to `SIGKILL` only after a
  grace period.
- The Termux wake lock is acquired while hosting runs and released on `down`.
- The tunnel is independent of the app process. If the tunnel stops, local
  access continues. If the app stops, the tunnel supervisor stays alive but the
  public site returns an origin error until the server supervisor restarts it.

### Server environment

The hosting script sets:

| Variable | Value / purpose |
| --- | --- |
| `HOST` | `127.0.0.1` |
| `PORT` | `3000` |
| `NODE_ENV` | `production` |
| `PROTOCOL_HEADER` | `x-forwarded-proto` |
| `HOST_HEADER` | `host` |
| `ADDRESS_HEADER` | `CF-Connecting-IP` |
| `BODY_SIZE_LIMIT` | `8M` |
| `SHUTDOWN_TIMEOUT` | `30` seconds |

`ADMIN_PASSWORD_HASH` and `ADMIN_SESSION_SECRET` are loaded from `.env` by
`node --env-file`. The script refuses to start if they are missing, invalid, or
the secret is shorter than 32 bytes.

### Domain and stable hostname

No domain, Cloudflare account, tunnel credential, or DNS record is configured on
this device. The Quick Tunnel is the current working solution.

For a stable hostname, the user must complete external account actions:

1. Create or sign in to a Cloudflare account.
2. Add a domain and complete DNS setup.
3. Authenticate cloudflared:
   `cloudflared tunnel login`
4. Create a named tunnel:
   `cloudflared tunnel create zeroera-wiki`
5. Route DNS:
   `cloudflared tunnel route dns zeroera-wiki wiki.example.com`
6. Create a Cloudflare tunnel configuration with the desired hostname and
   service `http://127.0.0.1:3000`.
7. Run the named tunnel instead of the Quick Tunnel.

For a stable hostname, also set the public origin for SvelteKit:

```sh
export ORIGIN=https://wiki.example.com
```

The ORIGIN value must match the public HTTPS URL so form actions and cookies
behave correctly. Do not invent a domain or claim it is configured.

### HTTPS

- Public HTTPS is provided by Cloudflare for both Quick and named tunnels.
- The origin connection is HTTP over the loopback interface; it is not exposed
  to the network.
- `PROTOCOL_HEADER` and `HOST_HEADER` let adapter-node derive the public HTTPS
  origin from Cloudflare's forwarded headers.
- Verified through the tunnel: `/admin` redirects to the HTTPS login URL and
  the admin session cookie is `Secure`, `HttpOnly`, and `SameSite=Strict`.

### Authentication and admin protection

- `/admin` requires a valid signed session when auth is configured.
- Admin JSON/ZIP inspection actions reject unauthenticated requests.
- The raw-table API is intentionally public and read-only.
- `.env` must remain mode 600 and must never be committed.
- The tunnel exposes the same routes as localhost. Do not add an unauthenticated
  admin mutation endpoint.

To rotate the admin password later, generate a new verifier locally without
committing or logging the password:

```sh
read -s ADMIN_PASSWORD
export ADMIN_PASSWORD
npm run admin:hash
unset ADMIN_PASSWORD
```

Replace `ADMIN_PASSWORD_HASH` in `.env`, restart the app, and keep
`ADMIN_SESSION_SECRET` strong. Rotating the session secret invalidates existing
sessions.

### Android / Termux reliability

- Keep Termux installed in internal storage, not on removable storage.
- Use `termux-wake-lock` while hosting; the script does this automatically.
- Android battery optimization can still stop Termux. If the user wants longer
  uptime, they must manually set Termux to **Unrestricted** battery usage in
  Android settings (App info → Battery → Unrestricted) and avoid "force stop".
  The script does not change system settings.
- Keep the Termux notification visible; Android is more likely to keep a
  foreground service alive.
- Network transitions (Wi-Fi to mobile data, airplane mode, Android doze) can
  interrupt the tunnel. `cloudflared` reconnects, and the tunnel supervisor
  replaces a connector that stays dead for 90 seconds. A cloudflared restart
  changes the Quick Tunnel URL.
- A Cloudflare 1033 page means the tunnel connector was unavailable; it does
  not prove that SvelteKit is down. Check `status` before restarting anything.
- The tunnel is outbound-only, so no router port forwarding is required.
- Do not expect 24/7 availability from a phone. If the device sleeps, loses
  network, or Termux is killed, remote access stops.
- Use `ifconfig` only for diagnostics; never expose the internal port on a LAN
  interface.

### Recovery

| Symptom | Safe action |
| --- | --- |
| Cloudflare 1033 | Run `status`. The tunnel supervisor should restore a dead connector. If the URL changed, use `.runtime/public-url`. |
| Local page fails | Run `status`; inspect `.runtime/app.log`; the server supervisor restarts a dead or hung process. If it does not, run `restart`. |
| Tunnel process or connector dead | The tunnel supervisor restarts it within bounded backoff. Run `tunnel-start` if the supervisor itself is gone. |
| Quick URL stopped resolving | Read the current URL from `.runtime/public-url`; DNS can lag after a hostname change. Do not reuse the old URL. |
| Stale PIDs after a Termux restart | `down` then `up` |
| Port 3000 occupied | Find the listener; do not kill unrelated processes; change `ZEROERA_APP_PORT` if appropriate |
| Admin login unavailable | Verify `.env`, run `node scripts/setup-local-admin-auth.mjs`, restart |
| Phone rebooted | Open Termux, run `up`, then optionally re-check the URL |
| Repeated tunnel restarts | Check mobile-network stability and `.runtime/tunnel-supervisor.log`; a named tunnel with a domain is more stable than a Quick Tunnel. |

### Security notes

- The app binds loopback only; direct access from the device's mobile/LAN IP was
  verified to fail.
- Responses set `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin`, a restrictive
  `Permissions-Policy`, a minimal `Content-Security-Policy`
  (`frame-ancestors`, `base-uri`, `object-src`), and HSTS.
- The Rust CLI is never exposed through HTTP.
- No source data, game assets, database, tokens, or secrets are uploaded.
- Quick Tunnel URLs are public to anyone who knows them. Treat them as public
  wiki addresses, not private links.
- No Cloudflare Access policy or WAF rule is available without an account.
- Login throttling exists in the app, but there is no custom edge rate limit on
  the Quick Tunnel.
- The admin password file is a one-time bootstrap secret. Move the password to a
  password manager and remove the file.
- Do not put tunnel tokens, cookies, or `.env` values in shell history, logs, or
  frontend JavaScript.
- A provider-generated hostname is not a long-term production identity. Use a
  named tunnel and custom domain when the external account setup is complete.

## zrok Reserved Share hosting


Date: 2026-12-07
Public hostname: `https://sisyphus.share.zrok.io`
Local origin: `http://127.0.0.1:3000`

### Installed binary

- Termux package: `zrok 1.1.13-1` (native Android aarch64/bionic)
- CLI: `zrok`
- `zrok version`: `v1.1.x [developer build]`

The upstream GitHub release `v2.0.11` provides `zrok_2.0.11_linux_arm64.tar.gz`.
Its checksum was verified, but the binary requires the glibc interpreter
`/lib/ld-linux-aarch64.so.1`, which does not exist on Android. It was not
installed.

The Termux package supports the v1 reserved-share workflow:

```sh
zrok reserve public --unique-name sisyphus --json-output http://127.0.0.1:3000
zrok share reserved <share-token> --headless
```

### Account setup

Register at <https://myzrok.io>. In the zrok console, obtain the environment
token. Do not paste it into chat, Git, a URL, or a log.

In Termux:

```sh
read -r -s -p 'zrok token: ' ZROK_TOKEN
echo
zrok enable "$ZROK_TOKEN"
unset ZROK_TOKEN
zrok status
```

The enabled environment is stored locally under `~/.zrok`.

### Reservation

The public name `sisyphus` was accepted and reserved on
`share.zrok.io`. The reservation metadata is stored locally at:

```text
.runtime/zrok-reservation.json
```

That file is gitignored and must not be committed. The reservation must not be
released or deleted without explicit user permission. The assigned endpoint is
`https://sisyphus.share.zrok.io`.

### Hosting commands

The zrok share is managed by `scripts/zeroera-zrok-tunnel.sh`:

```sh
scripts/zeroera-zrok-tunnel.sh start
scripts/zeroera-zrok-tunnel.sh status --human
scripts/zeroera-zrok-tunnel.sh health
scripts/zeroera-zrok-tunnel.sh stop
```

The main hosting wrapper manages the SvelteKit server and selects zrok as the
primary tunnel when it is available:

```sh
scripts/zeroera-local-hosting.sh up
scripts/zeroera-local-hosting.sh status --human
scripts/zeroera-local-hosting.sh url
scripts/zeroera-local-hosting.sh down
```

`up` and `recover` are idempotent. When zrok starts successfully, Cloudflare is
stopped but its configuration remains available as a manual fallback:

```sh
scripts/zeroera-local-hosting.sh tunnel-start
```

`host:status` distinguishes the SvelteKit server, the zrok tunnel, and the
Cloudflare fallback. `host:check` checks the active primary URL.

### Reverse-proxy headers

The local server binds only to `127.0.0.1:3000`. zrok and Cloudflare both provide
the public HTTPS edge and forward to that origin.

adapter-node is configured with:

```text
PROTOCOL_HEADER=x-forwarded-proto
HOST_HEADER=host
ADDRESS_HEADER=X-Forwarded-For
XFF_DEPTH=1
```

`X-Forwarded-For` is used so login throttling sees a client address through
both tunnel providers. No internal port is opened on the LAN.

### Verification performed

- HTTPS certificate: valid wildcard certificate for `*.share.zrok.io`, issued
  by Amazon RSA 2048 M04, valid through 2027-02-26.
- Homepage, characters, items, enemies, story, database, search, and admin
  login: HTTP 200.
- Animated WebP asset: served as `image/webp` with the expected byte size.
- Admin login: Secure, HttpOnly session cookie established; authenticated admin
  page rendered.
- Unauthenticated admin action: HTTP 401.
- Security headers: nosniff, frame denial, referrer policy, permissions policy,
  minimal CSP, and HSTS present.
- External fetch from a different network path returned the ZeroERA page.
- Stopping and restarting the zrok share kept the same public hostname.
- Killing the zrok process caused its supervisor to restart it; the URL stayed
  the same and the site recovered.
- A full `down`/`up` cycle kept the public hostname and passed the public access
  checker.
- Cloudflare fallback was separately checked before being stopped.

### Interstitial

No interstitial was observed during external checks. zrok's pricing page says
an anti-phishing interstitial can be shown for public shares from unverified
free accounts; that page may appear for some visitors until the account is
verified. No payment information was added.

### Free-tier limits

The published free plan lists 5 GB per day, 25 environments, 50 share backends,
and 50 private access frontends. A prior zrok staff answer mentioned a
2-reserved-share limit for free accounts. The account's actual limit should be
checked in the zrok console.

### Remaining limitations

- zrok's public service is shared infrastructure with no guarantee of 24/7
  availability.
- Android can still suspend or kill Termux; the user may set Termux battery
  usage to Unrestricted manually.
- `zrok` 1.1.13 is older than upstream 2.0.11 because the upstream Linux binary
  is glibc-only.
- The Cloudflare fallback uses a changing Quick Tunnel hostname.
- No token, password, private key, or `.runtime` contents are committed.

## Tunnel Adapter Architecture


Implementation: `scripts/tunnel-adapter.mjs` (+ shared config in `scripts/domain-config.mjs`).

### Interface

Every provider implements the same verbs:

`start` · `stop` · `status` · `health` · `reconnect` · `rollback` · `hostname` · `diagnostics`

- Read-only verbs (`status`, `health`, `hostname`, `diagnostics`) always run.
- Mutating verbs (`start`, `stop`, `reconnect`, `rollback`) are **plans only** unless invoked with `--apply` **and** `DOMAIN_TUNNEL_MUTATION_CONFIRM=1`. Plans never contain credential values (file paths only); diagnostics output is secret-redacted.
- `getPublicHostname` semantics: the configured `PUBLIC_BASE_URL` hostname — identical across providers by design (DNS moves, name doesn't).

### Providers

#### zrok (current production, legacy)

- Delegates lifecycle to the existing supervisors (`zrok-public-supervisor.sh` + unified supervisor); the adapter never spawns a second tunnel and never duplicates supervision logic.
- `status` inspects the existing pid files and probes the public URL.
- Known limitation (measured 2026-12-09): OpenZiti circuit latency/instability from this device causes intermittent edge 502s — see the public-access investigation archived with UX-021.
- Custom-domain support: a reserved share hostname is provider-branded (`sisyphus.share.zrok.io`); treat as fallback only.

#### Cloudflare Tunnel (target adapter)

- Binary: `cloudflared` (verified present on the production device: version 2026.12.0). Path overridable via `CLOUDFLARE_TUNNEL_BINARY`.
- Credentials: tunnel token file referenced by `TUNNEL_CREDENTIALS_FILE` (outside repo). Without it, `start` correctly reports BLOCKED.
- Public hostname: a proxied CNAME in the Cloudflare zone pointing at `<tunnel-id>.cfargotunnel.com`, managed via `scripts/dns-adapter.mjs`. TLS terminates at the Cloudflare edge (see TLS doc); the origin stays loopback HTTP.
- Readiness gate: **not production-ready until** (a) a real tunnel exists under owner credentials, (b) the custom hostname resolves + TLS validates, and (c) external-device HTTPS/asset tests pass. Until then it is a staged adapter, exercised only via dry-run plans.

#### Adding a provider

1. Implement the verb set behind the same dispatcher contract (plans + guarded mutation).
2. Prove custom-hostname + HTTPS behaviour on a staging hostname.
3. Only then allow it as `TUNNEL_PROVIDER` in production env.

### Rollback semantics

`rollback` stops the candidate provider's process (adapter-managed only) and restores the previous provider via its own supervisor path; DNS/env rollback per `DNS_PROVIDER_MIGRATION.md` step 9. No application source change is involved at any step.

## Domain Portability Architecture


Goal: the public hostname never changes when tunnel/DNS providers change. Only DNS records and environment values move; application source does not.

### Layers

```
Users ──> https://<stable hostname>            (PUBLIC_BASE_URL)
              │  DNS (provider-managed zone, exportable)
              ▼
        Tunnel edge (Cloudflare Tunnel | zrok | …)   ← replaceable adapter
              │  http://127.0.0.1:3001 (loopback origin, always)
              ▼
        SvelteKit origin (adapter-node)  ── env: ORIGIN=<public URL>, forwarded headers trusted ×1
```

### Environment contract (`config/domain.example.env`)

| Variable | Meaning | Default today |
| --- | --- | --- |
| `PUBLIC_BASE_URL` | Stable public origin | legacy fallback `https://sisyphus.share.zrok.io` (flagged) |
| `PUBLIC_API_URL` | API origin (same-origin by default) | = PUBLIC_BASE_URL |
| `PUBLIC_ASSET_URL` | Asset origin (same-origin by default) | = PUBLIC_BASE_URL |
| `PUBLIC_STATUS_URL` | Status/health base | = PUBLIC_BASE_URL |
| `TUNNEL_PROVIDER` | `cloudflare` \| `zrok` \| `none` | unset (legacy zrok runtime) |
| `TUNNEL_ORIGIN_URL` | Loopback origin (enforced) | `http://127.0.0.1:3001` |
| `TUNNEL_CREDENTIALS_FILE` | Path to tunnel credential file (outside repo) | — |
| `DNS_PROVIDER` | `cloudflare` \| `generic` \| `none` | unset |
| `CLOUDFLARE_API_TOKEN_FILE` | Path to scoped API token file (outside repo) | — |
| `CLOUDFLARE_ZONE_ID` | Zone id of the custom domain | — |

Resolution lives in `scripts/domain-config.mjs` (`loadDomainConfig`): PUBLIC_* fall back to PUBLIC_BASE_URL; PUBLIC_BASE_URL falls back to the legacy zrok URL with an explicit warning so current production is unchanged until migration.

### Current-state audit findings (2026-12-10)

- **No hardcoded provider URLs in `src/`** (grep-verified; `scripts/check-domain-portability.mjs` now regression-guards this).
- Ops scripts (`zeroera-supervisor.sh`, `production-auto-deploy.sh`, `ops-status.mjs`) previously hardcoded the zrok URL; they now read `PUBLIC_BASE_URL` with the legacy default — behavior identical until the env is set.
- SvelteKit is configured inline in `vite.config.ts` (adapter-node; dev server loopback only). No `paths.base`, so assets are relative (`./_app/...`) and host-independent.
- **CORS:** none configured — the app is same-origin only; no cross-origin API consumers exist to re-point.
- **CSP (hooks.server.ts):** `frame-ancestors 'none'; base-uri 'self'; object-src 'none'` — no origin allowlists to update. HSTS is emitted (meaningful on HTTPS).
- **Cookies:** locale + admin session cookies are host-scoped by default; a hostname migration means users re-select locale/re-login once. No `Domain=` attribute pins the old host.
- **OAuth/WebSockets:** none present. **Canonical/OG/sitemap/robots:** none emitted (no absolute URLs anywhere) — portable by construction; adding them later must use `PUBLIC_BASE_URL`.
- `zeroera-local-hosting.sh` parses `trycloudflare.com` URLs for **ephemeral dev quick-tunnels only** — not a production path; documented, left as-is.

### Migration principle

Changing PUBLIC_BASE_URL (env) + DNS record (zone) + tunnel adapter selection moves the public entry point. No source edits. Rollback = revert env + DNS record. See `DNS_PROVIDER_MIGRATION.md` and `DOMAIN_DEPLOYMENT_RUNBOOK.md`.

## Domain Deployment Runbook


Owner-operated steps are marked **OWNER**. Everything else can be scripted/dry-run. No step requires application source changes.

### 0. Preconditions

- [ ] Repo checks green: `npm run check`, `npm test`, `node scripts/check-domain-portability.mjs`
- [ ] Current production healthy locally: `node scripts/check-tunnel-health.mjs` (origin 200)
- [ ] Backups: export current DNS/tunnel state (step 4 of migration doc) before any change

### 1. Domain (OWNER)

1. Create Cloudflare account; add the prospective domain as a site (free plan) → note the two assigned nameservers.
2. Create EU.org Handle; submit domain request with the Cloudflare nameservers (≥4-char name; direct `eu.org` or an open subdomain).
3. Wait for EU.org validation email. **Do not announce a hostname until approved.**

### 2. DNS (OWNER credentials, scripted apply)

4. Write records JSON (apex CNAME → `<tunnel-id>.cfargotunnel.com`, proxied) — tunnel must exist first (step 3) or use a staging hostname.
5. `node scripts/dns-adapter.mjs validate records.json` → `plan records.json` (review payloads).
6. Export backup: `node scripts/dns-adapter.mjs export > dns-backup-pre-domain.json` (token via `CLOUDFLARE_API_TOKEN_FILE`, outside repo).
7. Apply: `DOMAIN_DNS_MUTATION_CONFIRM=1 node scripts/dns-adapter.mjs apply records.json --apply`.

### 3. Tunnel (OWNER credentials, staged first)

8. Create tunnel in Cloudflare Zero Trust; save token to the credentials file outside the repo (`TUNNEL_CREDENTIALS_FILE`).
9. Stage on a **test hostname** first: `TUNNEL_PROVIDER=cloudflare node scripts/tunnel-adapter.mjs diagnostics`, then guarded `start --apply` with `DOMAIN_TUNNEL_MUTATION_CONFIRM=1`.
10. `node scripts/check-dns-health.mjs` (with staging PUBLIC_BASE_URL) — resolution + TLS must pass.
11. `node scripts/check-tunnel-health.mjs` — origin/public/CSS must classify `ok` repeatedly (≥3 runs, ≥10 min apart).

### 4. External verification (OWNER — required)

12. From a device **off** the server network (phone on mobile data): load the staging hostname; confirm styled rendering (CSS applied), no console 502 storm, assets load.
13. Only after step 12 passes: repeat steps 2–11 for the production hostname. Do not disrupt the current production hostname during staging tests.

### 5. Cutover

14. Set runtime env (supervisor environment, not git): `PUBLIC_BASE_URL=https://<hostname>`, `TUNNEL_PROVIDER=cloudflare`, `DNS_PROVIDER=cloudflare`, `TUNNEL_ORIGIN_URL=http://127.0.0.1:3001`.
15. Restart supervisors via their normal mechanism; confirm `check-tunnel-health` = ok and local app unchanged.
16. External test again (step 12) on the production hostname, Wi-Fi + mobile.

### 6. Rollback

1. Restore DNS from the step-6 backup (`apply` the backup JSON).
2. Unset `PUBLIC_BASE_URL` + `TUNNEL_PROVIDER` in runtime env (legacy zrok fallback resumes automatically).
3. Restart supervisors; verify with both check scripts + external load test.

### 7. Acceptance evidence to collect

DNS export file · `check-dns-health` output (TLS authorized, SAN includes hostname) · `check-tunnel-health` ok ×3 · external screenshots (styled page, desktop+mobile) · confirmation that no recurring paid service was introduced and no secrets entered the repo.

## DNS Provider Migration


Provider-independent records live in a small JSON schema (validated by `scripts/dns-adapter.mjs`):

```json
{ "zone": "wiki.example.eu.org",
  "records": [ { "name": "@", "type": "CNAME", "content": "<tunnel-id>.cfargotunnel.com", "proxied": true } ] }
```

The domain **registry** (EU.org delegation) and the DNS **provider** (Cloudflare zone) are separate components: EU.org only stores NS pointers; all records live in the exportable zone file above.

### Procedure (manual steps marked OWNER)

1. **OWNER — EU.org registration:** create Handle at nic.eu.org; choose a ≥4-character name (direct `eu.org` or an open subdomain such as `NET.eu.org`); obtain Cloudflare nameservers first (step 2), then submit the EU.org request with them; wait for validation email. *Do not submit before nameservers answer for the zone.*
2. **OWNER — Cloudflare zone:** add the domain as a site (free plan). Cloudflare assigns two nameservers. Add the zone even before EU.org approval completes.
3. **Records (dry-run first):** write records JSON (apex CNAME → tunnel hostname, proxied). Validate + plan:
   - `node scripts/dns-adapter.mjs validate records.json`
   - `node scripts/dns-adapter.mjs plan records.json` (prints API payloads, sends nothing)
4. **Backup/export (before every change):** `CLOUDFLARE_API_TOKEN_FILE=… CLOUDFLARE_ZONE_ID=… node scripts/dns-adapter.mjs export > backup-$(date +%F).json`
5. **Apply (guarded):** `DOMAIN_DNS_MUTATION_CONFIRM=1 node scripts/dns-adapter.mjs apply records.json --apply` — upserts by name+type+content. Token file stays outside the repo; token should be zone-scoped (Zone.DNS Edit + Zone.Zone Read only).
6. **Delegate:** ensure EU.org request carries exactly the two Cloudflare nameservers; wait for approval + propagation.
7. **Verify:** `node scripts/check-dns-health.mjs` (resolution + TLS), `node scripts/check-tunnel-health.mjs` (origin/public/assets).
8. **Cut over app env:** set `PUBLIC_BASE_URL`, `TUNNEL_PROVIDER=cloudflare`, `DNS_PROVIDER=cloudflare` in the *runtime* environment of the supervisors (not in git); restart supervisors via their normal mechanism.
9. **Rollback:** restore previous records from the step-4 backup (re-apply), unset `PUBLIC_BASE_URL` (legacy zrok fallback resumes), restart supervisors. DNS TTL for proxied records is automatic (Cloudflare proxy) — rollback is record-level, no propagation wait beyond edge refresh.

### Rules

- Never commit API tokens or zone exports containing secrets (exports contain only public records; still keep them as ops artifacts).
- Never point the production hostname at an untested tunnel: test with a staging hostname first (`TUNNEL_PROVIDER` staging record, step 7 checks), per runbook.
- Avoid automated DNS failover until both providers have independently passed external tests.

## TLS and Certificate Management


### Today (zrok)

- Edge TLS is terminated by zrok/OpenZiti. Verified live 2026-12-10 with `scripts/check-dns-health.mjs`:
  - Certificate authorized, issuer Amazon, `validTo: Feb 26 23:59:59 2027 GMT`, SANs `*.share.zrok.io`, `*.shares.zrok.io`, `*.zrok.io`.
  - This is a **provider-managed shared certificate** for the branded hostname — it cannot be reused for a custom hostname.
- Origin is plain HTTP on loopback (`127.0.0.1:3001`) with adapter-node forwarded-header trust (`PROTOCOL_HEADER=x-forwarded-proto`, `HOST_HEADER=host`, `ADDRESS_HEADER=X-Forwarded-For`, `XFF_DEPTH=1`). The app also emits HSTS (effective once served over HTTPS).

### Target (custom domain on Cloudflare)

- Cloudflare issues and renews the edge certificate for the zone automatically (Universal SSL) once the hostname is proxied to the tunnel. No certificate files to manage on the device, no ACME client needed.
- Validation steps per hostname: DNS resolves to Cloudflare edge → TLS `[authorized]` true via `check-dns-health.mjs` → SAN list contains the custom hostname → external browser shows no warning (owner/external test).
- Origin remains loopback HTTP; `ORIGIN` env = `PUBLIC_BASE_URL`; forwarded-header settings unchanged. Do **not** expose port 3000/3001 beyond loopback.
- If a future provider requires origin-side TLS (mTLS/origin certs), that is a provider-adapter change, documented then — never by exposing the dev port.

### Rules

- Never disable TLS verification, HSTS, CSP, or auth to "make it load" (hard constraint).
- Certificate problems are diagnosed with `check-dns-health.mjs` output (issuer/validity/SANs), not by weakening settings.
- Cookie note: admin session + locale cookies are host-scoped; after hostname migration users authenticate again on the new host (expected, documented in runbook).

## Deployment Automation Investigation


Status: **BLOCKED / NOT IMPLEMENTED** · Date: 2026-12-09 · Base commit: `656a25a`.

### Current production mechanism

- Production runs on Termux/Android under `~/ScarletTide-Wiki/.runtime/production/`.
- `supervisor.sh` keeps an adapter-node server alive on `127.0.0.1:3001`.
- `zrok-public-supervisor.sh` keeps the reserved public share `https://sisyphus.share.zrok.io` pointed at `127.0.0.1:3001`.
- Deployment in this cycle was performed locally: build from commit `656a25a`, back up the old build, replace the build, restart the app supervisor, verify local routes and public routes.
- Deployed metadata: `~/ScarletTide-Wiki/.runtime/production/deployed-commit.json`.

### What GitHub Actions can currently reach

GitHub-hosted runners can reach the public internet, but they cannot reach the Termux supervisor:

- No self-hosted runner is registered: GitHub API reports `total_count: 0`.
- The zrok share exposes the public **application** over HTTP; it is not an authenticated deployment control plane.
- There is no inbound SSH or authenticated deployment endpoint into the Termux device.
- No deployment credentials are stored in the repository or workflow.

### Options evaluated

| Option | Security | Feasibility | Decision |
| --- | --- | --- | --- |
| Self-hosted GitHub Actions runner on Termux | Good if restricted to a protected environment, least-privilege labels and manual approval | Technically possible; requires runner registration token, persistent supervision, workspace isolation and secret hygiene | **Recommended next step**, not implemented |
| Authenticated deployment endpoint (mTLS/HMAC) behind the existing tunnel | Good only with a real auth design, replay protection and audit log | Requires a new local agent/service and a new authenticated route; risks exposing production | **Rejected for now**; would change the tunnel surface and needs explicit approval |
| Public unauthenticated webhook | Unacceptable | Easy but unsafe | **Rejected** |
| Duplicate server/tunnel | Unacceptable | Would create conflicting production | **Rejected** |
| Manual local deployment (current) | Good: human/agent on the device, no remote attack surface | Operationally manual | **In use** |

### Recommended architecture (when approved)

1. Install a GitHub Actions runner on the Termux host with labels `self-hosted`, `termux`, `production`.
2. Scope the runner to this repository only.
3. Put the deployment job behind a GitHub `production` Environment with required reviewers and a concurrency group (`deploy-production`, `cancel-in-progress: false`).
4. The job checks out the exact commit, builds, backs up the current build, swaps atomically, restarts the existing supervisor and runs the read-only production probe.
5. Store no production secrets in the workflow; the runner uses the local `.env` already present on the device and never prints it.
6. Keep the existing zrok tunnel and supervisor; do not create a second tunnel.
7. Keep a known-good build directory for rollback.

### Exact blockers

- No registered self-hosted runner (`total_count: 0`).
- No secure inbound control channel to the Termux host.
- The public zrok share is an application endpoint, not a deployment endpoint.
- Installing a runner / changing production access requires explicit approval and secure registration-token handling.
- Public availability is intermittent (502/DNS/timeouts observed), so deployment verification must remain `BLOCKED` or `DEGRADED` when the tunnel is unhealthy.

### Acceptance status

- Investigation: **COMPLETE**.
- Secure automation: **BLOCKED**, not claimed as done.
- Current deployment path: **manual/local, verified**.

## Termux production watcher


The production site runs from `main` as a supervised Node process on
`127.0.0.1:3001`, published through the existing reserved zrok share
`sisyphus`. `scripts/production-auto-deploy.sh` keeps that process on the
latest `origin/main` commit without systemd.

### Commands

Run from the production checkout (or a clean worktree whose `.runtime/production`
points at the real production state):

```bash
scripts/production-auto-deploy.sh start     # start the background watcher
scripts/production-auto-deploy.sh status    # structured status JSON
scripts/production-auto-deploy.sh stop      # stop the watcher (production keeps running)
scripts/production-auto-deploy.sh once      # one deploy cycle, no daemon
```

The watcher is a `setsid` background process with a PID file, an advisory
`flock`, and a stop file. `start` refuses to create a second instance while the
recorded PID is alive. `status` reports a stale PID as `watcherRunning: false`.
Every child the watcher spawns (npm builds, candidate server, application
supervisor) closes the flock fd (`9>&-`): locks are tied to the open file
description, so an inheriting long-lived child would keep the deployment lock
held forever if the watcher died mid-deploy. Startup logs
`event=watcher-start root=… head=…`, and `status` reports `watcherRoot` /
`watcherHeadSha`, so a stale worktree script controlling deployment is visible
immediately. Keep the executing checkout (`ZEROERA_WATCHER_ROOT` under the
unified supervisor) at or beyond the production baseline.

### Safety properties

- It only deploys when `origin/main` differs from `.runtime/production/deployed-sha`.
- Before the app build, the deploy worktree runs `data:build` and `data:validate` from the target commit; failures (`data-build-failed` / `data-validation-failed`) leave production untouched. The candidate reads `DATA_DIR`/`TABLE_DIR` from that worktree, promotion ships normalized data and raw tables inside the build directory (`build/data`, `build/raw-tables`) so rollback restores paired data, and restart injects `DATA_DIR`/`TABLE_DIR` for the supervised server. Regression coverage: `tests/production-watcher.test.mjs` (14 tests).
- A build or candidate health check failure leaves the running production build untouched.
- The current build is moved to `build.previous-<timestamp>` before replacement; a failed restart restores it.
- The candidate server binds an ephemeral port whose bindability is proven immediately before startup (`port_is_bindable`), so an unrelated process on a fixed port cannot produce a false health pass. An occupied forced port (`ZEROERA_CANDIDATE_PORT`) fails the deployment at once. The candidate's exact PID is recorded and re-verified after every probe; where the platform allows it (`ss` or readable `/proc/net/tcp`), listen-socket ownership by that PID is also required — on Termux/Android it is unavailable and logged as unverifiable. Candidate output goes to a dedicated log so `EADDRINUSE` is detected explicitly, and the served immutable asset's SHA-256 must match this build's asset bytes before any swap. Regression coverage: `tests/production-watcher.test.mjs`.
- It never starts the zrok tunnel; the existing `zrok-public-supervisor.sh` owns the reserved share.
- It refuses to start a duplicate app server if port 3001 is still occupied or an orphan supervisor exists.
- The deployed SHA is written only after the production health check succeeds.
- Builds are bounded by `ZEROERA_BUILD_TIMEOUT` (default 900 seconds).

### Status fields

`status` prints JSON with:

| Field | Meaning |
| --- | --- |
| `watcherPid`, `watcherRunning` | Live watcher process, not just a stale PID file |
| `watcherRoot`, `watcherHeadSha` | Checkout whose script is executing, and its short HEAD (or `unknown`) — misalignment diagnostic |
| `intervalSeconds` | Poll interval (`ZEROERA_DEPLOY_INTERVAL`, default 300) |
| `deployedSha`, `originMainSha`, `upToDate` | Deployed vs remote commit |
| `localProductionHttp` | Local health response from port 3001 |
| `publicUrl` | Existing reserved zrok URL |
| `registryUpdatedAt` | Crowdin language registry timestamp |
| `translationSyncAt` | Last Crowdin translation sync timestamp |
| `lastBuildResult`, `lastHealthCheck` | Latest build and health outcomes |
| `lastDeployAt`, `lastDeploySha`, `lastError`, `lastResult` | Latest deployment state |
| `lastLog` | Final log line for quick inspection |

State is stored in `.runtime/production/auto-deploy-state.json`; the full log is
`.runtime/production/auto-deploy.log`. No token or credential is written to
either file.

### Environment overrides

| Variable | Default | Purpose |
| --- | --- | --- |
| `ZEROERA_DEPLOY_INTERVAL` | `300` | Seconds between checks |
| `ZEROERA_DEPLOY_WORKTREE` | `$HOME/.zeroera-production-deploy` | Clean detached build worktree |
| `ZEROERA_BUILD_TIMEOUT` | `900` | Build timeout in seconds |
| `ZEROERA_PRODUCTION_PORT` | `3001` | Local production port |
| `ZEROERA_CANDIDATE_PORT` | ephemeral | Force the candidate health-check port (tests); an occupied port fails the deployment before startup |
| `ZEROERA_ENV_FILE` | `$ROOT/.env` | Env file for the candidate server |
| `ZEROERA_DATA_DIR` | `$DEPLOY_WORKTREE/data/normalized` | Normalized data for the candidate check (built from the target commit) |
| `ZEROERA_TABLE_DIR` | `$DEPLOY_WORKTREE/data/source/game-tables/…` | Raw game tables for the candidate check |

### Known infrastructure limitation

The reserved zrok share can be unreachable when zrok/OpenZiti edge routers are
unhealthy. That is a tunnel/network failure, not an application failure; the
watcher and the local production server keep working. DNS, domain, hosting
provider, and tunnel architecture are not changed to hide it.

## ZeroERA self-operating architecture


```text
                    ┌──────────────────────────────┐
                    │ Crowdin project 950551       │
                    │ zh-CN → targets (API)        │
                    └──────────────┬───────────────┘
                                   │ GitHub Actions (schedule / dispatch)
                    ┌──────────────▼───────────────┐
                    │ crowdin-sync.yml             │
                    │ registry + export + validate │
                    │ prune empty + PR to main     │
                    └──────────────┬───────────────┘
                                   │ squash merge
                    ┌──────────────▼───────────────┐
                    │ main                         │
                    └──────────────┬───────────────┘
                                   │ git fetch (300 s)
┌──────────────────────────────────▼───────────────────────────────────┐
│ Termux host                                                          │
│  zeroera-supervisor.sh (unified, owns nothing directly)              │
│   ├─ production supervisor.sh → Node :3001 (existing build)          │
│   ├─ production-auto-deploy.sh watcher (candidate build/health)       │
│   └─ zrok-public-supervisor.sh → reserved share "sisyphus"           │
│        └─ https://sisyphus.share.zrok.io                              │
└──────────────────────────────────────────────────────────────────────┘
```

### Process lifecycle

1. `zeroera-supervisor.sh start` creates a `setsid` daemon with PID/lock files.
2. Every `ZEROERA_WATCHDOG_INTERVAL` (default 60 s) `ensure_all` runs:
   - app supervisor alive? child alive?
   - watcher alive?
   - local HTTP 200? only then touch zrok.
   - zrok supervisor/share alive?
3. Missing services are started exactly once; duplicates are refused by PID liveness + cmdline ownership.
4. `health-state.json` is rewritten each cycle; `ops:status` aggregates it with Crowdin/watchdog data.

Recovery bounds: `ZEROERA_MAX_RESTARTS` consecutive failures → state `FAILED`, logs preserved, no infinite loop.

### Boot

`scripts/operations/termux-boot-zeroera.sh` is the Termux:Boot entrypoint (not yet installed —
see runbook). It acquires a wake lock if available, then `start` → `recover` → `status`.

### Crowdin scheduling

Native cron was moved off `:00/:30` to `7,37 * * * *` and the trigger event is logged.
This does **not** by itself prove GitHub will fire it. `crowdin-schedule-watchdog.mjs`
classifies freshness from real run history; an owner-authorized external scheduler may
`workflow_dispatch` the existing workflow (never a second sync workflow).

### Deployment

The existing watcher remains authoritative: fetch `origin/main`, compare deployed SHA,
build in a clean detached worktree, candidate health check on an ephemeral port,
asset identity, atomic promotion, deployed SHA written only after health passes,
previous build kept for rollback. Data build/validate run in CI and in the candidate
pipeline via `npm run data:build`/`data:validate` before `npm run build`.

### Human approval boundaries

Automatic: discovery reads, empty-export pruning, registry reconciliation, data build,
candidate build/health, watcher/zrok recovery, status reporting.
Gated: translation upload/edit/approval, locale promotion, production writes
(`CROWDIN_PRODUCTION_WRITES_ENABLED=false` default), destructive Crowdin mutations,
new external accounts/credentials, hosting/DNS changes, paid services.

### Rollback

Previous production builds stay in `.runtime/production/build.previous-*`; the watcher
restores them on restart failure. Stale PID files never start duplicates.

## ZeroERA supervisor runbook


### Commands

```bash
bash scripts/operations/zeroera-supervisor.sh start
bash scripts/operations/zeroera-supervisor.sh status
bash scripts/operations/zeroera-supervisor.sh health
bash scripts/operations/zeroera-supervisor.sh recover
bash scripts/operations/zeroera-supervisor.sh logs supervisor|app|zrok|watcher
bash scripts/operations/zeroera-supervisor.sh stop     # supervisor only; services keep running
bash scripts/operations/zeroera-supervisor.sh restart
npm run ops:status
npm run ops:watchdog
```

Environment overrides: `ZEROERA_STATE_DIR` (default `$ROOT/.runtime/production`),
`ZEROERA_OPS_DIR`, `ZEROERA_PRODUCTION_PORT` (3001), `ZEROERA_WATCHDOG_INTERVAL` (60),
`ZEROERA_MAX_RESTARTS` (5), `ZEROERA_ENV_FILE`, `ZEROERA_DATA_DIR`.

Production state lives in the production checkout's `.runtime/production`. When running the
supervisor from another worktree, set `ZEROERA_STATE_DIR` to that directory.

### What to do when something is down

| Symptom | Action |
| --- | --- |
| Local 3001 down, public down | `recover` (app first, then zrok). Do not start a duplicate server manually. |
| Local 200, public 502/timeout | Tunnel problem. `recover` restarts only the zrok supervisor; never restart the app for this. |
| Watcher down | `recover` starts it; it resumes from deployed SHA without deploying. |
| Stale PID files | The supervisor verifies liveness + cmdline; dead PIDs are ignored/replaced. |
| Repeated failures | After `ZEROERA_MAX_RESTARTS` the state becomes `FAILED`; read `zeroera-supervisor.log`, fix the cause, then `start` again. |

### Scheduling watchdog

`npm run ops:watchdog` exits `2` when no successful Crowdin sync happened within
`--max-age-minutes` (default 45). It never dispatches anything. To enable external dispatch the
owner must authorize one credential with `actions:write` on this repository only; the scheduler
then calls:

```bash
gh workflow run crowdin-sync.yml --ref main -f mode=sync
```

with a time-window idempotency check (skip if a successful sync already ran inside the window).

### Termux:Boot (OWNER SETUP REQUIRED)

Termux:Boot is **not installed** on this device (`pm path com.termux.boot` is empty, no
`~/.termux/boot` directory). Boot automation is therefore **not active**.

One-time owner steps:

1. Install Termux:Boot from F-Droid (same signature family as Termux).
2. Open Termux:Boot once so Android registers it, and exempt Termux from battery optimisation.
3. Install the boot script:

```bash
mkdir -p ~/.termux/boot
cp scripts/operations/termux-boot-zeroera.sh ~/.termux/boot/00-zeroera
chmod +x ~/.termux/boot/00-zeroera
```

4. Reboot once and verify with `zeroera-supervisor.sh status` plus a public probe.

Validate the installation without starting anything first:

```bash
bash scripts/operations/termux-boot-zeroera.sh --preflight
```

It must print `ok` for the supervisor script, both production supervisor scripts, the env file,
and normalized data. The script resolves the deploy worktree first, pins
`ZEROERA_STATE_DIR` to the production state directory, checks files with `-f` (repo scripts are
mode 600, not executable), and logs failures to `.runtime/production/zeroera-boot.log`.
Boot persistence is **not** classified PASS until a real reboot is followed by verified recovery
(activation check: `zeroera-supervisor.sh status` shows overall HEALTHY after that reboot).

No root is required and no Android security setting is bypassed by this script.

## ZeroERA recovery matrix


| Failure | Detection | Automatic action | Owner action |
| --- | --- | --- | --- |
| App supervisor dead, local down | Watchdog cycle: PID/cmdline + HTTP != 200 | Start existing `supervisor.sh` once; verify local 200 | If repeated: read `server.log` |
| App child dead, supervisor alive | Child PID/cmdline check | Existing supervisor loop restarts child (5 s backoff) | None unless loop fails |
| Watcher dead/stale PID | PID liveness + cmdline | `production-auto-deploy.sh start` (resumes from deployed SHA; no deploy on restart alone) | None |
| zrok supervisor/share dead, local 200 | PID liveness; public != 200 | Restart only `zrok-public-supervisor.sh`; verify public after | If OpenZiti edge is down: wait/retry (bounded) |
| Local 200, public timeout/502 but share alive | Public probe while local passes | No app restart; bounded zrok restart attempts only | External network/OpenZiti incident |
| Watcher build/candidate fail | Watcher state `candidate-health-failed`/`build-failed` | Production untouched; previous build retained | Fix code/build; watcher retries next cycle |
| Crowdin sync stale > 45 min | `crowdin-schedule-watchdog` STALE | Report only (no dispatch without owner credential) | Authorize external dispatcher or wait for GitHub schedule |
| Empty Crowdin export for enabled language | Registry `usableStrings = 0` | Locale stays unselectable; empty exports pruned | Translate content; registry promotes automatically |
| Consecutive supervisor failures ≥ max | Failure counter | State `FAILED`, logs preserved, stop retrying | Investigate logs, then `start` |

Invariants: never two app servers, never two zrok shares, never deploy without candidate PASS,
never write deployed SHA before health passes, never print secrets in status/logs.
