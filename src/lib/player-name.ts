/**
 * The visitor's own name in the game's texts.
 *
 * The game calls the player by the title of the office: 领航者, "Người Dẫn Lối", "Navigator", ナビゲーター, Навигатор
 * (its own scripts have {player} there, which the build fills with the same word). A visitor with
 * a profile is called by the name they chose instead. The same word also names the office itself,
 * and there it has to stay: "become the Navigator", "the previous Navigator", "Navigator's
 * Handbook". The three lists below say what comes before or after the word in those cases; they were
 * drawn up by reading every text that has it, and tests/player-name.test.mjs keeps samples of both.
 */
import type { Locale } from './i18n';

export const PLAYER_WORDS: Record<string, string> = { zh: '领航者', vi: 'Người Dẫn Lối', en: 'Navigator', ja: 'ナビゲーター', ru: 'Навигатор' };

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
      /(?:成为真正的|身为|新任|上一?任|前任|每任|历代|所有|「准|本次|此次|未来的「|伟大的|最好的|来当|当这个|当不成|执着要当|知道我是|你说的|很像的|位|对我这个|西西弗斯号|西西弗斯号的，?|西西弗斯的|我的|他的|它的|们|们这|新|新上任的|叫你|该叫你|应该叫|(?<!变成)这样的|概述|辅助|西西弗斯号还是|未来的|冒充|只有对|· )$/,
    after: /^(?:手册|资质|资格|就职典礼|的?就任仪式|领阶|的考核|公仔的|由齐零|道具|的舰能|指令$| \d+ 张|带领船员|是什么都|的方向$|，就是要带领|？(?:真是个新奇的称呼|有意思，那|本大爷的)|的工作|这份工作|的职责，是|生涯|演练|出航前的|的最终考核|……(?:是什么|考核？|我是……)|？我是…|，就是西西弗斯号的船长|，这个讨厌鬼|任务主线)/,
    around: [
      [/「$/, /^」/],
      [/“$/, /^”/],
      [/作为$/, /^(?!助理)/],
      [/成为$/, /^(?!最喜欢)/],
      [/就算是$/, /^，也/],
      [/不是$/, /^！指挥/],
      [/变成$/, /^$/],
      [/西西弗斯号通讯员，$/, /^助理$/]
    ]
  },
  vi: {
    word: /(?:Ng-|Người(?:,|…) )?Người Dẫn Lối/g,
    before:
      /(?:trở thành|mới thành|tư cách|Sổ Tay|(?:^|[^\p{L}])(?:một|vị|mọi|các đời|chức)|lễ nhậm chức|sát hạch|gọi là|gọi cậu là|việc lựa chọn|chức trách của|sự nghiệp|diễn tập(?: thực chiến của)?|biết tôi là|Sisyphus hay|nhằm giúp|(?<!phải là )(?:công )?việc (?:hằng ngày )?của|công việc|mạo danh|sát hạch cuối cùng của|kỳ thú bông|con thú bông|Mệnh Lệnh|Công cụ của|Năng lượng tàu của|Phương Hướng Của|·) $/iu,
    after:
      /^(?: (?:của (?:con )?(?:tàu )?"?Sisyphus|tàu Sisyphus|đời (?:trước|nào)|tiền nhiệm|tương lai|vĩ đại|tuyệt nhất|của tôi|của chúng tôi|của các cậu|này của|của nó|đạt Lĩnh Giai|\d+ thẻ|dẫn thuyền viên giữ|là gì|nghĩa là người dẫn|nào rất giống|mà cậu nói)|, của|… của tàu| mới(?: nhậm chức| đi tham quan| của| trên| kia|[.,…"]|$)|, đang gọi| Người Dẫn Lối|\? (?:Cách gọi lạ|Thú vị đấy|Đời ông đây|Bạn là)|… (?:là gì|sát hạch|Bạn là)| của cậu, | gánh vác tương lai|, chính là thuyền trưởng|, còn cái tên đáng ghét| là đặc biệt nghiêm)/,
    around: [
      [/["“«「]$/, /^["”»」]/],
      [/(?:^|[^\p{L}])làm $/iu, /^(?:$|[.,!?…]| của | này| đâu| hay không| thật| được| đến thế| cũng)/],
      [/(?:^|[.!?…] |⏎|\n)Là $/, /^(?: thì|,)/],
      [/[Dd]ù là $/, /^ thì/],
      [/không phải $/, /^! Chỉ huy/],
      [/Bạn, $/, /^ của cậu/],
      [/Liên lạc viên của Sisyphus, trợ lý của $/, /^$/]
    ]
  },
  en: {
    // "the" is part of the word, but the tests below still see it on its left.
    word: /(?:\b[Tt]he )?(?:N-)?\bNavigator\b/g,
    before:
      /(?:\b(?:(?:become|becoming|became|be|being|outlines|part of|proficient at|grow into|Sisyphus or|(?:combat training|final assessment|(?<=That's )only) for|and assess|impersonating) (?:the )?|(?:a|an|new|previous|last|past|every|this|my|your|his|our|its|great|real|true|appointed|best|Sisyphus|Sisyphus's|call you|calling you|Reach) )|· (?:the )?)$/i,
    after:
      /^(?:-to-be|'s Handbook|'s Course$|'s Ship\b|'s assessment\b|'s selection and|'s (?:work|job|duty|final assessment|requirements)\b| of the "?Sisyphus| Rank\b| Orders\b| Qualification\b| inauguration\b| tools:| plushie| \d+ crew| who bears| better fulfill| Navigator\b|, are the captain|\? (?:Interesting\. Then|My life's all)|… (?:assessment\?|what is that|You're…|These were words))/,
    around: [
      [/(?<!magic called )["“](?:the )?$/i, /^\.?["”]/],
      [/(?<!\b(?:same|long|soon|far) )\bas (?:the )?$/i, /^(?!'s assistant| suggested)/],
      [/(?:'re|'m)…? the $/i, /^(?:,(?! the new Navigator)|[.!?…]|$)/],
      [/, not the $/, /^!/],
      [/Communications Officer, $/, /^'s Assistant$/]
    ]
  },
  ja: {
    word: /(?:ナ、)?ナビゲーター/g,
    before:
      /(?:歴代の?|先代の?|前任の|したばかりの|就任した|未来を担う|特別厳しいのは|(?:^|[^\p{L}])前の|新任の?|新しい|未来の「?|本物の|偉大な|素敵な|任命された|よく似た|シーシュポス号の?|うちの|この「?|あの|俺の|僕の|私の|彼の|君たちの|すべての|どの|その|一人の|・ ?)$/u,
    after:
      /^(?:の?(?:針路|方向|資質|資格|就任|職務|日々の|(?:最終)?試験(?!結果)|選抜|(?:実戦)?演習|お?仕事(?!だろ)|務め|ぬいぐるみ|道具|艦エネルギー|船員カード)|指令|人生|だと知って|を騙る|じゃない(?!ですか)|、お前はシーシュポス号の|？(?:自分は|面白い|俺様の)|……(?:試験？|自分が)|補|・?ハンドブック|ランク|選出|は船員カード|兼|にな[らりるれっろ]|とな[らりるれっ]|に(?:ふさわし|して(?:くれる|もらえ|おく))|として|を名乗|と(?:呼ば|お呼び|いう|は(?:何|、))|って(?:何|いう|い?うのは|呼|変)|って、みんなを|さんって呼|とボス|が何なのか|も、初めて耳|で、この|なら、なおさら|って……何)/,
    around: [
      [/「$/, /^」(?!っていう魔法)/],
      [/号の、$/, /^……$/],
      [/私は$/, /^(?:、|だ|です)/],
      [/いくら$/, /^様でも/],
      [/シーシュポス号通信士、$/, /^のアシスタント$/]
    ]
  },
  ru: {
    // Only the nominative: a name chosen by the visitor cannot be declined, so the Russian texts
    // have the word in this form wherever the player is meant (docs/RUSSIAN.md).
    word: /(?<!\p{L})(?:Н-|На… )?Навигатор(?!\p{L})/gu,
    before:
      /(?:(?<!\p{L})(?:нов(?:ый|оиспечённый)|прежний|прошлый|предыдущий|будущий|следующий|великий|лучший|настоящий|каждый|любой|этот|мой|твой|ваш|наш|его|официально|кто такой|[Нн]едаром (?:ты|вы)|(?<!\p{L})а не|перед тобой) |игрушка-|· )$/iu,
    after:
      /^(?:…? «Сизифа»| (?:всего экипажа|должен (?:подавать|знать)|ты без году|или босс|ведёт экипаж в оборону)|, (?:— капитан|на чьих плечах|а этот противный)| — это тот|… (?:Что это|Я… Навигатор)|\? (?:Какое странное|Занятно|В моей жизни))/u,
    around: [
      [/[«„]$/, /^[»“]/],
      [/(?<!\p{L})Я… $/u, /^\? Кто/]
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
    // "N-Navigator" (or "Người, Người Dẫn Lối") stammers on the first letter of the name, too.
    const stammer = /^(?:[Tt]he )?(N-|Ng-|Người[,…] |领、|ナ、|Н-|На… )/.exec(match)?.[1];
    const first = [...name][0];
    out += text.slice(end, index) + (stammer ? first + (stammer.endsWith('、') ? '、' : '-') : '') + name;
    end = index + match.length;
  }
  return out + text.slice(end);
}
