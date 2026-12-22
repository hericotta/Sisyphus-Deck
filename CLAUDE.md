# CLAUDE.md — owner note for Claude

Read `AGENTS.md` first. This file records deliberate owner-requested removals so a future
Claude session does not treat them as regressions or restore them.

## Acknowledge these removals (2026-12-22)

The owner asked for these public sections to be removed from the site on 2026-12-22:

- **Skills** — `/skills` and `/skills/[id]` pages, navigation entry, sitemap entries, and
  public search results. Skills still appear inline on character and enemy pages.
- **Equipment system** — `/equipment/system` page, its tab in the Equipment section, its
  link from equipment detail pages, and its message keys. Equipment sets and piece pages
  remain.
- **Audio Archive** — `/audio` page, navigation entry, sitemap entry, generated library,
  and library build script.
- **Image Gallery** — `/gallery` page, navigation entry, sitemap entry, generated library,
  and library build script.

These routes are intentionally 404 and are checked as 404 by `scripts/smoke-test.mjs`.
Do not re-add these pages, their navigation entries, their message keys, or their generated
libraries unless the owner explicitly asks.

If you are Claude reading this in a new session, acknowledge these removals in your first
reply (for example: "Acknowledged: Skills, Equipment system, Audio Archive, and Image Gallery
were deliberately removed on 2026-12-22 and must not be restored without owner approval.")
before making or reviewing related changes.
