# Continuous integration

Three workflows in `.github/workflows/`. None of them deploys: Vercel builds every push to
`main` by itself. All have read-only repository permission, use no secrets, and pin their
actions to a commit.

| Workflow | Runs on | Checks |
| --- | --- | --- |
| `ci.yml` | pull requests | **Node checks**: types, data build and validation, unit tests, production build, smoke test. **Rust checks**: `cargo test` of `tools/zeroera` |
| `security.yml` | pull requests, `main` | **Security checks**: secret scan of the working tree, `npm audit` of production dependencies, unit tests, production build |
| `qa.yml` | pull requests, `main`, daily at 03:00 UTC | **Local staging QA**: builds the site and drives it with a browser (`qa/`), 6–10 minutes. **Read-only production probe**: not on pull requests |

A pull request is ready when Node, Rust, Security and QA checks and the Vercel preview are green.

## The same checks locally

```bash
npm ci
npm run data:build && npm run data:validate
npm run check
npm test
npm run build && npm run test:e2e
node scripts/security/secret-scan.mjs
npm run rust:test
```

For the browser suite see [`qa/README.md`](../qa/README.md).

## Skipped on purpose

- Three Rust tests need files that are not in the repository (named in `ci.yml` with the reason).
- The visual baselines of `qa/` depend on the renderer and are not part of `--suite=all`.
- There is no linter.

`npm test` fails when the localization artifacts no longer match the text maps. Rebuild them in
this order, because the second script reads what the first one writes:

```bash
node scripts/localization/build-intelligence.mjs
node scripts/localization/build-multilingual-intelligence.mjs
```
