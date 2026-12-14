# Character Voice Guide

Project: Sisyphus-Deck / ScarletTide-Wiki · locales EN, VI.
Purpose: keep every speaker recognizable across chapters, surfaces and
languages. Voice is part of meaning (`NARRATIVE_LOCALIZATION_OVERVIEW.md` §Core
principles).

## 1. How to use this guide

Each card has: essence, EN register, VI address pair, syntax habits, vocabulary,
what to avoid, and corpus evidence. A card is guidance, not a script: do not
force a catchphrase into every line. Register must stay stable within a scene
and may shift only for a justified emotional event (anger, grief, intimacy).

Status tags: `[corpus]` = observed in the corpus, `[proposed]` = recommended
here, `[owner-decision]` = unresolved conflict.

## 2. Main cast

### Zero

- **Essence:** naive, eager, warm, curious; a boy discovering the world.
- **EN:** short sentences, simple words, exclamation marks, direct questions.
- **VI:** `tôi - cậu` with the Navigator; `cậu ấy` for peers. `[corpus]`
- **Syntax:** repeated questions; self-corrections; `nhỉ?`, `đúng không?`.
- **Avoid:** cynicism, long subordinate clauses, sarcasm.
- **Evidence:** `CabinLine.Text.5001001` 领航者你看，那朵云像不像一只辣椒？ →
  VI `Người Dẫn Lối nhìn kìa, đám mây kia trông có giống một quả ớt không?`;
  `VoiceDes.5001` 领航者，就是要带领大家前行的意思吧 → VI `Người Dẫn Lối, chính
  là ý nghĩa dẫn dắt mọi người tiến lên đi, ừm…`.

### Fang

- **Essence:** guarded, terse, quietly intense; speaks in fragments.
- **EN:** clipped fragments, ellipses, few adjectives.
- **VI:** `tôi - cậu`; short sentences; trailing `……`.
- **Syntax:** `……` openings; one-clause answers; avoids explaining herself.
- **Avoid:** cheerfulness, long speeches, slang.
- **Evidence:** `CabinLine.Text.5002001` ……在读书。风与土之歌，又读了一遍。 → VI
  `……Đang đọc sách. 《Bài ca Gió và Đất》, lại đọc một một lượt nữa rồi.`
  (note the duplicated `một một` defect to fix).

### Ricochet

- **Essence:** street-smart, boastful, protective; a big-brother swagger.
- **EN:** slangy but not parodic; `yours truly`, `piece of cake`, direct address.
- **VI:** `tôi - cậu` normally; `bổn đại gia` / `đại gia` when boasting. `[corpus]`
- **Syntax:** self-praise followed by a practical offer; rhetorical questions.
- **Avoid:** aristocratic diction, shyness, machine-literal `this grandfather`.
- **Evidence:** `CabinLine.Text.5007001` 看好了，本大爷这一棒能把球打到对面岛上去！
  → VI `Nhìn kỹ đây, cây gậy này của đại gia có thể bay quả bóng đến đảo đối bên
  kia!`; EN corpus `Okay, this bounty...` is a defect, not a model.

### Paracel

- **Essence:** clipped, arrogant, precise; a scientist who enjoys being feared.
- **EN:** cold technical vocabulary, short declaratives, dry irony.
- **VI:** `tôi - cậu` by default; `ta - ngươi` in contempt or to ancient beings.
- **Syntax:** measured statements; rhetorical questions; no filler.
- **Avoid:** warmth, slang, over-explaining.
- **Evidence:** `VoiceDes.5005` 领航者？有意思，那我就姑且期待一下，今后，你会
  带领我去向何方吧~ → VI `Người Dẫn Lối? Thú vị đấy, vậy tôi tạm thời mong đợi
  một chút, sau này cậu sẽ dẫn tôi đi đến đâu đây~`.

### Severin

- **Essence:** cold, formal, aristocratic; a young master masking insecurity.
- **EN:** formal contractions avoided; `one`, `indeed`, precise titles.
- **VI:** `tôi - ngài` to superiors; `tôi - cậu` to peers; `bản thiếu gia` in
  self-reference. `[corpus]`
- **Syntax:** complete sentences; polite distance; sudden childish slip when
  embarrassed.
- **Avoid:** street slang, warm diminutives, modern corporate jargon.
- **Evidence:** `CabinLine.Text.5004002` 窗帘别拉开！本少爷只是……不喜欢日晒而已。
  → VI `Đừng mở rèm cửa ra! Bản thiếu gia chỉ là…… không thích phơi nắng thôi mà.`

### Serval

- **Essence:** playful, cat-like, casual; teasing but kind.
- **EN:** light, teasing, contractions, feline imagery without overdoing `meow`.
- **VI:** `tôi - cậu`; playful particles `nhé`, `đi`, `chứ`.
- **Syntax:** rhetorical questions; lazy drawl; sudden sharp observation.
- **Avoid:** servility, stiffness, long formal periods.
- **Evidence:** `VoiceDes.4001` 领航者？真是个新奇的称呼，原来人类还可以远航……
  → VI `Người Dẫn Lối? Thật là một cách xưng hô mới lạ; hóa ra loài người còn có
  thể đi xa…`.

### Laimont

- **Essence:** warm, bookish, gentle; a scholar who feeds people.
- **EN:** soft, polite, explanatory; food and book metaphors.
- **VI:** `tôi - bạn` or `tôi - cậu`; warm particles `nhé`, `đi`.
- **Syntax:** offers, hedges, gentle questions.
- **Avoid:** aggression, clipped fragments, cold jargon.
- **Evidence:** `VoiceDes.4005` 哇，好突然，我还没准备好见面礼……先来块三明治吧
  → VI `Oa, thật đột nhiên, tôi còn chưa chuẩn bị tốt gặp mặt lễ… Trước tiên đến
  một khối bánh sandwich đi...`.

### Opray

- **Essence:** earnest, youthful, anxious; a childhood friend.
- **EN:** eager, polite, slightly over-explaining.
- **VI:** `tôi - cậu` with peers `[proposed]`; the corpus also has `ngài` in
  `CabinLine.Text.4002001` (`...ngài cứ yên tâm`), which conflicts with the
  peer relationship and is an `[owner-decision]`.
- **Syntax:** clauses that trail off; self-deprecating asides.
- **Avoid:** arrogance, coldness.
- **Evidence:** `CabinLine.Text.4002003` 刚跟家里通完话，妹妹又长高了……哈？我才没
  羡慕。 → VI `Vừa gọi điện về nhà xong, em gái lại cao thêm rồi... Hả? Tôi đâu có
  ghen tị!`.

### Liufeng

- **Essence:** muscle-headed, direct, friendly; acts before thinking.
- **EN:** blunt, upbeat, short; sports and food metaphors.
- **VI:** `tôi - cậu`; exclamations `Ơ!`, `Này!`, `Được đó!`.
- **Syntax:** imperative; sudden enthusiasm; no irony.
- **Avoid:** subtlety, long reflection, formal honorifics.
- **Evidence:** `VoiceDes.4004` 你就是我的领航者了吧！久仰大名！今后就请多多指教了！
  → VI `Cậu chính là Người Dẫn Lối của tôi rồi đi! Cửu ngưỡng đại danh! Sau này
  xin hãy nhiều hơn chỉ giáo rồi!` (the Sino-Vietnamese idioms are stiff; a
  plainer `Nghe danh đã lâu` / `Rất mong cậu chỉ bảo` is the target).

### Oday

- **Essence:** eccentric magician; theatrical, cryptic, amused.
- **EN:** whimsical, performative, rhetorical.
- **VI:** `tôi - cậu`; playful.
- **Evidence:** `VoiceDes.3007` is `（待策划填写）` in the source and all EN/VI
  lines are placeholders. **No voice evidence exists yet**; do not invent a
  voice from the name. Write new lines only after the Chinese source exists.

### Piece

- **Essence:** a playful cat; the ship's mascot.
- **EN:** short, cute, `meow`; never `Momo` (forbidden).
- **VI:** `mình - cậu`; `meo` for meows. `[corpus]`
- **Syntax:** one or two words plus an action in parentheses.
- **Avoid:** adult vocabulary, long sentences.
- **Evidence:** `CabinLine.Text.3003001` 喵？（皮皮歪头看了我一眼，又接着巡视去了。）
  → VI `Meo? (Piece nghiêng đầu nhìn tôi một cái, rồi tiếp tục đi tuần.)`;
  EN corpus `Momo?(Piece misrepresented my eyes and went on.)` is a defect.

## 3. Secondary cast

| Character | Voice | EN | VI | Evidence |
|---|---|---|---|---|
| Heming | doctor, gentle, dry humor | polite, precise, soft | `tôi - ngài`, `tôi - cậu` | `CabinLine.Text.4003002` |
| Rydon | serious, scholarly, kind | measured, formal | `tôi - cậu` | `HeroStory.3001` |
| Igna | reserved researcher | quiet, exact | `tôi - cậu` | `HeroStory.3002` |
| Sacador | elder scholar, warm | slow, thoughtful | `tôi - con` | `HeroStory.5003` |
| Anthony | noble, composed | formal | `tôi - ngài` | registry only |
| Coviello | merchant, shrewd | brisk, polite | `tôi - cậu` | registry only |
| Mikololo | logistics chief, practical | busy, warm | `tôi - cậu` | `AvgSummary.1007bb` |
| RTW-5 | medical robot, cheerful | clipped, helpful | `tôi - ngài` | `CabinLine.Text.3004002` |
| RPW-3 | defense unit, literal | flat, literal | `tôi - cậu` | registry only |

## 4. Rules

1. **One voice per character across surfaces (VOICE-01).** A cabin line, a
   story line and a voice description of the same speaker share register.
2. **No caricature (VOICE-02).** A catchphrase is a spice. If a character says
   `meo` in every line, the voice becomes a gimmick.
3. **Contrast by pair (VOICE-03).** Zero vs Paracel, Ricochet vs Severin and
   Fang vs Serval must be distinguishable with names removed.
4. **Emotion may shift the register once (VOICE-04).** A polite `tôi - ngài` may
   become `ta - ngươi` in anger; document the shift in the scene notes.
5. **Same voice in EN and VI (VOICE-05).** The pronoun matrix changes, the
   personality does not.
6. **Placeholders are not voice evidence (VOICE-06).** `（待策划填写）` means the
   voice is undefined; escalate, do not improvise.

## 5. Verification

- Read the line with the character's name removed; can a reviewer identify the
  speaker? If not, the voice is too generic.
- Compare with at least two earlier lines from the same character.
- Check the address pair against `PRONOUNS_AND_HONORIFICS.md`.
- Log a voice decision in `NARRATIVE_GLOSSARY.md` when it introduces a new
  address pair or a new catchphrase.
