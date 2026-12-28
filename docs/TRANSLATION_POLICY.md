# Translation policy

Implemented in `scripts/lib/texts.ts` and `scripts/localization/crowdin-translations.ts`.
Last verified: 2026-12-22.

## Where a text comes from

The Chinese text map `data/source/StringCn_zh-Hans.textmap.json` is the source. For every
key the build takes the first translation it finds:

1. **`crowdin`**: the text maps in `data/crowdin/vi-VN` and `data/crowdin/en-US`, by key.
   Corrections are made in these files. Never run a Crowdin sync over them: it would
   overwrite them. The older XLIFF export only counts where these have no entry.
2. **`reuse-crowdin`**: the translation of another key with exactly the same Chinese text,
   if there is only one.
3. **`legacy-dist-v30`** (Vietnamese only): an older text map, by key.
4. **Chinese**, marked as such on the page. Nothing is translated or guessed at build time.

Text that is not in the text map has its own files:

- texts the game rewrote after the Crowdin corpus was finished, and the few translations there that
  do not fit the text: `data/localization/rewritten-texts.json` (Vietnamese and English, by key,
  written here from the Chinese; provenance `repository`). An entry comes before every other layer,
  but only while its `zh` is what the text map has; otherwise the build warns and leaves it out.
  A rebalanced text usually has a new key with a higher number (`Desc2`, `Desc3`, `Rules8`): the
  site shows the highest one
- names and rules of the cards of Deck Defense: `data/localization/deck-card-rules.json`
- names of the few things the text map leaves unnamed: `WORKING_NAME` in `scripts/lib/items.ts`
  and `devName` in `scripts/lib/records/enemies.ts`
- lines of the story scripts: `data/localization/story-literal-translations.json`. `entries` holds one
  translation per Chinese text; `lines` holds the few lines (`"3001ps:73"`) whose Chinese somebody
  else says too, in another tone
- character archives taken over from the archive site: `data/archive-overlay/`
- all of the Japanese and Russian, which the game does not have: `data/localization/ja/`
  ([`JAPANESE.md`](JAPANESE.md)) and `data/localization/ru/` ([`RUSSIAN.md`](RUSSIAN.md))
- the website's own wording: `src/lib/messages/{vi,en,ja,ru,zh}.ts`

`data/secondary/game_items_vi.json` and `game_items.json` are kept and hash-checked, but no
longer read by the build: the text maps cover every item name.

## Who the texts speak to

Narration, chapter summaries and descriptions speak to the player: "bạn" in Vietnamese, "you" in
English, also where the Chinese names the Navigator or has `{Player}` (owner, 2026-12-22). Lines
that a character says stay as they are and keep `{Player}`; `tests/story-literal.test.mjs` checks
both for the scripts. The Chinese texts are the game's own and are not changed.

## Provenance

A localized value carries its key, the text per language and where each came from:

```json
{ "key": "StageName.1001", "zh": "…", "vi": "…", "en": "…", "viSource": "crowdin", "enSource": "crowdin" }
```

`data/normalized/localization.json` holds the source of every key and the counts. Coverage
on 2026-12-22: 10,269 of 10,396 keys in Vietnamese (10,221 from the text map, 47 legacy,
1 reused) and 10,377 in English.

## Name corrections

`VI_CORRECTIONS` in `scripts/lib/textmap.ts` corrects three misread names of voice actors
after the layers above. The rules and how often each applied are in `localization.json`
under `corrections`. A test keeps two older misreadings of hero names (Liufeng, Oday) from
coming back.
