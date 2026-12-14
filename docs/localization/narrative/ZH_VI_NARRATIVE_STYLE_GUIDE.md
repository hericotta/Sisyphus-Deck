# Chinese → Vietnamese Narrative Style Guide

Project: Sisyphus-Deck / ScarletTide-Wiki · Crowdin 950551 · source zh-CN.
Scope: story prose, summaries, dialogue, letters, item/skin/blueprint lore,
character stories and voice lines.
Companions: `PRONOUNS_AND_HONORIFICS.md`, `NAMING_CONVENTIONS.md`,
`CAPITALIZATION_AND_TYPOGRAPHY.md`, `docs/localization/vietnamese-style-guide.md`.

## 0. Status and evidence

The Vietnamese narrative layer covers 2,949 of 2,950 narrative keys. It reads
as natural Vietnamese far more often than the English layer, but it is not
defect-free. Measured examples used in this guide:

- good: `AvgSummary.1001ps`, `AvgSummary.2008ps`, `CabinLine.Text.3003002`
  (Piece);
- calques: `Sách thượng nói` (`VoiceDes.4005`), `Cửu ngưỡng đại danh` /
  `chỉ giáo` (`VoiceDes.4004`);
- duplicated words: `năngNăng lực` (`AvgSummary.2004ps`), `ở ở`
  (`VoiceDes.5002`), `một một lượt` (`CabinLine.Text.5002001`);
- missing word: `không nhìn hề thấy` (`AvgSummary.2004ps`, should be
  `không hề nhìn thấy`);
- name slip: `Mikolo` (`AvgSummary.1007bb`, registry form `Mikololo`).

Rules are `[project]` unless tagged `[observed]`, `[proposed]` or
`[owner-decision]`.

## 1. Read the Chinese first

1. **Recover the subject.** Vietnamese also allows zero anaphora, but not as
   freely as Chinese. Name the subject once, then use `cậu`, `hắn`, `nó`, `cô
   ấy`, or repeat the name if the referent is ambiguous.
2. **Aspect markers.** `了` = `đã` / past context / a result particle (`rồi`);
   `着` = `đang` / continuous; `过` = `từng` / experiential; `起来` = `lên`,
   `trở nên`; `下去` = `tiếp`, `mãi`.
3. **Sentence-final particles.** `吧` = `đi`, `nhé`, `chứ`; `呢` = `thế`,
   `còn ... thì sao`; `啊/呀` = `à`, `nhỉ`, `đấy`; `嘛` = `mà`, `thôi`;
   `哦` = `đấy`, `nhé`. Choose by tone, not by dictionary.
4. **Measure words.** Use the Vietnamese classifier, not the Chinese one:
   `一颗赤晶` = `một viên Tinh Thể Đỏ`; `一只猫` = `một con mèo`.

## 2. Sentence structure

- **Natural Vietnamese order (VIN-R01).** Subject + predicate + object, with
  modifiers after the noun. Do not keep Chinese clause order.
- **Split long sentences (VIN-R02).** A Chinese chain of 4–6 clauses usually
  becomes two or three Vietnamese sentences. Keep the long sentence when it is
  rhetorical (myth, oath, panic).
- **Keep paragraph count and `\n` (VIN-R03).** Same rule as EN.
- **Avoid stacked `của` (VIN-R04).** More than two `của` in one clause is a
  rewrite signal: `ngôi nhà của cha của bạn của tôi` → `nhà của cha bạn tôi`.
- **Avoid duplicated words (VIN-R05).** `ở ở`, `một một`, `năngNăng` are
  defects, not emphasis. A deliberate repetition in the source keeps a
  deliberate repetition in Vietnamese (`rất rất lâu`), but must be intentional.
- **Do not glue words (VIN-R06).** `năngNăng` is a real defect; so is
  `khôngnhìn`. Vietnamese words are space-separated.

## 3. Address and pronouns

- **Relational, not lexical (VIN-R07).** Choose the pair by speaker, listener,
  relationship, rank and emotion. See `PRONOUNS_AND_HONORIFICS.md`.
- **Player:** `Người Dẫn Lối` as title; `bạn` only when the game addresses the
  player in UI. Never `bạn` between two characters (VIN-R08).
- **Never leave `Pilot` / `the pilot` for 领航者 (VIN-R09).** It is a confirmed
  forbidden variant in VI (`NAMING_CONVENTIONS.md` §6).
- **Honorifics:** `ngài`, `đại nhân`, `lão đại`, `tiền bối`, `bác sĩ`. Do not
  stack them (`ngài đại nhân`) unless the source stacks them.
- **Family terms persist (VIN-R10).** A child keeps `con`, a parent figure keeps
  `mẹ`/`cha`, even after the child grows up, unless the relationship changes.

## 4. Vocabulary and register

- **Native word before Sino-Vietnamese calque (VIN-R11).** `Sách thượng nói` is a
  calque; use `Sách có ghi` / `Trong sách nói`. `Cửu ngưỡng đại danh` and `chỉ
  giáo` are period-costume idioms in a casual line; use `Nghe danh đã lâu` or
  `Rất mong được cậu chỉ bảo`.
- **Keep established game terms (VIN-R12).** `Tấn Công`, `Phòng Thủ`, `HP`,
  `Tinh Thể Đỏ`, `Người Dẫn Lối`, `Kỹ Năng` are capitalized terms from the
  combat glossary; do not swap them for synonyms mid-narrative.
- **Register per speaker (VIN-R13).** `Đại gia` / `bổn đại gia` for Ricochet's
  boastfulness, `ta`/`ngươi` for Paracel's contempt or archaic beings,
  `mình`/`cậu` for Piece, `tôi`/`ngài` for Severin's formal coldness.
- **Do not overuse `thì`, `là`, `đã` (VIN-R14).** Vietnamese often carries tense
  and focus without them; `thì` in every clause is a Chinese `就` calque.
- **Avoid `được` passive chains (VIN-R15).** `được` is fine for a positive
  passive; three in a row is a rewrite signal.

## 5. Names and lore

- **Registry forms exact (VIN-R16).** `Liufeng` (not `Lưu Phong`), `Oday` (not
  `Yongzhou`), `Vết Triều` (not `Tịch Ngân`), `Mikololo` (not `Mikolo`).
- **No invented diacritics (VIN-R17).** Do not add Vietnamese tone marks to a
  Latin name (`Liufeng`, not `Liùfēng`).
- **Lore terms (VIN-R18).** Use the form recorded in `NARRATIVE_GLOSSARY.md`:
  `Tinh Thể Đỏ`, `tai họa`, `Kẻ Mất Trật Tự` / `Kẻ Dị Biệt` (chưa chốt),
  `Năng Lực Dị Biệt`, `Biển Titans`,
  `Đế quốc Nova`, `tàu Sisyphus`.
- **Decided names (VIN-R19).** Owner decisions 2026-12-14: `Heming` (not
  `Haiming`), `Velen` (not `Viren`), `Zero-Alignment` (not `Qiling`),
  `Erselun` (not `Esailun`), `Thủy Triều Đỏ` (not `triều đỏ`), `Shadow of
  Terror` (not `Hài Ảnh Miêu`/`Miêu Cua`), `Sisyphus` as the default (not
  `Sisyphos`; `tàu Sisyphus` is allowed as a descriptive phrase), plus
  `Paracel`, `Severin`, `Opray`, `Anthony`, `Piece`. All name decisions are
  closed; apply them only through the authorized workflow.

## 6. Punctuation and numbers

- **ASCII punctuation in VI (VIN-R20).** Replace `，。：；！？` with `, . : ; ! ?`.
  Keep `「」` only when the source uses them as deliberate quotes (see TYP doc).
- **No space before `%`, `:`, `;` (VIN-R21).** `50%`, `Hồi chiêu: 5 giây`.
- **Numbers keep their value (VIN-R22).** Digits stay digits; `một` for `1` is a
  recorded style choice, not a defect, but must be consistent within a string.
  Do not convert `11码` into `1s` (confirmed defect in the corpus).
- **Units (VIN-R23).** `giây`, `ô`, `m`, `vàng` per the combat style guide.

## 7. Examples

**Source** (`AvgSummary.1007bb`): 后勤部的米可洛洛带领航者和奥普雷参观西西弗斯号，认真地讲起这艘船的意义——是它让诺瓦帝国不再是一座孤岛。

**Corpus VI (good, with one name defect):** `Mikolo thuộc Bộ phận Hậu cần dẫn
Người Dẫn Lối và Opray tham quan tàu Sisyphus, đồng thời nghiêm túc giải thích
ý nghĩa của con tàu này: Chính nó đã giúp Đế quốc Nova không còn là một hòn đảo
biệt lập giữa thế giới.`

**Fix:** `Mikololo`, not `Mikolo`. The sentence itself is the model: it splits
the Chinese dash clause, keeps the paragraph, and uses the established terms.

**Source** (`AvgSummary.2004ps`): 零悄悄送给领航者一颗赤晶……这次依旧什么也没看到……

**Corpus VI (defects):** `...thử sử dụng năngNăng Lực Dị Biệt lên mình thêm một
lần nữa.` and `Người Dẫn Lối không nhìn hề thấy bất cứ điều gì.`

**Fix:** `...thử dùng Năng Lực Dị Biệt lên cậu ấy thêm một lần nữa.` and
`Người Dẫn Lối không hề nhìn thấy gì cả.`

## 8. Checklist

- [ ] Does the sentence read naturally aloud?
- [ ] Are address pairs consistent with the previous line and chapter?
- [ ] Any duplicated word, glued word, or triple `của`/`được`?
- [ ] Are names exactly the registry forms?
- [ ] Are `\n`, tags, placeholders, digits preserved?
- [ ] Is Chinese punctuation gone (except deliberate `「」`)?
- [ ] Is the register the same as the character's other lines?
