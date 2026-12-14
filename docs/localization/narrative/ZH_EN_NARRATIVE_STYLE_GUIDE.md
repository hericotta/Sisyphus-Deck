# Chinese → English Narrative Style Guide

Project: Sisyphus-Deck / ScarletTide-Wiki · Crowdin 950551 · source zh-CN.
Scope: story prose, summaries, dialogue, letters, item/skin/blueprint lore,
character stories and voice lines.
Companion documents: `NARRATIVE_LOCALIZATION_OVERVIEW.md`,
`NAMING_CONVENTIONS.md`, `CAPITALIZATION_AND_TYPOGRAPHY.md`,
`DIALOGUE_LOCALIZATION_GUIDE.md`.

## 0. Status and evidence

The English narrative layer is **heterogeneous**. Measured over the 2,950
narrative TextMap keys (2,865 have EN text):

- most summaries, cabin lines, voice descriptions and event lines read as
  unreviewed machine output (`AvgSummary.1001ps`: `The pilot woke up in the
  Zhni-tech laboratory...`, `...become the pilot of the Sisyvers.`);
- a small number of hero-story strings are fully idiomatic prose and use a
  different terminology layer (`HeroStory.5001`: `...the「Sisyphus」docked...`,
  `「Professor Paracel」`, `the Navigator`, `Zero-Alignment Tech`,
  `Titans' Sea`, `Red Crystals`). At least one such string exists; do not
  assume the rest of the family shares its quality.

Rules below are `[project]` unless tagged `[observed]` (what the corpus does),
`[proposed]` (not yet approved) or `[owner-decision]` (needs an owner call).
Do not copy a machine-style EN string as a model.

## 1. Read the Chinese first

1. **Parse before writing.** Split a Chinese sentence into clauses at `，` `；`
   `——` `……`; identify the topic, the omitted subject and the aspect markers
   (`了`, `着`, `过`, `起来`, `下去`).
2. **Recover zero anaphora.** Chinese drops subjects and objects freely. In
   English name the subject once, then use pronouns; do not repeat a name every
   clause.
3. **Keep sentence-final particles as tone, not words.** `吧` = suggestion or
   uncertainty; `呢` = a counter-question or softness; `啊/呀/哦/嘛` = warmth,
   teasing or emphasis. Carry them with word choice and punctuation, never with
   `ah`, `oh`, `ba` transliterations.
4. **Do not translate measure words.** `一颗赤晶` = `a Red Crystal`, not `one
   grain of Red Crystal`.
5. **Keep ambiguity that is intentional.** If a pronoun or a relationship is
   deliberately unclear in the source, do not resolve it in English.

## 2. Sentence and paragraph structure

- **Meaning before form (ENN-R01).** Do not mirror Chinese clause order. A
  three-clause Chinese sentence may become two English sentences or one with a
  subordinate clause.
- **One idea per sentence (ENN-R02).** Split chains of `，` when the English
  would otherwise run past ~35 words. Keep a long sentence when the length is
  rhetorical (a myth, a speech, a breathless action line).
- **Preserve paragraph count and `\n` (ENN-R03).** Paragraph breaks are
  authorial. Never merge two paragraphs; never add one for style.
- **Subject continuity (ENN-R04).** Keep the same subject across a paragraph
  unless the Chinese changes it. Do not rotate synonyms for the same person
  (`the pilot` → `the young man` → `he` in one paragraph) just to vary.
- **Chinese `把` / `被` (ENN-R05).** `把 X Y` usually becomes `Y X` or `X is Y-ed`;
  `被` becomes a passive only when the English passive is natural, otherwise an
  active clause with a real subject.
- **Resultative complements (ENN-R06).** `打倒`, `看见`, `做完` carry a result.
  Render the result (`knocked down`, `saw`, `finished`), not the literal verb +
  adverb (`hit down`, `look see`).

## 3. Tense, person and narration

- **Narration past, dialogue present (ENN-R07).** Story summaries and prose use
  past tense; direct speech uses present tense. Letters stay in the letter's own
  tense.
- **Second-person addresses (ENN-R08).** In dialogue, `领航者` is a vocative:
  `Navigator, ...` in EN (owner decision), `Người Dẫn Lối` in VI. See §7.
- **Interior monologue (ENN-R09).** Keep the source's markers (`心想`, `暗暗`,
  `……`) as free indirect thought or italics-free plain past, not as quoted
  speech unless the source quotes it.
- **Do not add a narrator (ENN-R10).** Never add `I thought`, `he realized`,
  `suddenly` if the Chinese does not have it.

## 4. Register and voice

- **Register per speaker (ENN-R11).** Formal Chinese is not always formal in
  English: `本少爷` is arrogant and theatrical, not courtly (`this young master`
  is a trap; prefer `I`, `mine`, `a Lancaster`). `本大爷` is boastful street
  confidence (`yours truly`, `I`), not `this grandfather`.
- **Contractions (ENN-R12).** Use contractions in dialogue and close narration;
  avoid them in formal documents, letters from nobles and archaic myth.
- **Vocabulary level (ENN-R13).** Match the speaker: Zero simple and warm,
  Paracel technical and cold, Severin ornate, Ricochet slangy, Piece short and
  playful. See `CHARACTER_VOICE_GUIDE.md`.
- **Do not over-correct into Victorian prose (ENN-R14).** A Chinese `文言`
  flavor suggests elevated English, not fake archaism. `汝`/`吾` may justify
  `you`/`I` with inversion, not `thou` unless the source is genuinely archaic.

## 5. Chinese-specific traps

| Trap | Bad (corpus) | Rule |
|---|---|---|
| `是……的` emphasis | `was to be` everywhere | Drop the copula or use stress: `It was on that day that...` |
| `有` existence | `there has` | `there is/are`, or a real verb |
| `让` causative | `let` for every `让` | `make`, `have`, `allow` by force vs permission |
| `对` | `to` | `to`, `toward`, `about`, `for` by object |
| `了` | `already` | Past tense or perfect aspect, not the word `already` |
| `都` | `all` | Often `both`, `each`, `every`, or nothing |
| `就` | `just` | Sometimes `then`, `already`, emphasis, or nothing |
| `再` | `again` | `again`, `more`, `later`, `one more` |
| `一点` | `a little` | `a little`, `a bit`, `one`, or a comparative |
| `什么的` | `and so on` | `and the like`, or cut it |
| `～` / `~` | `~` kept | A playful tone, not a tilde in English prose |

## 6. Idioms, names and lore

- **Idioms (ENN-R15).** Translate the function: `九牛一毛` = `a drop in the
  ocean`; `说曹操曹操到` = `speak of the devil`. Never gloss a Chinese idiom
  literally and then explain it.
- **Names (ENN-R16).** Use `NAMING_CONVENTIONS.md` exactly. Never translate a
  personal name by its characters. Titles translate (`Doctor Li`), names do not.
- **Lore terms (ENN-R17).** Use the glossary form for `赤晶`, `灾祸`, `失序者`,
  `巨神海`, `诺瓦帝国`, `齐零科技`, `西西弗斯号`. Do not invent a synonym for a
  term that has an entry.
- **Untranslatables (ENN-R18).** Keep `【】` archive brackets and `「」` quotes
  as the source uses them (see `CAPITALIZATION_AND_TYPOGRAPHY.md`).

## 7. Terminology decisions

| Term | zh-CN | Decision | Status |
|---|---|---|---|
| Guide role | 领航者 | **`Navigator`** (owner, 2026-12-14); corpus `pilot` 154 narrative strings to sweep | `[owner-decided]` |
| Company | 齐零科技 | **`Zero-Alignment`** (owner, 2026-12-14); `zero technology`, `Zhni-tech`, `Qiling` are variants to sweep | `[owner-decided]` |
| Ship | 西西弗斯号 | `Sisyphus`; variants `Siphus` 6, `Sivers` 5, `Sievers` 4, `Sisyvers` 1, `Sissiphus` 1 are defects | defect |
| Calamity | 灾祸 | **`Calamity`** (owner, 2026-12-14); `scourge` 8, `disaster` 7, `calamity` 6 need contextual review | `[owner-decided]` |
| Player address | 领航者 | `Navigator`; `Leader`, `Looker`, `pilots` are defects | defect |

All decisions raised by the narrative audit are resolved as of 2026-12-14.
A new narrative string must use the decided form; never introduce a third
form. Decisions are not Crowdin approvals (glossary 749823 has 0 terms).

## 8. Examples

**Source** (`AvgSummary.1001ps`): 领航者在齐零科技的实验室里醒来，却想不起自己是谁。在发小奥普雷的劝说和一个陌生又熟悉的声音的指引下，领航者决定瞒下失忆，在蝎的见证下签下名字，成为西西弗斯号的领航者。

**Corpus EN (do not imitate):** `The pilot woke up in the Zhni-tech laboratory,
but cannot think of who he is. Guided by the exhortation and a strange and
familiar voice, the pilot decided to hide his memory and sign a name under the
Scorpion Witness to become the pilot of the Sisyvers.`

**Problems:** `Zhni-tech` (name), `exhortation` (wrong sense of 劝说),
`Scorpion Witness` (name + invented ritual), `Sisyvers` (name), tense mix
(`woke` / `cannot` / `decided`), repeated `the pilot`.

**Model rewrite [proposed]:**
> The Navigator woke in a Zero-Alignment laboratory with no memory of who he
> was. Urged on by his childhood friend Opray and guided by a voice both strange
> and familiar, he chose to hide his amnesia. With Paracel as witness, he signed
> his name and became the Navigator of the Sisyphus.

**Source** (`HeroStory.5001`, excerpt): 起初，星球独居于暗世。地是祂足，天为祂发。

**Corpus EN (high-quality layer):** `In the beginning, the star lived alone in
the dark world. The earth was His feet, the sky His hair.`

This second example is the register target for mythic prose: short clauses,
parallel structure, capitalized `His`, no added explanation.

## 9. Checklist

- [ ] Did I read the full Chinese paragraph, not just the string?
- [ ] Is every name from the registry, spelled exactly once, consistently?
- [ ] Are `\n`, tags, placeholders and numbers byte-identical?
- [ ] Is the tense consistent within the paragraph?
- [ ] Does any sentence exist only because the Chinese had a comma there?
- [ ] Would a native speaker say it out loud without stumbling?
- [ ] Did I keep the character's register from the previous chapter?
