# Russian

The data of the game has no Russian. The Russian of the site is written in this repository, from the
Chinese texts, and is not official. It was added on 2026-12-25.

## Where it is

| File | Holds |
| --- | --- |
| `src/lib/messages/ru.ts` | the interface, with the same keys as the other catalogues |
| `data/localization/ru/texts.json` | every text of the records, by its Chinese |
| `data/localization/ru/story-scripts.json` | the lines of the story scripts, in their order, each with its Chinese: a short line like "嗯。" is said differently by different people |
| `data/localization/deck-card-rules.json` | `ru` of the card rules, next to the other languages |
| `src/lib/server/updates.ts` | `ru` of every announcement and devlog entry |

`scripts/lib/repository-languages.ts` puts the texts into the records as `ru` when the data is built. A
text without a Chinese character (`？！`, `135cm`) needs no entry: the build writes its marks the
Russian way. When a Chinese text changes, its Russian is no longer found: `tests/russian.test.mjs`
names it, and the build stops if a story script no longer matches.

## How it is written

- «» for quotations and titles, „“ inside them; ` — ` as a dash; `…` as an ellipsis; `ё` wherever it
  is spoken.
- `15%` without a space, `0,8%` with a comma, `3 450` with a no-break space (`formatNumber`).
- A word after a number takes one of three forms. The catalogue holds all of them:
  `{n} {n|день|дня|дней}` (`countForm()` in `src/lib/i18n.ts`). Where the number stands behind the
  word, no form is needed: `Рекомендуемый уровень: 30`.
- A level beside a name is `Ур. 80`, other languages keep `Lv.80` (`levelText()` in
  `src/lib/format.ts`).
- Long words break at a syllable on the narrow cards (`src/app.css`), so names need no shortening.

The test also stops Latin letters inside Russian words: a Latin `c` looks right, and no search finds
the word.

## The player

- The player is Навигатор and has no gender. Russian shows it in the past tense and in short
  adjectives, so what the player does is in the present tense (`Навигатор решает`) or without a
  subject, and choices are infinitives (`Промолчать`). The test finds `Навигатор решил`.
- The name of the visitor's profile takes the place of Навигатор where a person speaks to the player
  or tells about them (`src/lib/player-name.ts`). It cannot be declined, so only the nominative is
  replaced: `Здравствуйте, Навигатор` becomes `Здравствуйте, Mo`, and `вместе с Навигатором` stays.
  Where the word means the office (`новый Навигатор`, `Навигатор «Сизифа»`), it stays, too.
- The site and the narration say `вы`, in lower case.
- Rydon, KPW-3, Mikololo and most of the crew say `вы` to the player, the other playable characters
  `ты`.

## Names and terms

No official Russian names are known, so these are the site's proposals. Use them as they are; ask the
owner before changing one.

| Chinese | Russian |
| --- | --- |
| 领航者, 西西弗斯号, 方舟 | Навигатор, «Сизиф» (the site itself stays Sisyphus), Ковчег |
| 赤潮, 汐痕, 赤晶 | алый прилив, след прилива, алый кристалл |
| 灾祸, 灾祸兽, 失序者 | Бедствие, Зверь бедствия, Аномал |
| 贝里, 元气值, 精神力 | кри, бодрость, психика |
| 普通攻击, 技能, 必杀技 | обычная атака, навык, сверхспособность |
| 天赋, 突破, 重构 | талант, прорыв, реконструкция |
| 好感度, 羁绊 | привязанность, узы |
| 招募, 保底 | вербовка (one pull: попытка), гарант |
| 攻击, 防御, 辅助 (roles) | Атака, Защита, Поддержка |
| 深渊, 塔防 | Бездна, башенная оборона |
| 蓝海卫队, 碑阵 | Гвардия Синего моря, круг стел |

- Foreign names follow the English spelling: Райдон, Игна, Сервал, Опрей, Хеминг, Северин, Рикошет,
  Ковьелло, Микололо. Chinese names follow the Palladius system: Люфэн, Лу Уюань, Цанци,
  Чунлань. AXE, RTW-5 and KPW-3 stay as they are.
- Зеро, Даймо and Микололо are not declined.

## Combat texts

Skills, talents, Tidemarks, enemies and buffs are written in sentences that end with a full stop, and the
same effect has the same words everywhere (`tests/russian.test.mjs` checks the most common slips and
every percentage):

| Meaning | Wording |
| --- | --- |
| damage | `наносит врагу физический урон, равный N% силы атаки` / `магический урон` |
| damage dealt, taken | `наносимый урон увеличивается на N%`, `получаемый урон повышен на N%` |
| a stat goes up, down | `сила атаки повышается на N%`, `защита снижена на N%` |
| how long | `на N сек.`, `в течение N сек.` |
| healing | `восстанавливает HP в размере N% силы атаки` |
| stacks | `накладывает 1 заряд`, `до N зарядов` |
| everybody, a range | `все союзники`, `все враги`, `в радиусе N м` |
| HP limits | `если у цели меньше N% HP`, `когда у него больше N% HP`; `союзник с наименьшим количеством HP` |
| Ultimate | `при применении сверхспособности`, `после сверхспособности` |
| cooldown, buff, debuff | `перезарядка`, `усиление`, `ослабление` |
| critical hits | `крит. шанс`, `крит. урон` |

The card mode has a short style of its own.

## Search

`foldText` drops accents, so `елка` finds `ёлка`. The search compares parts of words: `Райдон` also finds
`Райдона`, but not the other way round.
