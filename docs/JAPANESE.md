# Japanese

The game has no Japanese version. The Japanese of the site is written in this repository, from the
Chinese texts, and is not official. It was added on 2026-12-24.

## Where it is

| File | Holds |
| --- | --- |
| `src/lib/messages/ja.ts` | the interface, with the same keys as the other catalogues |
| `data/localization/ja/texts.json` | every text of the records, by its Chinese |
| `data/localization/ja/story-scripts.json` | the lines of the story scripts, in their order, each with its Chinese: a short line like "嗯。" is said differently by different people |
| `data/localization/ja/readings.json` | how difficult words are read, one entry a word |
| `data/localization/ja/search-readings.json` | how the other words are read, for the search only |
| `data/localization/ja/common-kanji.json` | the kanji and words that go without a reading (used by the test only) |
| `src/lib/server/updates.ts` | `ja` of every announcement and devlog entry |

`scripts/lib/repository-languages.ts` puts the texts into the records as `ja` when the data is built. When a
Chinese text changes, its Japanese is no longer found: `tests/japanese.test.mjs` names it, and the
build stops if a story script no longer matches.

The files hold plain text without readings or markup. Quotation marks are 「」 and 『』, an ellipsis is
`……`, a dash `――`, digits are half width.

## Readings above kanji

A text is shown through `RubyText.svelte`, which puts hiragana above difficult words with `<ruby>`.
Other languages, and browsers in them, never load the list.

- An entry is the word with the reading behind its kanji: `躊躇《ちゅうちょ》`, `微睡《まどろ》む`,
  `汐痕《せきこん》`. The longest entry that fits decides, so a word that is read differently in some
  place has a longer entry there: `縁《えん》` and `机の縁《ふち》`.
- A reading belongs to all kanji before it. When the word follows another kanji, a `｜` tells where it
  starts: `敵｜襲来《しゅうらい》`.
- In one line only the first of the same words has its reading, as in print.
- A title, an attribute, an `<option>` and the text of a control take the plain text. Buttons,
  labels, chips, table headings and the sidebar hide readings (`src/app.css`): they are too small.
- A selection leaves the readings out, so copied text is the sentence itself.

Difficult is what is not in `common-kanji.json`. To write a text with a new difficult word, add an
entry; the test lists the kanji that still need one.

The list was made with a morphological analyser (not part of the repository). Every word was then
read again in its sentences, because an analyser guesses wrong where a kanji has several readings.

## Names and terms

No official Japanese names are known apart from the title (赤潮ZeroERA), so these are the site's
proposals. Use them as they are; ask the owner before changing one.

- 赤潮 あかしお, 汐痕 せきこん (Tidemark), 失序者 しつじょしゃ, 災禍 さいか, 碑陣 ひじん, 赤晶 せきしょう,
  再構築 (Reconstruction), 天賦 (talent), スカウト (Recruitment), 蒼海衛隊 (Blue Sea Guard),
  シーシュポス号, ゼロアラインメント, 後方支援部 (logistics), 必殺技 (Ultimate).
- Roles are アタック, ディフェンス, サポート. Stars are written in front: `★5`.
- The player is ナビゲーター, has no gender, and is あなた in narration, where Japanese needs the word
  at all. The name of the visitor's profile takes the place of ナビゲーター
  (`src/lib/player-name.ts`).
- Foreign names are katakana after the English spelling, Chinese names stay kanji (流烽, 崇蘭).
- Everyone keeps his way of speaking: ゼロ says 僕, オプレイ 俺, セヴェリン この僕, リコシェ 俺様, ミコロロ
  speaks politely and stammers, KPW-3 calls himself 当機.

## Combat texts

Skills, talents, Tidemarks, enemies and buffs are written in sentences that end with `。`, and the same
effect has the same words everywhere (`tests/japanese.test.mjs` checks the most common slips):

| Meaning | Wording |
| --- | --- |
| damage | `攻撃力のN%分の物理ダメージ` / `魔法ダメージを与える` |
| damage dealt, taken | `与ダメージがN%上昇する`, `〜への与ダメージ`; `被ダメージがN%減少する` |
| a stat goes up, down | `N%上昇する`, `N%低下する` |
| how long | a sentence of its own: `…上昇する。5秒間持続。`; in brackets with the limit: `（最大3層、8秒間持続）` |
| healing | `HPを攻撃力のN%分回復する`, each second `HPを毎秒攻撃力のN%分回復する` |
| shield | `シールドを付与する` (others), `シールドを獲得する` (oneself), `シールド量` |
| the whole team, all enemies | `味方全体`, `敵全体`; within a range `Nm以内のすべての敵` |
| the target | `現在の対象`, `HP割合が最も低い味方` |
| HP limits | `HPがN%未満の対象` / `のとき`, `HPがN%を超える`; the moment it is crossed: `HPがN%を下回ったとき` |
| at once, each time | `即座に`; `〜するたびに`, with a number `1層につき`, `1回ごとに` |
| Ultimate | `必殺技発動時`, `必殺技発動後N秒間`, `必殺技終了時` |
| counting | arabic numerals: allies `名`, enemies and summons `体`, stacks `層` (`最大N層まで累積する`) |

The tower-defense expedition and the card mode have a short style of their own (`ダメージ+20%`), without
a full stop at the end.

## Search

`foldText` reads hiragana as katakana, so `らいどん` finds ライドン.

Words typed in hiragana also find the kanji that are read so: `せきこん` finds 汐痕, `まほう` finds 魔法. This
works in the suggestions, on the search page and in the filters of the lists (`src/lib/search-text.ts`).
A word typed in katakana does not: whoever types it means it.

- `search-readings.json` adds the words that go without furigana. Nobody sees these readings, so they
  were checked less: every name of a record by eye, the words of longer texts by the analyser only
  (about 2% of the places in them are read differently there).
- `tests/suggest.test.mjs` fails when a name has a kanji without a reading. Add the word to
  `search-readings.json`, or to `readings.json` if it is a difficult one.
- A browser loads the list (36 KB) when a visitor of the Japanese site types hiragana for the first time.
