# Capitalization and Typography

Project: Sisyphus-Deck / ScarletTide-Wiki · locales EN, VI · source zh-CN.
Scope: all narrative surfaces.
Companions: `ZH_EN_NARRATIVE_STYLE_GUIDE.md`,
`ZH_VI_NARRATIVE_STYLE_GUIDE.md`, `NAMING_CONVENTIONS.md`.

## 1. General rule

Typography carries tone, pacing and hierarchy. Preserve **function**, not
codepoints: a Chinese full stop becomes the target's full stop, a Chinese
quotation mark stays only if it is a deliberate style.

**Never introduce Chinese full-width punctuation into EN or VI.** The audit
found it in 69 EN and 88 VI narrative strings, e.g.:

- EN `AvgSummary.2009bb`: `The zero tech researcher informed：that...`
- VI `Gacha.main2`: `Thời gian kết thúc：{0} ngày...`

Both `：` must be `:`. The same applies to `，。；！？（）`.

## 2. English typography

### Punctuation

| Source | EN |
|---|---|
| `，` | `,` (or a sentence break) |
| `。` | `.` |
| `：` | `:` |
| `；` | `;` or `.` |
| `！` | `!` (one only) |
| `？` | `?` |
| `……` | `...` or `…` — pick one per string and keep it |
| `——` | em dash `—` (spaced or unspaced per string) or a colon |
| `～` / `~` | drop it or use a playful dash; never keep a tilde in prose |
| `「」` | `"..."` |
| `『』` | `'...'` inside a quote |
| `【】` | keep `【】` for diegetic archive brackets |

Rules:

- **ASCII punctuation only (TYP-01).** No `，。：；！？` in EN.
- **One space after a sentence punctuation (TYP-02)**, no space before it.
- **Serial comma (TYP-03).** `blood, sweat, and tears` for a list of three or
  more; do not mix styles within a document.
- **Ellipsis (TYP-04).** The corpus mixes `...` and `…`; choose one per string
  and never use four dots. Keep the source's count of ellipses (one `……` = one
  ellipsis).
- **Dash (TYP-05).** Use `—` (em dash) for an interruption or an aside. Do not
  use `--` in prose. Keep a spaced dash only if the whole document spaces it.
- **Apostrophe (TYP-06).** Use `'` or `’` consistently; the corpus mixes them.
  Prefer `’` in prose, `'` in code-like strings.
- **Quotes (TYP-07).** Double `"..."` for speech, single `'...'` for a quote
  inside a quote.
- **No space before `%` (TYP-08).** `50%`.

### Capitalization

- **Sentence case for prose (TYP-09).** `The navigator woke at dawn.` Not Title
  Case In Running Text.
- **Proper names Title Case (TYP-10).** `Zero`, `Paracel`, `Sisyphus`, `Nova
  Empire`, `Zero-Alignment`.
- **Titles before a name (TYP-11).** `Professor Paracel`, `Doctor Li`,
  `Captain Heming`; no comma with a short title.
- **Game terms (TYP-12).** Follow the combat glossary's convention
  (`ATK`, `DEF`, `HP`, `CRIT DMG`). Do not invent Title Case for common nouns
  (`the Tide Marks` only if it is a faction name).
- **Headings (TYP-13).** Sentence case unless the UI style is Title Case.
- **ALL CAPS (TYP-14).** Only when the source is all caps or the string is a UI
  label (`MAX`, `LEVEL`). Never for emphasis in prose.

## 3. Vietnamese typography

### Punctuation

| Source | VI |
|---|---|
| `，` | `,` |
| `。` | `.` |
| `：` | `:` |
| `；` | `;` |
| `！` | `!` |
| `？` | `?` |
| `……` | `…` or `...` (consistent) |
| `——` | `—` or `-` |
| `「」` | keep `「」` if deliberate; otherwise `"..."` |
| `【】` | keep `【】` |

Rules:

- **ASCII punctuation (TYP-15).** No `，。：；！？` in VI.
- **No space before `, . : ; ? ! %` (TYP-16).** `Hồi chiêu: 5 giây`, not
  `Hồi chiêu : 5 giây`.
- **Space after punctuation (TYP-17).** One space, except before a closing
  quote or bracket.
- **Ellipsis (TYP-18).** `…` is preferred in prose; keep the same style within a
  string. Do not use `....`.
- **Dash (TYP-19).** `—` for an interruption; `-` for a compound.
- **Quotes (TYP-20).** `"..."` for speech; `「」` only for a deliberate source
  style. The corpus converts `「海鸟也要吃早饭嘛。」` to `"Hải âu cũng phải ăn
  sáng mà."`; that is acceptable, but the policy must be consistent per
  surface.

### Capitalization

- **Sentence case (TYP-21).** Vietnamese has no Title Case in running prose.
- **Proper names (TYP-22).** `Zero`, `Paracel`, `Sisyphus`, `Đế quốc Nova`,
  `Tinh Thể Đỏ`.
- **Game terms (TYP-23).** The corpus capitalizes `Tấn Công`, `Phòng Thủ`,
  `Người Dẫn Lối`, `Kỹ Năng`. Keep the established form; do not mix
  `Tấn công` and `Tấn Công` in the same surface.
- **Days, months, languages (TYP-24).** Lowercase: `ngày 24 tháng 6`, `tiếng
  Việt`.
- **After a colon (TYP-25).** Lowercase unless a proper name or a full sentence
  follows.

## 4. Numbers and units

- **Digits keep their value (TYP-26).** Never change `3` to `three` in a
  context where a check compares numbers; number words are a recorded style
  choice for prose, not a silent edit.
- **Decimal notation (TYP-27).** Keep the source's dot notation in game
  values; locale thousands separators follow EN `,` and VI `.` only when the
  source groups digits.
- **Dates (TYP-28).** Keep the calendar name and the digits; localize the order
  only if the surface is a UI date field.
- **Percent (TYP-29).** `50%` in both locales.
- **Units (TYP-30).** `m`, `ô`, `giây`, `vàng` per the combat style guide; keep
  `ATK`, `DEF`, `HP`, `CD`, `Lv` unchanged.

## 5. Whitespace, tags and placeholders

- **Byte-identical technical tokens (TYP-31).** `{0}`, `{P3}`, `%s`,
  `{{name}}`, `#`, `<color=#db8257>`, `<b>`, `<sprite name=...>`.
- **Newlines (TYP-32).** Preserve `\n` and literal `\n`; never add or remove a
  paragraph break for style.
- **Edge whitespace (TYP-33).** Preserve leading/trailing spaces; they are
  layout.
- **No escaped tags (TYP-34).** `&lt;b&gt;` is a defect when the source has
  `<b>`.
- **No replacement characters (TYP-35).** `U+FFFD` is always a defect.

## 6. Brackets

| Form | Use |
|---|---|
| `【】` | archive/document labels; keep in both locales |
| `「」` | in-world quotation; keep in VI if deliberate, convert in EN |
| `『』` | nested quotation; EN `'...'`, VI keep or `"..."` |
| `（）` | parenthetical; convert to `(...)` |
| `()` | ASCII parenthesis; keep balanced |

Do not "balance" a bracket that is intentionally truncated in the source (see
`LOCALIZATION_QA_RULES.md` §3).

## 7. Checklist

- [ ] No `，。：；！？` in EN or VI.
- [ ] One ellipsis style per string.
- [ ] Names and game terms capitalized exactly like the glossary.
- [ ] Tags, placeholders and `\n` byte-identical.
- [ ] No `U+FFFD`, no escaped tags.
- [ ] Quotes converted by policy, not by habit.
