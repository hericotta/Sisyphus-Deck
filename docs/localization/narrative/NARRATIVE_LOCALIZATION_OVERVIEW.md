# Narrative Localization Overview

Project: Sisyphus-Deck / ScarletTide-Wiki · Crowdin 950551 (`sca-tid-zeroera`)
Source: zh-CN · Priority targets: en-US, vi-VN.

## Purpose

This folder holds the narrative localization system: story prose, dialogue,
letters, reports, myths, item lore and character voices. It complements the
combat documents in `docs/localization/`:

- `COMBAT_TERMINOLOGY_GLOSSARY.md`
- `COMBAT_LOCALIZATION_ZH_EN.md`
- `COMBAT_LOCALIZATION_ZH_VI.md`
- `SKILL_DESCRIPTION_STYLE_GUIDE.md`
- `LOCALIZATION_QA_RULES.md`

## Source hierarchy

1. Official in-game Chinese source (Crowdin source strings).
2. Official English localization (project corpus).
3. Official Vietnamese localization - **none exists** for HoYoverse titles as
   far as known; VI is project-standard.
4. Official announcements / patch notes.
5. Character profiles and supplementary material.
6. Community databases.
7. Fan translations - reference only, never presented as official.

Every uncertain rendering is tagged `[official-zh]`, `[project]` or
`[proposed]`, with a confidence note.

## Core principles

1. **Meaning before form.** Do not translate Chinese clause order.
2. **Read the surrounding dialogue** before translating a line.
3. **Keep intentional ambiguity.** Do not explain an ambiguity away.
4. **Do not invent lore.**
5. **Preserve literary function**: a poem stays a poem, a joke stays a joke,
   grief keeps its weight.
6. **Character voice is part of meaning.** See the voice rules below.
7. **One name registry.** Never translate a proper name that has an established
   localized form.

## Character voice profiles (summary)

| Character | Voice | VI pronouns | EN register |
|---|---|---|---|
| Zero | naive, eager, warm | tôi - bạn, xưng "tôi" | bright, simple sentences |
| Fang | short fragments, guarded | tôi - cậu | clipped |
| Ricochet | street-smart, boastful, protective | tôi - cậu / bổn đại gia | slangy but not parodic |
| Paracel | clipped, arrogant, precise | ta - ngươi / tôi - cậu | cold, technical |
| Severin | cold, formal, aristocratic | tôi - ngài / cậu | formal |
| Serval | playful, cat-like, casual | tôi - cậu | light, teasing |
| Laimont | warm, bookish, gentle | tôi - bạn | soft |
| Opray | earnest, youthful, anxious | tôi - cậu | eager, polite |
| Liufeng | muscle-headed, direct, friendly | tôi - cậu | blunt, upbeat |
| Oday | eccentric magician | tôi - cậu | whimsical |
| Piece | playful cat ("meo") | mình - cậu | cute, short |

Rules: keep each character's register across chapters; do not force one
pronoun system onto all speakers; never overuse catchphrases.

## Dialogue rules

- Preserve interruptions, hesitation, ellipses and repetition when they carry
  emotion.
- Keep spoken lines and narration distinct.
- Maintain continuity across consecutive lines and chapters.
- Do not merge separate dialogue lines.
- Preserve sarcasm, irony and humor; adapt, do not explain.

## Literary rules

- Narrative perspective and tense stay consistent.
- Metaphor and symbolism keep their function, not their literal image.
- Allusions are adapted when the target reader has no access to the source
  reference, otherwise kept.
- Poetic passages stay poetic but readable.
- Do not embellish a tragic passage.

## Punctuation and typography

- EN: ASCII punctuation, `"..."` for speech unless the source uses `「」`.
- VI: ASCII punctuation except deliberate source quote marks; `「」` kept when
  the source uses them.
- Preserve `\n`, paragraph count and leading/trailing whitespace.
- No Chinese full stop `。` in EN/VI.

## Pronoun policy

Pronouns are relational, not lexical: speaker + listener + relationship +
situation decide. `你` can be `bạn`, `cậu`, `ngươi`, `con`, `em`… Document the
choice per character in the voice registry. EN uses `you` with register carried
by vocabulary and syntax instead.

## Status of the narrative document set

Complete as of 2026-12-14:

| Document | Purpose |
|---|---|
| `NARRATIVE_LOCALIZATION_OVERVIEW.md` | principles and source hierarchy |
| `NAMING_CONVENTIONS.md` | name registry and naming policy |
| `PRONOUNS_AND_HONORIFICS.md` | relational pronoun matrix |
| `ZH_EN_NARRATIVE_STYLE_GUIDE.md` | Chinese → English rules |
| `ZH_VI_NARRATIVE_STYLE_GUIDE.md` | Chinese → Vietnamese rules |
| `CHARACTER_VOICE_GUIDE.md` | per-character voice cards |
| `DIALOGUE_LOCALIZATION_GUIDE.md` | dialogue mechanics |
| `LITERARY_LOCALIZATION_GUIDE.md` | prose, myth, letters, lore |
| `CAPITALIZATION_AND_TYPOGRAPHY.md` | punctuation and case |
| `CULTURAL_ADAPTATION_GUIDE.md` | realia, kinship, honorifics |
| `NARRATIVE_GLOSSARY.md` | lore terms with status and evidence |
| `NARRATIVE_LOCALIZATION_AUDIT.md` | corpus audit and findings |
| `NARRATIVE_QA_REPORT.md` | severity, verdicts, blockers |
| `EN_NARRATIVE_REVIEW.md` | EN rewrites: AvgSummary, CabinLine |
| `NARRATIVE_CHANGELOG.md` | append-only history |

The rules in this overview are the source of truth when a detailed guide is
silent. The audit is reproducible with
`node scripts/localization/narrative-audit.mjs`; current findings and open
owner decisions are in `NARRATIVE_QA_REPORT.md` and `NARRATIVE_GLOSSARY.md` §8.
