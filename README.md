# Sisyphus · ZeroERA Database

A community database for **Thủy Triều Đỏ: ZeroERA** in English, Vietnamese, Japanese,
Russian and Simplified Chinese: characters, Tidemarks, equipment, items, enemies, stages, story and game modes. It is
built from the game's own tables and text map and is not an official site.

Live: <https://sisyphus-ze.vercel.app>

## Quick start

Needs Node.js 22.18 or newer (CI uses 24).

```bash
npm install
npm run data:build      # checks the sources and writes data/normalized/ (about 2 s)
npm run dev             # development server
```

`data/normalized/` is generated and not in Git, so build it once after every checkout, and
again after changing the build script, the text maps or an overlay: `npm run build` does not.

Before a pull request:

```bash
npm run data:validate   # counts, IDs, links, sources
npm run check           # types
npm test                # unit tests
npm run build           # production build
npm run test:e2e        # starts that build and checks its routes
```

To look at the production build:

```bash
ORIGIN=http://127.0.0.1:4173 HOST=127.0.0.1 PORT=4173 node build
```

## How it works

```text
data/source, data/secondary      the game's tables and texts, never edited (checksums)
data/crowdin, data/archive-overlay   translations and archive chapters, edited here
        │
        ▼  scripts/build-data.ts, with its steps in scripts/lib/
data/normalized/*.json
        │
        ▼  src/lib/server/, one language per page
src/routes/                      SvelteKit pages; pictures and voices come from Cloudflare R2
```

There is no database, no login and no write API. Every page is rendered on the server.

| Folder | Holds |
| --- | --- |
| `src/routes`, `src/lib` | Pages, components, helpers, interface texts (`src/lib/messages`) |
| `scripts` | Data build, validation, asset lists, localization tools, hosting helpers |
| `data` | Sources, translations, asset registries |
| `tests` | Unit tests of the data and the helpers (`node:test`) |
| `qa` | Browser tests of the whole site (own package, own README) |
| `security` | Audit, hardening notes, response playbook |
| `tools/zeroera`, `contracts` | Rust tool that audits the source tables, and its output formats |
| `docs` | Everything below |

## Rules worth knowing first

- `AGENTS.md` is the working agreement, `CLAUDE.md` lists pages the owner removed on purpose.
- Nothing is invented: missing data is shown as missing, and a text without a translation stays
  Chinese and is marked. Every record keeps its source table, ID and translation source.
- An ID is unique only within its table: a reward or cost is a type and an ID together.
- No game pictures in the repository, except the small crops in `static/cards`.
- Merging to `main` deploys to production (Vercel).

## Documentation

| Topic | File |
| --- | --- |
| Structure, routes, request flow | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| Generated data, file by file, with counts and gaps | [`docs/DATA_DICTIONARY.md`](docs/DATA_DICTIONARY.md) |
| Colours, type, layout patterns | [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) |
| Translation layers and their order | [`docs/TRANSLATION_POLICY.md`](docs/TRANSLATION_POLICY.md) |
| Japanese texts, readings above kanji, terms | [`docs/JAPANESE.md`](docs/JAPANESE.md) |
| Russian texts, the player's name, terms | [`docs/RUSSIAN.md`](docs/RUSSIAN.md) |
| Pictures, voices and the R2 bucket | [`docs/ASSET_R2_PIPELINE.md`](docs/ASSET_R2_PIPELINE.md) |
| Story scripts and chapters of the fan archive | [`docs/ARCHIVE_612346_INTEGRATION.md`](docs/ARCHIVE_612346_INTEGRATION.md) |
| Game source files and their fields | [`docs/SOURCE_INVENTORY.md`](docs/SOURCE_INVENTORY.md), [`docs/SOURCE_TABLE_SCHEMA_INVENTORY.md`](docs/SOURCE_TABLE_SCHEMA_INVENTORY.md) |
| Hosting on Vercel and elsewhere | [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md), [`docs/SELF_HOSTING.md`](docs/SELF_HOSTING.md) |
| Continuous integration | [`docs/CI.md`](docs/CI.md) |
| Purpose, status, handover | [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md), [`docs/DEVELOPMENT_STATUS.md`](docs/DEVELOPMENT_STATUS.md), [`docs/AGENT_HANDOFF.md`](docs/AGENT_HANDOFF.md) |
