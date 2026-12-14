# Dialogue Localization Guide

Project: Sisyphus-Deck / ScarletTide-Wiki · locales EN, VI · source zh-CN.
Scope: cabin lines, crew exchanges, event lines, story dialogue, touch lines,
letters and chat-style replies.
Companions: `CHARACTER_VOICE_GUIDE.md`, `PRONOUNS_AND_HONORIFICS.md`,
`CAPITALIZATION_AND_TYPOGRAPHY.md`.

## 1. What counts as dialogue

A dialogue string is a spoken line, an inner monologue in quotes, a message, or
a letter line. Narration in the same key stays narration. Do not turn a stage
direction into speech or speech into narration.

The corpus is built from **separate keys per line** (`CrewLine.10101`,
`CrewReply.1010`, `CrewReply.1010.1`). Never merge two keys into one line and
never split one key into two speakers.

## 2. Line integrity

- **One key, one line (DLG-01).** Keep line count and `\n` exactly.
- **Speaker order (DLG-02).** Read the neighbouring keys before translating; a
  reply only makes sense with the line before it.
- **No added speaker tags (DLG-03).** If the source has no `零：`, do not add
  `Zero:`. If it has one, keep it.
- **No merged dialogue (DLG-04).** Two quoted sentences from the same speaker
  stay two sentences, not two speakers.
- **Keep empty and placeholder lines (DLG-05).** `（待策划填写）` is not a
  translation task; escalate.

## 3. Preserve the performance

Chinese dialogue carries emotion through punctuation and particles. Keep:

- **Interruptions** (`——`, a dash mid-word): use `-` / `…` in EN, `…` or `-` in
  VI, never a clean full stop.
- **Hesitation and trailing off** (`……`): use `...` or `…` consistently (see
  TYP doc), never delete it.
- **Repetition** (`对吧对吧！`, `是我是我！`): repeat in the target
  (`Đúng rồi đúng rồi!`, `Right, right!`), do not compress to one.
- **Stutters** (`再、再来一局`): `A-again`, `Lại... lại thêm một ván`.
- **Emphasis** (`！` doubled, `～`): one exclamation is usually enough in EN;
  VI keeps `!` and may use `~` for playful tone.
- **Silence beats**: a lone `……` stays a beat, not `...` plus invented words.

**Example** (`CabinLine.Text.5002003`): 这里背光，看书正好。你……要一起吗？ →
VI `Ở đây tránh nắng, đọc sách vừa tốt. Cậu…… muốn cùng nhau không?` The
hesitation survives; the invitation stays an invitation.

## 4. Speaker attribution and address

- **Vocative names (DLG-06).** `领航者` in direct address becomes
  `Navigator` in EN (owner decision), `Người Dẫn Lối` in VI.
  Keep the same form within a scene.
- **Address shifts (DLG-07).** A change from `tôi - ngài` to `ta - ngươi` is a
  story event. Make it visible and note it in the scene notes.
- **Group address (DLG-08).** `你们` = `you all` / `all of you`; VI `các cậu`,
  `mọi người`, `hai người` by group size. Do not default to `you guys` in a
  formal scene.
- **Off-screen speaker (DLG-09).** If the line is an announcement or a robotic
  voice, keep its institutional register (`早间通报：` → `Morning report:` /
  `Thông báo buổi sáng:`).

## 5. Subtext, humor and sarcasm

- **Adapt, do not explain (DLG-10).** If a joke needs a footnote, change the
  joke, not the scene.
- **Keep sarcasm as sarcasm (DLG-11).** Do not add `(sarcastically)`.
- **Do not add jokes (DLG-12).** A translator may sharpen a joke that exists;
  never invent one.
- **Keep the straight man (DLG-13).** Comic scenes depend on one serious
  reaction; do not make every speaker funny.

**Example** (`CrewLine.10102–10104`):

> ZH: 另外，是谁又在甲板上撒面包屑？海鸟把天线当成餐桌了。
> ZH: 是我是我！它们早上也会饿嘛！
> ZH: ……天线被啄歪了，信号都不稳了，你知道吗？

> VI: Ngoài ra, là ai lại rắc vụn bánh mì trên boong? Hải âu biến ăng-ten
> thành bàn ăn rồi.
> VI: Là tôi là tôi! Chúng buổi sáng cũng sẽ đói mà!
> VI: ……Ăng-ten bị mổ lệch rồi, tín hiệu đều không ổn định, bạn có biết không?

The exchange works because the annoyance escalates without anyone explaining
the joke. Keep the escalation.

## 6. Quotation marks

- **Source `「」`:** keep `「」` in VI when it is a deliberate quotation
  (`NARRATIVE_LOCALIZATION_OVERVIEW.md`); EN uses `"..."`.
- **Source `“”`:** EN `"..."`; VI `"..."` or `“...”` consistently per string.
- **Inner quotes:** use the target language's convention: EN `'...'` inside
  `"..."`; VI `"..."` inside `'...'` or `“...”` inside `"..."` as chosen.
- **Never leave Chinese quotes around translated speech** unless the source uses
  them as a deliberate style (`「」` in a story-within-a-story).

## 7. Letters and chat logs

- **Letter voice (DLG-14).** A letter keeps its own addressee (`领航者：` →
  `Navigator,` / `Người Dẫn Lối:`), paragraph breaks and sign-off.
- **Chat replies (DLG-15).** Short bubbles stay short; do not expand a one-line
  reply into a paragraph.
- **Timestamps and system lines (DLG-16).** Keep them in the same register as
  the surrounding UI and never localize a format string by hand.

## 8. Dialogue checklist

- [ ] Did I read the previous and next key?
- [ ] Is it the same speaker, same number of lines, same `\n`?
- [ ] Are interruptions, hesitation and repetition preserved?
- [ ] Does the address pair match the relationship and the previous scene?
- [ ] Is the joke still a joke without explanation?
- [ ] Did I add any word the source does not have?
- [ ] Are placeholders, tags and numbers intact?
