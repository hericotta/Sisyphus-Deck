# Cultural Adaptation Guide

Project: Sisyphus-Deck / ScarletTide-Wiki · locales EN, VI · source zh-CN.

## 1. Principle

The game builds a **secondary world** with its own institutions, ships, cities
and myths. Do not import a real-world culture that the source does not use, and
do not strip one that it does. Adapt what the reader cannot understand; keep
what is part of the world.

- **Do not Sinicize the world for VI** just because Vietnamese shares
  Sino-Vietnamese vocabulary.
- **Do not Westernize it for EN** just because English lacks a direct term.
- **Do not explain the lore in the line.** If a note is needed, it belongs in
  the glossary or QA file, not in the character's mouth.

## 2. Realia

| Category | Source example | EN | VI | Rule |
|---|---|---|---|---|
| Food | 三明治 | sandwich | bánh sandwich | keep the dish |
| Food | 小鱼干 | dried fish | cá khô | keep, no cat-food brand |
| Food | 面包屑 | breadcrumbs | vụn bánh mì | literal |
| Money | 金币 | gold | vàng | established term |
| Money | 贝里 | Berry | Berry | proper currency name |
| Money | 赤晶 | Red Crystal | Tinh Thể Đỏ | lore term |
| Measure | 码 | meter / tile | mét / ô | use the game unit, never `yard` |
| Measure | 格 | tile | ô | grid unit |
| Time | 秒 | second | giây | unit |
| Title | 舰桥 | bridge | cầu hạm | ship term |
| Title | 大人 | my lord / sir | đại nhân | by rank |
| Kinship | 发小 | childhood friend | bạn thuở nhỏ | not `brother` |
| Kinship | 妹妹 | younger sister | em gái | keep |
| Kinship | 养母 | adoptive mother | mẹ nuôi | keep |

**Rules:**

- **Realia stays unless it is opaque (CUL-01).** A sandwich is a sandwich; a
  made-up festival keeps its invented name.
- **No brand substitution (CUL-02).** Do not turn a generic food into a local
  brand.
- **Units are game units (CUL-03).** Never convert `码` to `yard` or `m` by
  guessing; use the unit the combat glossary defines.

## 3. Kinship and social relations

- **Kinship is structural (CUL-04).** `妹妹` is a younger sister, not a
  girlfriend; `发小` is a childhood friend, not a sibling.
- **Adoption is explicit (CUL-05).** `养母` = adoptive mother; do not hide it.
- **Age and rank decide address (CUL-06).** Vietnamese `anh/chị/em/chú/bác` and
  EN `Mr./Ms./Doctor/Captain` must reflect the relationship, not the
  translator's age.
- **Do not upgrade intimacy (CUL-07).** A formal `您` does not become `mày` or
  `buddy` because the speaker is friendly.

## 4. Honorifics and titles

| zh | EN | VI | Notes |
|---|---|---|---|
| 大人 | my lord, sir | đại nhân | only for a real superior |
| 前辈 | senior, mentor | tiền bối | not `teacher` unless 老师 |
| 少爷 | young master | thiếu gia | Severin's self-irony |
| 大爷 | yours truly / boss | đại gia | Ricochet's boast; never literal `grandfather` |
| 老师 | teacher, Professor | thầy / giáo sư | by context |
| 医生 | Doctor | bác sĩ | title before name |

Rules:

- **One title per relationship (CUL-08).** Do not alternate `my lord` / `sir`
  / `master` in the same scene without a reason.
- **Self-reference is a title too (CUL-09).** `本少爷`, `本大爷`, `本座` are
  character voice, not pronouns to copy literally.
- **No honorific stacking (CUL-10).** `ngài đại nhân` only if the source
  stacks.

## 5. Idioms and proverbs

- **Function first (CUL-11).** `九牛一毛` → `a drop in the ocean` / `muối bỏ
  biển`; `画蛇添足` → `gild the lily` / `vẽ rắn thêm chân` (the VI idiom is
  transparent and appropriate); `说曹操曹操到` → `speak of the devil` /
  `vừa nhắc đến đã xuất hiện`.
- **Do not explain (CUL-12).** No parenthetical gloss in the line.
- **Do not invent a Chinese proverb (CUL-13).** If the source is plain, keep it
  plain.
- **Keep in-world sayings (CUL-14).** A proverb about the Red Tide or the
  Titans is lore; translate it literally and add it to the glossary.

## 6. Religion, myth and sensitive content

- **Keep the invented cosmology (CUL-15).** Do not map the Creator of the
  genesis passage onto a real religion's terminology in a way that adds
  doctrine. EN `He`/`His`, VI `Ngài`.
- **Do not censor the source (CUL-16).** If the source depicts violence,
  addiction, discrimination or death, translate it with the same clarity.
- **Do not add a moral (CUL-17).** No explanatory clause that the source does
  not have.
- **Sensitive real-world references (CUL-18).** If a source line echoes a
  real conflict or group, translate the words, not an accusation; flag it for
  the owner in the QA report.

## 7. Humor, slang and onomatopoeia

- **Humor travels by situation (CUL-19).** Adapt the setup, not the pun.
- **Slang has an expiry date (CUL-20).** Prefer durable register over a meme
  that will date the game.
- **Onomatopoeia is per language (CUL-21).** `喵` → EN `meow`, VI `meo`;
  `哈欠` → `(yawn)` / `(ngáp)`; `砰` → `bang` / `bùm`.
- **Do not overuse a catchphrase (CUL-22).** See `CHARACTER_VOICE_GUIDE.md`.

## 8. What is never adapted

- Proper names, ship names, place names and organizations
  (`NAMING_CONVENTIONS.md`).
- Game terms with an established rendering (`NARRATIVE_GLOSSARY.md`).
- Numbers, dates, codes and placeholders.
- The structure of the world: no real country, religion or company replaces an
  invented one.

## 9. Checklist

- [ ] Did I keep the invented world and only adapt what is opaque?
- [ ] Is the kinship term the actual relationship?
- [ ] Is the honorific consistent with the character's rank and the scene?
- [ ] Is the idiom adapted by function, not explained?
- [ ] Did I avoid adding a real-world culture, brand or moral?
- [ ] Are units, currency and lore terms from the glossary?
