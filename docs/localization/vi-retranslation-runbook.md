# VI retranslation runbook - instructions for the next session

Mission: keep retranslating the Vietnamese locale (Crowdin project 950551,
`sca-tid-zeroera`) toward HoYoverse-grade quality, in verified batches, and keep
the website pipeline in sync. Work from `/data/data/com.termux/files/home/worktrees/zeroera-ux021`
unless stated otherwise.

## 1. State to read first

| File | What it holds |
|---|---|
| `data/localization/VI_RECHECK_2026-12-13.md` | what was fixed, session tally, open backlog |
| `docs/localization/vietnamese-style-guide.md` | style rules + glossary of established names/terms |
| `docs/localization/quality-overhaul-audit-2026-12-13.md` | per-language inventory, severity classes, honest scorecard |
| `scripts/localization/qa-audit.mjs` | offline QA over the committed exports |

Roughly 290 VI entries were repaired before this handoff. All edits were
in-place replaces on Crowdin, so all 13,229 VI approvals still exist.

## 2. Environment facts (learned the hard way)

- Crowdin is reachable only through the `crowdin` MCP server inside Code Mode
  (`execute`, `tools.crowdin.*`). After an OpenCode server restart the catalog
  may briefly contain only `opencode`; retry a later turn - it comes back.
- The shell has **no** `CROWDIN_PERSONAL_TOKEN`. Never look for one and never ask
  for secrets: write through the MCP tools instead.
- `execute` has **no filesystem access**. To move large data between `execute`
  and the shell: return it from `execute` with a big padding field so the harness
  stores the full output as JSON under
  `~/.local/share/opencode/tool-output/tool_*`, then read/parse that file from
  the shell. This trick is how the website export patches were produced.
- Every `execute` call starts fresh: nothing persists between calls, so each
  scan must re-fetch.
- Re-serializing JSON must preserve the file's exact format. Detect the format
  from the ORIGINAL document (indent 2 / tab, trailing newline or not) before
  mutating it; a patched doc can never equal the original raw text.

## 3. Queue selection (worst-first)

Fetch all strings + all VI translations (page `limit: 500` until a short page),
join by `stringId`, then score each target:

```
score = 3 * (duplicated number fragments) + 2 * (adjacent repeated words)
      + 1 * (letter/digit glue such as "phút44")
      + 5 * (Han characters)
```

Take the highest scores, skip entries already reviewed (keep a SKIP set of tids
that were inspected and judged acceptable). Filters that keep output manageable:
source length windows (e.g. 25-260 chars), skip `*.Comment` keys in early rounds.
Always print full `src`/`tgt` for the chosen rows before translating.

## 4. Translation rules

- HoYoverse-style VI: natural, concise, no Chinese clause order, no word-by-word
  translation. See the style guide for register and terminology.
- Placeholders byte-identical: `{0}`, `{P3}`, `%s`, `{{name}}`, `#`.
- Tags byte-identical (`<color=#db8257>`, `</color>`, `<b>`, `<sprite ...>`);
  never escape them to `&lt;`.
- Numbers: same multiset as the source. Keep source decimal notation (dot).
- Keep `\n` and literal `\n` exactly (source literal backslash-n stays literal).
- Established names: Zero, Fang, Ricochet, Paracel, Severin, Serval, Liufeng,
  Oday, Laimont, Opray, Sacador, Igna, Mikololo, Piece, RPW-3, RTW-5,
  Vết Triều, Rydon, Trophy, Coviello, Anthony, Esailun, Daimo, Cang Qi, Lu Wuyuan.
- Never touch the Chinese source strings.

## 5. Apply protocol

1. Apply with an in-place replace (keeps the approval):
   `tools.crowdin.translation_batch_operations({ projectId: 950551, operations: [{ op: "replace", path: "/<translationId>", value: { text } }] })`
2. The `path` is the **translation id**, never the string id.
3. After a batch, read back a sample with `get_translation` and check for
   `U+FFFD` replacement characters - my own output has mangled `「」` before.
   If any appear, fetch the text, patch it in JS with `\u300C` / `\u300D`
   escapes, and replace again.
4. Owner-made entries (translation `createdAt` before 2026-12-06) may only be
   edited for clear defects (wrong name, Chinese leftover), never restyled.

## 6. Verification protocol

Re-scan the whole locale after each working block and report:
placeholder mismatches, Han leftovers split by owner/AI, number categories
(missing / replaced / duplicated / decimal-comma conversions), unapproved count.
Targets: 0 placeholder mismatches, 0 unapproved, Han only in documented
owner entries (CV names/comments).

## 7. Website sync

1. Export dirs: `data/crowdin/vi-VN` (authoritative) and legacy `data/crowdin/vi`.
2. Produce the fixed-key mapping via the `tool-output` trick, then apply it with
   a Python script that verifies a byte-identical round-trip of the untouched
   file before writing.
3. **Never copy whole export files** over the ones on `origin/main` - main is
   usually ahead; apply only the key-level changes (base = worktree HEAD, mine =
   current file, target = main's file).
4. `node scripts/build-data.mjs` then `node scripts/validate-data.mjs`.
5. Keep `ResourceDes.801003` in the VI textmap (it is the only secondary-source
   key), but since `ad527a7` `validate-data.mjs` no longer requires
   `secondary > 0`: with a complete Crowdin export the fallback is legitimately
   unused. The secondary source files are still hash-verified.

## 8. Deploy

- Production: https://sisyphus.share.zrok.io, served by
  `~/.zeroera-production-deploy` via
  `~/ScarletTide-Wiki/.runtime/production-auto-deploy.sh` (watcher deploys
  `origin/main`).
- To deploy: create a temp worktree from `origin/main`, apply the minimal
  key-level diff, commit, `git push origin HEAD:main`, then
  `production-auto-deploy.sh once`.
- Never amend a commit that is already on main (the push will be rejected and a
  rebase will conflict); add a follow-up commit instead.
- After deploy: `production-auto-deploy.sh status` must show
  `upToDate=true`, `localProductionHttp=200`, `lastHealthCheck=pass`.
- If the public URL returns 502 while `127.0.0.1:3001` returns 200, the zrok
  share died: restart `zrok-public-supervisor.sh` in the background, wait
  ~30s, re-check. If the watcher itself is dead, run
  `production-auto-deploy.sh start`.

## 9. Known incidents - do not repeat

- Wrong id type: patched `/745` (a string id) instead of the CV.5005
  translation id, overwriting CV.5002. Always map key → translation id first.
- Amended an already-pushed commit → non-fast-forward → rebase conflict.
- Copied whole exports into a main worktree → would have reverted 28k lines of
  newer main content. Always do the minimal key diff.
- Format-detection after mutation → false "FORMAT NOT MATCHED". Detect first.
- `U+FFFD` corruption in long generated strings. Always read back and scan.
- Deploy validation failure from `secondary` dropping to 0. See §7.5.

## 10. Resume point

The next batch starts from the next worst-scoring entries after the SKIP set
recorded in the session above. Keep the same cadence: fetch ~6-12 rows, rewrite
only confirmed defects, validate, apply, read back, then update
`VI_RECHECK_2026-12-13.md` with the tally.
