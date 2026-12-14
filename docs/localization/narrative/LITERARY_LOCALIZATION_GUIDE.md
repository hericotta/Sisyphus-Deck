# Literary Localization Guide

Project: Sisyphus-Deck / ScarletTide-Wiki · locales EN, VI · source zh-CN.
Scope: story prose, myths, letters, archives, poems, item and skin lore,
character stories.
Companions: `ZH_EN_NARRATIVE_STYLE_GUIDE.md`,
`ZH_VI_NARRATIVE_STYLE_GUIDE.md`, `DIALOGUE_LOCALIZATION_GUIDE.md`.

## 1. Principle

A literary text is not a message with decoration. Its rhythm, ambiguity,
imagery and silence are part of the meaning. Translate the **function**: a poem
stays a poem, a joke stays a joke, a prayer stays a prayer, grief keeps its
weight (`NARRATIVE_LOCALIZATION_OVERVIEW.md` §Core principles).

## 2. Prose rhythm

- **Keep the paragraph's shape (LIT-01).** Short paragraphs stay short. A
  one-line paragraph is a drumbeat; do not merge it into the next one.
- **Match sentence length by function (LIT-02).** Action and panic: short.
  Reflection and myth: long, parallel, cadenced. Do not "smooth" every sentence
  to the same medium length.
- **Preserve parallelism (LIT-03).** Chinese often repeats a frame (`于是有…
  于是有…`, `祂…祂…`). Keep the frame in the target:
  - ZH: `地是祂足，天为祂发。光是祂目光，暗为祂的眠。`
  - EN `[corpus, high-quality]`: `The earth was His feet, the sky His hair.
    Light was His gaze, darkness His sleep.`
  - VI `[corpus]`: `Địa là chân của Ngài, trời là tóc của Ngài. Ánh sáng là ánh
    mắt của Ngài, bóng tối là giấc ngủ của Ngài.`
  The VI keeps the parallel but expands each clause with `của Ngài`; that is
  acceptable, but a tighter `Địa là chân Ngài, trời là tóc Ngài` is closer to
  the source's cadence.
- **Preserve repetition with meaning (LIT-04).** `很久很久以前` = `long, long
  ago` / `rất lâu, rất lâu về trước`. Do not reduce it to `a long time ago`.
- **Do not embellish (LIT-05).** No added adjectives, no "poetic" synonyms, no
  extra imagery. A tragic passage is not improved by more tears.

## 3. Metaphor and symbolism

- **Function over image (LIT-06).** If the image is accessible, keep it. If it
  is a dead Chinese metaphor, use the target's equivalent.
- **One metaphor, one image (LIT-07).** Do not mix two metaphors into one
  sentence because the dictionary offered both.
- **Do not explain a symbol (LIT-08).** If the text says the tower is white and
  silent, do not add "like a grave" unless the source does.
- **Keep ambiguity (LIT-09).** A line that can mean love or threat stays
  double-edged.

## 4. Myth, scripture and archaic register

- **Elevated but readable (LIT-10).** Use inversion, parallelism and concrete
  nouns; avoid fake King-James English unless the source is genuinely classical.
- **Names of the divine (LIT-11).** Keep the capitalization system consistent:
  EN `He`, `His` for the creator in the genesis passage; VI `Ngài` (capitalized).
  Do not switch between `God`, `the god`, `He` in the same passage.
- **Do not modernize a cosmogony (LIT-12).** No `energy`, `system`, `process` in
  a creation myth unless the Chinese uses them.

**Example** (`HeroStory.5001`): `祂长叹落泪，便有空气与海水诞临。`
EN `[corpus]`: `He sighed and wept, and air and seawater came into being.`
VI `[corpus]`: `Ngài thở dài rơi lệ, liền có không khí cùng nước biển giáng sinh.`
Both keep the causal `and` / `liền có`; the EN is more natural, the VI more
ritual. Neither adds doctrine.

## 5. Allusion and quotation

- **Accessible allusion (LIT-13).** If the target reader knows the reference
  (Bible, Greek myth, common proverb), keep it.
- **Inaccessible allusion (LIT-14).** Adapt the sense, not the name-dropping.
  Do not add a footnote inside the line; put a note in the QA file instead.
- **In-world books (LIT-15).** Titles (`疯人狂想·卷一·创世` → `Madman's
  Rhapsody · Volume 1 · Genesis` / `Cuồng tưởng của kẻ điên · Quyển 1 · Sáng
  thế`) are translated as titles and kept consistent across mentions.

## 6. Letters, archives and documents

- **Format is character (LIT-16).** A letter has a salutation, body, sign-off;
  an archive has dates, codes and brackets; a report has headings. Preserve them.
- **Dates and codes (LIT-17).** `旧历2030年7月24日12：00：00（CST）` keeps the
  value, the calendar name and the timezone: `Old Calendar 2030-07-24 12:00:00
  (CST)` / `Lịch cũ 2030-07-24 12:00:00 (CST)`. Do not silently convert the
  calendar.
- **Brackets (LIT-18).** `【No.37xx档案】` → EN `【Archive No.37xx】`, VI keeps
  `【Hồ sơ No.37xx】` with the source's lenticular brackets (see TYP doc).
- **Redactions (LIT-19).** `【File corrupted】`, `【Data recovery in progress...】`
  are diegetic; keep them in the same bracket style and register.

## 7. Item and skin lore

- **Short and suggestive (LIT-20).** Item lore is often one or two sentences.
  Do not expand it into a paragraph; do not cut the suggestive last clause.
- **Consistent terminology (LIT-21).** Lore uses the same glossary as the story
  (`Tinh Thể Đỏ`, `tai họa`, và thuật ngữ 失序者 theo `NARRATIVE_GLOSSARY.md`).
- **No gameplay spoilers (LIT-22).** Do not add stats or mechanics that the lore
  does not mention.

## 8. Poetry and song

- **Rhyme is optional, rhythm is not (LIT-23).** Prefer a consistent line
  length and stress pattern over forced rhyme.
- **Do not pad (LIT-24).** If a rhyme needs an invented word, drop the rhyme.
- **Keep the refrain (LIT-25).** A repeated line is repeated identically in the
  target unless the source varies it.

## 9. Checklist

- [ ] Does the passage still do what the Chinese does (move, frighten, soothe)?
- [ ] Is the paragraph shape intact?
- [ ] Is the parallel frame preserved?
- [ ] Did I add an image or an explanation?
- [ ] Is the register elevated for the right reason, not everywhere?
- [ ] Are dates, codes, brackets and titles consistent with earlier mentions?
- [ ] Would a native reader call this literature, not a translation?
