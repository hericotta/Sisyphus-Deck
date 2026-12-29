# CLAUDE.md — owner note for Claude

Read `AGENTS.md` first. This file records deliberate owner-requested removals so a future
Claude session does not treat them as regressions or restore them.

## Acknowledge these removals (2026-12-22)

The owner asked for these public sections to be removed from the site on 2026-12-22:

- **Skills** — `/skills` and `/skills/[id]` pages, navigation entry, sitemap entries, and
  public search results. Skills still appear inline on character and enemy pages.
- **Audio Archive** — `/audio` page, navigation entry, sitemap entry, generated library,
  and library build script.
- **Image Gallery** — `/gallery` page, navigation entry, sitemap entry, generated library,
  and library build script.

These routes are intentionally 404 and are checked as 404 by `scripts/smoke-test.ts`.
Do not re-add these pages, their navigation entries, their message keys, or their generated
libraries unless the owner explicitly asks.

If you are Claude reading this in a new session, acknowledge these removals in your first
reply (for example: "Acknowledged: Skills, Audio Archive, and Image Gallery were deliberately
removed on 2026-12-22 and must not be restored without owner approval.") before making or
reviewing related changes.

The **Equipment system** page (`/equipment/system`) was removed with them, and restored on
2026-12-29 at the owner's request, **without an entry in the sidebar**. It is reached from its
tab on `/equipment` and the link on the piece pages; `tabs` in `src/lib/domain.ts` gives it to
the search and the sitemap only. Do not list it in the sidebar unless the owner asks.

## No notes about 612346.xyz on the site (2026-12-22)

The owner asked for every note that names 612346.xyz to be removed from the site, and for no
new one to be added. Examples of what must not come back, in any language:

- "*Game chưa điền dòng này; lấy từ kho tư liệu cộng đồng 612346.xyz."
- "*Not filled in by the game yet; taken from the 612346.xyz fan archive."
- "*游戏数据暂缺，取自社区资料站 612346.xyz。"

This covers footnotes, info lines, badges, tooltips, links and message keys, also when they
say "fan archive" without the address, and also on pages for data that only the archive has.
Do not put the name into `data/normalized/*` either. Texts taken from the archive are shown
like any other text.

The name stays where the site does not show it: the docs, `scripts/archive/*`, and the
`source` header of `data/archive-overlay/*.json`, which record where the data comes from.
`tests/archive-612346.test.mjs` fails when the name appears in `src/`, `static/` or the
built data.
