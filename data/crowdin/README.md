# Crowdin translation workspace

- `file-map.json` maps ZeroERA source files to their Crowdin project paths and to
  the local translation path used by the Crowdin CLI.
- `vi-VN/` and `en-US/` hold the text maps the site is built from. They are corrected here,
  in the repository; the automatic sync was removed by owner decision (2026-12-19), and
  running one would overwrite the corrections.
- `vi/` and `en/` are older exports, read only by the localization reports.
- `data/localization/languages.json` lists the languages, their native names and which
  directory belongs to each. It came from the Crowdin API.
- Old translation files are kept: removing them needs an explicit decision.
- No Crowdin token or GitHub token belongs in this directory.
