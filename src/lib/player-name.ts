/**
 * The visitor's own name in the game's texts.
 *
 * The game calls the player by the title of the office: 领航者, "Người Dẫn Lối", "Navigator", ナビゲーター
 * (its own scripts have {player} there, which the build fills with the same word). A visitor with
 * a profile is called by the name they chose instead. The same word also names the office itself,
 * and there it has to stay: "become the Navigator", "the previous Navigator", "Navigator's
 * Handbook". The three lists below say what comes before or after the word in those cases; they were
 * drawn up by reading every text that has it, and tests/player-name.test.mjs keeps samples of both.
 */
import type { Locale } from './i18n';

export const PLAYER_WORDS: Record<string, string> = { zh: '领航者', vi: 'Người Dẫn Lối', en: 'Navigator', ja: 'ナビゲーター' };

type Rule = {
  /** The word, with an article or a stammered first letter that belongs to it. */
  word: RegExp;
  /** The word is the office when one of these stands right before it, … */
  before: RegExp;
  /** … or right after it, … */
  after: RegExp;
  /** … or when both sides match. */
  around: [RegExp, RegExp][];
};

const RULES: Record<string, Rule> = {
  zh: {
    word: /(?:领、)?领航[者员]/g,
    before:
      /(?:成为真正的|身为|新任|上一?任|前任|每任|历代|所有|「准|本次|此次|未来的「|伟大的|最好的|来当|当这个|位|对我这个|西西弗斯号|西西弗斯号的，?|西西弗斯的|我的|他的|它的|们|们这|新|新上任的|叫你|该叫你|应该叫|这样的|概述|辅助|西西弗斯号还是|· )$/,
    after: /^(?:手册|资质|资格|就职典礼|的?就任仪式|领阶|的考核|公仔的|由齐零|道具|的舰能|指令$| \d+ 张|带领船员|是什么都|的方向$|，就是要带领|？真是个新奇的称呼)/,
    around: [
      [/「$/, /^」/],
      [/“$/, /^”/],
      [/作为$/, /^(?!助理)/],
      [/成为$/, /^(?!最喜欢)/],
      [/就算是$/, /^，也/],
      [/不是$/, /^！指挥/],
      [/(?:胜任|熟练|算是)$/, /^的工作/],
      [/变成$/, /^$/],
      [/(?:我是|喜欢的是)$/, /^领航[者员]/]
    ]
  },
  vi: {
    word: /(?:Ng-)?Người Dẫn Lối/g,
    before:
      /(?:trở thành|mới thành|tư cách|Sổ Tay|(?:^|[^\p{L}])(?:một|vị|mọi|các đời|chức)|lễ nhậm chức|sát hạch|gọi là|gọi cậu là|việc lựa chọn|Sisyphus hay|công việc hằng ngày của|nhằm giúp|hơn với công việc của|một phần công việc của|quen việc của|kỳ thú bông|con thú bông|Mệnh Lệnh|Công cụ của|Năng lượng tàu của|Phương Hướng Của|·) $/iu,
    after:
      /^(?: (?:của (?:con )?(?:tàu )?"?Sisyphus|tàu Sisyphus|đời (?:trước|nào)|tiền nhiệm|tương lai|vĩ đại|tuyệt nhất|của tôi|của chúng tôi|của các cậu|này của|của nó|đạt Lĩnh Giai|\d+ thẻ|dẫn thuyền viên giữ|là gì|nghĩa là người dẫn)|, của|… của tàu| mới(?: nhậm chức| đi tham quan| của| trên|[.,…"]|$)|, đang gọi| Người Dẫn Lối|\? Cách gọi lạ| của cậu, )/,
    around: [
      [/["“«「]$/, /^["”»」]/],
      [/(?:^|[^\p{L}])làm $/iu, /^(?:$|[.,!?…]| của | này| đâu| hay không| thật)/],
      [/(?:^|[.!?…] |⏎|\n)Là $/, /^(?: thì|,)/],
      [/[Dd]ù là $/, /^ thì/],
      [/không phải $/, /^! Chỉ huy/],
      [/Bạn, $/, /^ của cậu/]
    ]
  },
  en: {
    // "the" is part of the word, but the tests below still see it on its left.
    word: /(?:\b[Tt]he )?(?:N-)?\bNavigator\b/g,
    before:
      /(?:\b(?:(?:become|becoming|became|be|outlines|part of|proficient at|grow into|Sisyphus or|live combat exercise for) (?:the )?|(?:a|an|new|previous|past|every|this|my|your|his|our|its|great|real|true|appointed|best|Sisyphus|Sisyphus's|call you|calling you|Reach) )|· (?:the )?)$/i,
    after:
      /^(?:-to-be|'s Handbook|'s Course$|'s Ship\b|'s assessment\b|'s selection and| of the "?Sisyphus| Rank\b| Orders\b| Qualification\b| inauguration\b| tools:| plushie| \d+ crew| better fulfill| Navigator\b)/,
    around: [
      [/(?<!magic called )["“](?:the )?$/i, /^\.?["”]/],
      [/(?<!same )\bas (?:the )?$/i, /^(?!'s assistant)/],
      [/(?:'re|'m) the $/i, /^(?:[,.!?…]|$)/],
      [/, not the $/, /^!/]
    ]
  },
  ja: {
    word: /(?:ナ、)?ナビゲーター/g,
    before:
      /(?:歴代の?|前任の|(?:^|[^\p{L}])前の|新任の?|新しい|未来の「?|本物の|偉大な|素敵な|任命された|シーシュポス号の?|うちの|この「?|あの|俺の|僕の|私の|彼の|君たちの|すべての|どの|その|一人の|・ ?)$/u,
    after:
      /^(?:の?(?:針路|方向|資質|資格|就任|職務|日々の|試験|指令|ぬいぐるみ|道具|艦エネルギー|船員カード)|補|・?ハンドブック|ランク|選出|は船員カード|兼|にな[らりるれっろ]|とな[らりるれっ]|に(?:ふさわし|して(?:くれる|もらえ|おく))|として|を名乗|と(?:呼ば|お呼び|いう|は(?:何|、))|って(?:何|いう|い?うのは|呼|変)|って、みんなを|さんって呼|とボス|が何なのか|も、初めて耳|？面白い呼び名|で、この|なら、なおさら|の仕事に(?:慣れ|つい)|の仕事のうち)/,
    around: [
      [/「$/, /^」(?!っていう魔法)/],
      [/号の、$/, /^……$/],
      [/私は$/, /^(?:、|だ|です)/]
    ]
  }
};

/** Where a text names the player, and whether it is the office that is meant. */
export function playerMentions(text: string, locale: Locale): { index: number; match: string; office: boolean }[] {
  const rule = RULES[locale];
  if (!rule) return [];
  return [...text.matchAll(rule.word)].map((found) => {
    const start = found.index + (/^the /i.test(found[0]) ? 4 : 0);
    const end = found.index + found[0].length;
    const before = text.slice(Math.max(0, start - 60), start);
    const after = text.slice(end, end + 60);
    const office =
      rule.before.test(before) || rule.after.test(after) || rule.around.some(([left, right]) => left.test(before) && right.test(after));
    return { index: found.index, match: found[0], office };
  });
}

/** The text with the visitor's name where it speaks to or about the player. */
export function withPlayerName(text: string, locale: Locale, name: string): string {
  const word = PLAYER_WORDS[locale];
  if (!word || !(text.includes(word) || (locale === 'zh' && text.includes('领航员')))) return text;
  let out = '';
  let end = 0;
  for (const { index, match, office } of playerMentions(text, locale)) {
    if (office) continue;
    // "N-Navigator" stammers on the first letter of the name, too.
    const stammer = /^(?:[Tt]he )?(N-|Ng-|领、|ナ、)/.exec(match)?.[1];
    const first = [...name][0];
    out += text.slice(end, index) + (stammer ? first + (stammer.endsWith('、') ? '、' : '-') : '') + name;
    end = index + match.length;
  }
  return out + text.slice(end);
}
