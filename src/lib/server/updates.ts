/**
 * News about the site: announcements for its visitors, and the devlog with what changed.
 * Newest first; to add one, put an entry at the top with its text in all five languages.
 * Say what a visitor notices; tests/updates.test.mjs checks the rest.
 */
import type { Localized } from '#lib/format';

type Text = { vi: string; en: string; ja: string; ru: string; zh: string };

export type Update = {
  /** Names the entry in its address: /devlog#story-reader. */
  id: string;
  /** Day it went live, in Vietnam. */
  date: string;
  title: Text;
  /** Paragraphs. */
  text?: Text[];
  /** What changed, one point each. */
  points?: Text[];
  /** The look of its window (NewsPopup.svelte), where it has one of its own. */
  theme?: 'christmas';
  /** It asks visitors to write to us: the links to do so stand below it. */
  contact?: true;
  /** The page it is about. */
  link?: { href: string; label: Text };
};

export const announcements: Update[] = [
  {
    id: 'thanks-shacui',
    date: '2027-01-01',
    title: {
      vi: 'Lời cảm ơn gửi tới Shacui',
      en: 'Thank you, Shacui',
      ja: 'Shacuiさんへの感謝',
      ru: 'Спасибо, Shacui',
      zh: '鸣谢 Shacui'
    },
    text: [
      {
        vi: 'Sisyphus xin gửi lời cảm ơn chân thành tới Shacui vì những tư liệu về ZeroERA đã chia sẻ.',
        en: 'Sisyphus sincerely thanks Shacui for the ZeroERA material they have shared.',
        ja: 'ZeroERAの資料を共有してくださったShacuiさんに、心より感謝いたします。',
        ru: 'Sisyphus искренне благодарит Shacui за материалы о ZeroERA.',
        zh: 'Sisyphus 衷心感谢 Shacui 分享《赤潮：零纪元》的相关资料。'
      }
    ],
    points: [
      {
        vi: 'Credit tư liệu: Shacui.',
        en: 'Material credit: Shacui.',
        ja: '資料のクレジット：Shacuiさん',
        ru: 'Источник материалов: Shacui.',
        zh: '资料来源：Shacui'
      }
    ]
  },
  {
    id: 'test-files',
    date: '2026-12-25',
    contact: true,
    title: {
      vi: 'Tìm người chơi thử nghiệm có thể đóng góp tệp game',
      en: 'Looking for testers who can share game files',
      ja: 'ゲームファイルをご提供いただけるテスト参加者の方へ',
      ru: 'Ищем участников теста, готовых поделиться файлами игры',
      zh: '征集：可提供游戏文件的测试玩家'
    },
    text: [
      {
        vi: 'Nếu bạn đang tham gia thử nghiệm ZeroERA, sẵn lòng và được phép chia sẻ tệp client của trò chơi, hãy nhắn riêng cho chúng tôi qua kênh Telegram của trang. Các tệp này giúp trang bổ sung và đối chiếu dữ liệu.',
        en: 'If you are taking part in a test of ZeroERA and are both willing and allowed to share files of the game client, please send us a private message through our Telegram channel. The files help us complete and verify the data on this site.',
        ja: '『赤潮：零紀元』（Scarlet Tide: ZeroERA）のテストに参加中で、ゲームクライアントのファイルをご提供いただける方（提供が認められている場合に限ります）は、Telegramチャンネルのダイレクトメッセージでご連絡ください。いただいたファイルは、当サイトのデータの補完と確認に役立てます。',
        ru: 'Если вы участвуете в тестировании ZeroERA, готовы поделиться файлами игрового клиента и имеете на это право, напишите нам личное сообщение через наш Telegram-канал. Эти файлы помогут дополнить и проверить данные сайта.',
        zh: '如果您正在参与《赤潮：零纪元》的测试，愿意且获准提供游戏客户端文件，欢迎通过本站的 Telegram 频道私信联系我们。这些文件将帮助本站补充和核对数据。'
      }
    ],
    points: [
      {
        vi: 'Nếu bạn đã đồng ý điều khoản bảo mật, xin đừng gửi các tệp thuộc phạm vi đó.',
        en: 'If you have agreed to confidentiality terms, please do not send files they cover.',
        ja: '秘密保持に同意されている場合は、その対象となるファイルを送らないようお願いいたします。',
        ru: 'Если вы приняли условия о неразглашении, не присылайте файлы, на которые они распространяются.',
        zh: '如您已同意保密条款，请不要发送受其约束的文件。'
      },
      {
        vi: 'Đừng gửi tài khoản, mật khẩu, mã kích hoạt hay thông tin cá nhân. Trang không bao giờ hỏi những thông tin này.',
        en: 'Do not send account details, passwords, activation codes or personal information. We will never ask for them.',
        ja: 'アカウント、パスワード、アクティベーションコード、個人情報は送らないでください。当サイトがお尋ねすることは一切ありません。',
        ru: 'Не присылайте данные аккаунта, пароли, коды активации и личную информацию: мы никогда их не запрашиваем.',
        zh: '请勿发送账号、密码、激活码或个人信息，本站绝不会索取这些内容。'
      }
    ]
  },
  {
    id: 'christmas-2026',
    date: '2026-12-25',
    theme: 'christmas',
    title: {
      vi: 'Giáng Sinh an lành! Quà năm nay: tiếng Nga',
      en: 'Merry Christmas! This year\'s gift: Russian',
      ja: 'メリークリスマス！今年の贈り物はロシア語です',
      ru: 'С Рождеством! Наш подарок — русский язык',
      zh: '圣诞快乐！今年的礼物：俄语'
    },
    text: [
      {
        vi: 'Chúc bạn và những người thân yêu một mùa Giáng Sinh ấm áp, bình an và nhiều niềm vui. Cảm ơn bạn đã đồng hành cùng Sisyphus.',
        en: 'We wish you and those dear to you a warm, peaceful and joyful Christmas. Thank you for travelling with Sisyphus.',
        ja: '皆さまと大切な方々にとって、温かく、穏やかで、喜びに満ちたクリスマスとなりますように。いつもSisyphusをご利用いただき、ありがとうございます。',
        ru: 'Желаем вам и вашим близким тёплого, спокойного и радостного Рождества. Спасибо, что путешествуете вместе с Sisyphus.',
        zh: '祝您和您珍视的人度过一个温暖、平安、充满欢乐的圣诞节。感谢您一路与 Sisyphus 同行。'
      },
      {
        vi: 'Món quà của trang là tiếng Nga, ngôn ngữ thứ năm: giao diện, dữ liệu, cốt truyện, tin nhắn và lời thoại nay đều có bản tiếng Nga. Đây là bản dịch không chính thức, do trang tự dịch từ tiếng Trung.',
        en: 'Our gift is Russian, the fifth language of the site: the interface, the data, the story, the messages and the texts of the voice lines can now all be read in it. The translation is unofficial; we made it ourselves from the Chinese.',
        ja: '当サイトからの贈り物は、5つ目の言語となるロシア語です。画面の表示、データ、ストーリー、メッセージ、ボイスのテキストを、すべてロシア語でお読みいただけます。翻訳は中国語版をもとに当サイトが独自に作成した非公式のものです。',
        ru: 'Наш подарок — русский, пятый язык сайта: на нём теперь можно читать интерфейс, данные, сюжет, сообщения и тексты реплик. Перевод неофициальный: мы сделали его сами с китайского.',
        zh: '本站的礼物是第五种语言——俄语：界面、数据、剧情、消息和语音文本现在都有俄语版。译文并非官方版本，由本站依据中文自行翻译。'
      },
      {
        vi: 'Để mở quà, hãy vào Cài Đặt ở góc trên bên phải, cuộn tới "Русский" rồi bấm "Xác nhận".',
        en: 'To open it, go to Settings in the top right corner, scroll to "Русский" and press "Confirm".',
        ja: '右上の「設定」を開き、「Русский」までスクロールして「決定」を押すと切り替わります。',
        ru: 'Чтобы открыть подарок, зайдите в «Настройки» в правом верхнем углу, прокрутите список до пункта «Русский» и нажмите «Применить».',
        zh: '想要打开礼物，请点击右上角的「设置」，滚动到「Русский」，再按「确认」。'
      }
    ]
  },
  {
    id: 'operation-and-copyright',
    date: '2026-12-25',
    title: {
      vi: 'Tuyên bố về việc vận hành trang và bản quyền tài nguyên',
      en: 'Statement on site operation and asset copyright',
      ja: 'サイトの運営とゲーム素材の著作権について',
      ru: 'О работе сайта и авторских правах на материалы игры',
      zh: '关于本站运营与素材版权的声明'
    },
    text: [
      {
        vi: 'Sisyphus là trang thông tin không chính thức về Scarlet Tide: ZeroERA, do người hâm mộ xây dựng và vận hành độc lập. Trang không trực thuộc và không đại diện cho YoMio BeYoung, công ty chủ quản của trò chơi.',
        en: 'Sisyphus is an unofficial information site for Scarlet Tide: ZeroERA, created and operated independently by fans. It is not part of, and does not represent, YoMio BeYoung, the company behind the game.',
        ja: 'Sisyphusは、ファンが独自に制作・運営している『赤潮：零紀元』（Scarlet Tide: ZeroERA）の非公式情報サイトです。本作を手がけるYoMio BeYoungに属するものではなく、同社を代表するものでもありません。',
        ru: 'Sisyphus — неофициальный информационный сайт об игре Scarlet Tide: ZeroERA, который независимо создают и поддерживают поклонники. Сайт не принадлежит компании YoMio BeYoung, владеющей игрой, и не представляет её.',
        zh: 'Sisyphus 是由玩家独立制作并运营的《赤潮：零纪元》非官方资料站，不隶属于游戏所属公司北京悠喵必映传媒有限公司（YoMio BeYoung），亦不代表该公司。'
      },
      {
        vi: 'Mọi quyền đối với tên gọi, nhân vật, hình ảnh, âm thanh, văn bản và các tài nguyên khác của ZeroERA thuộc về YoMio BeYoung và các chủ sở hữu quyền liên quan. Trang chỉ sử dụng các tài nguyên này để giới thiệu và tra cứu, không vì mục đích thương mại, và không nhận quyền sở hữu đối với bất kỳ tài nguyên nào.',
        en: 'All rights to the names, characters, artwork, audio, text and other assets of ZeroERA belong to YoMio BeYoung and the respective rights holders. This site uses them solely for introduction and reference, on a non-commercial basis, and claims no ownership of any of them.',
        ja: 'ゲームの名称、キャラクター、画像、音声、テキスト、その他の素材に関する一切の権利は、YoMio BeYoungおよび各権利者に帰属します。当サイトはこれらを作品の紹介と情報提供のために非営利で使用しており、いかなる素材についても権利を主張するものではありません。',
        ru: 'Все права на названия, персонажей, изображения, звук, тексты и другие материалы ZeroERA принадлежат YoMio BeYoung и соответствующим правообладателям. Сайт использует их только для ознакомления и справки, в некоммерческих целях, и не претендует ни на какие права на эти материалы.',
        zh: '游戏的名称、角色、图像、音频、文本及其他素材，其一切权利均归 YoMio BeYoung 及相关权利人所有。本站仅将其用于介绍与资料查询，不作商业用途，亦不对任何素材主张所有权。'
      },
      {
        vi: 'Trang được cung cấp miễn phí, không bán sản phẩm hay dịch vụ, không đặt quảng cáo và không yêu cầu đăng ký tài khoản. Nội dung được tổng hợp từ bản thử nghiệm của trò chơi, chỉ mang tính tham khảo và có thể khác với bản phát hành chính thức. Nếu có khác biệt, vui lòng căn cứ vào thông tin do YoMio BeYoung công bố.',
        en: 'The site is provided free of charge. It sells no goods or services, carries no advertising and requires no account. Its content is compiled from test versions of the game, is for reference only and may differ from the official release. Where it differs, please rely on the information published by YoMio BeYoung.',
        ja: '当サイトは無料でご利用いただけます。商品やサービスの販売、広告の掲載は行っておらず、アカウント登録も必要ありません。掲載内容はゲームのテスト版をもとにまとめた参考情報であり、正式版とは異なる場合があります。相違がある場合は、YoMio BeYoungが公開する情報をご確認ください。',
        ru: 'Сайт бесплатный: он не продаёт товары и услуги, не размещает рекламу и не требует регистрации. Содержание собрано из тестовых версий игры, носит справочный характер и может отличаться от официального релиза. При расхождениях ориентируйтесь на информацию, опубликованную YoMio BeYoung.',
        zh: '本站免费开放，不出售任何商品或服务，不投放广告，亦无需注册账号。内容整理自游戏测试版本，仅供参考，可能与正式版本存在差异。如有出入，请以 YoMio BeYoung 公布的信息为准。'
      },
      {
        vi: 'Nếu bạn là chủ sở hữu quyền và cần chỉnh sửa hoặc gỡ bỏ nội dung, vui lòng liên hệ qua kênh Telegram ở cuối mỗi trang. Chúng tôi sẽ xem xét và xử lý yêu cầu.',
        en: 'If you are a rights holder and would like any content corrected or removed, please contact us through our Telegram channel, linked at the foot of every page. We will review and handle your request.',
        ja: '権利者の方で、掲載内容の修正または削除をご希望の場合は、各ページ下部のTelegramチャンネルよりご連絡ください。内容を確認のうえ、対応いたします。',
        ru: 'Если вы правообладатель и хотите исправить или удалить какие-либо материалы, свяжитесь с нами через наш Telegram-канал: ссылка есть внизу каждой страницы. Мы рассмотрим ваш запрос и примем меры.',
        zh: '如您是相关权利人，需要更正或移除某项内容，请通过每页底部的 Telegram 频道与我们联系，我们将核实并处理。'
      }
    ]
  }
];

export const devlog: Update[] = [
  {
    id: 'banner-event-art',
    date: '2027-01-01',
    title: {
      vi: 'Hình trong game cho trang banner, sự kiện và nạp',
      en: 'Game art on the banner, event and top-up pages',
      ja: 'スカウト、イベント、チャージのページにゲーム内画像を追加',
      ru: 'Иллюстрации из игры на страницах баннеров, событий и пополнения',
      zh: '卡池、活动与充值页面新增游戏内插图'
    },
    points: [
      {
        vi: 'Bốn banner mới đã có hình minh họa.',
        en: 'Four of the new banners have their pictures.',
        ja: '新しいバナーのうち4つに画像が付きました。',
        ru: 'У четырёх новых баннеров появились изображения.',
        zh: '四个新卡池已配上插图。'
      },
      {
        vi: 'Mỗi trang sự kiện có ảnh màn chơi cạnh phần luật, và cảnh đầu trang lấy từ chính sự kiện đó.',
        en: 'Each event page shows a picture of the game being played beside its rules, and a scene of that event at the top.',
        ja: '各イベントページのルールの横にプレイ画面を、ページ上部にそのイベントの背景を掲載しました。',
        ru: 'На странице каждого события рядом с правилами есть снимок игры, а вверху — сцена из этого события.',
        zh: '各活动页面的规则旁新增实际游玩画面，页首也换成了该活动的场景。'
      },
      {
        vi: 'Sự Kiện Tân Xuân có tranh chủ đề, cùng hình cho đố đèn, ném vòng và múa lân.',
        en: 'The Spring Festival Event has its key art, and pictures for the lantern riddles, the ring toss and the lion dance.',
        ja: '新春イベントにキービジュアルと、灯籠の謎解き、輪投げ、獅子舞の画像を追加しました。',
        ru: 'У Праздника весны появились главная иллюстрация и изображения для загадок на фонарях, набрасывания колец и танца льва.',
        zh: '新春活动新增主视觉图，以及猜灯谜、套圈与醒狮的插图。'
      },
      {
        vi: 'Trang nạp có hình cho thẻ tháng, quà nạp lần đầu, nạp tích lũy và hoàn tiền nạp.',
        en: 'The top-up page has pictures for the monthly card, the first top-up gift, the cumulative top-up and the rebate.',
        ja: 'チャージのページに、月間カード、初回チャージ特典、累計チャージ、チャージ還元の画像を追加しました。',
        ru: 'На странице пополнения появились изображения месячной карты, подарка за первое пополнение, накопительного пополнения и возврата.',
        zh: '充值页面新增月卡、首充谢礼、累充返礼与充值返利的插图。'
      },
      {
        vi: 'Khu ký túc xá trên tàu, các gói tân thủ và nhiệm vụ Tân Xuân cũng có hình. Thêm bốn trang có cảnh đầu trang riêng.',
        en: 'The quarters aboard, the beginner packs and the Spring Festival missions have pictures too, and four more pages have a scene of their own at the top.',
        ja: '船内の宿舎エリア、初心者パック、新春イベントの任務にも画像を追加し、さらに4つのページの上部を専用の背景にしました。',
        ru: 'Изображения появились и у жилого отсека, наборов новичка и заданий Праздника весны, а ещё четыре страницы получили собственную сцену вверху.',
        zh: '船上的宿舍区、新手礼包与新春活动任务也有了插图，另有四个页面换上了专属的页首场景。'
      }
    ],
    link: { href: '/gacha', label: { vi: 'Xem banner', en: 'Open the banners', ja: 'バナーを見る', ru: 'Открыть баннеры', zh: '查看卡池' } }
  },
  {
    id: 'new-art-icons-voices',
    date: '2027-01-01',
    title: {
      vi: 'Thêm hình, giọng nói và nhạc từ bản game mới',
      en: 'More art, voices and music from the new game version',
      ja: '最新版のイラスト、ボイス、音楽を追加',
      ru: 'Новые рисунки, голоса и музыка из свежей версии игры',
      zh: '新增最新版本的立绘、语音与音乐'
    },
    points: [
      {
        vi: 'F. và Yuri đã có tranh toàn thân. Tranh của F., Yuri và Farrar có thêm bản động, kỹ năng của cả ba đều có biểu tượng.',
        en: 'F. and Yuri have their full-body art. The art of F., Yuri and Farrar can be played as an animation, and the skills of all three have their icons.',
        ja: 'F.とユーリの全身イラストを掲載しました。F.、ユーリ、ファラーのイラストは動く版でも見られ、3人のスキルにはアイコンが付きました。',
        ru: 'У F. и Юрия появились рисунки в полный рост. Рисунки F., Юрия и Фаррара теперь есть и в анимированном виде, а у навыков всех троих — значки.',
        zh: '新增F.与尤里的全身立绘。F.、尤里与法拉尔的立绘可切换为动态版本，三人的技能也都有了图标。'
      },
      {
        vi: 'Luo Wuyuan có tranh toàn thân mới kèm bản động. Ảnh đại diện của các nhân vật và biểu tượng của 26 vật phẩm cũng được thay theo bản game mới.',
        en: 'Luo Wuyuan has new full-body art with an animation. The round portraits of the characters and the icons of 26 items now match the new game version too.',
        ja: '洛无愿の全身イラストが新しくなり、動く版も加わりました。キャラクターの丸いアイコンとアイテム26種のアイコンも最新版のものに変わりました。',
        ru: 'У Ло Уюаня новый рисунок в полный рост и его анимация. Круглые портреты персонажей и значки 26 предметов тоже обновлены по новой версии игры.',
        zh: '洛无愿换上了全新的全身立绘，并有动态版本。角色的圆形头像与26种道具的图标也已更新为最新版本。'
      },
      {
        vi: 'Nghe được 69 câu thoại trước đây chỉ có chữ: toàn bộ lời thoại của F., Yuri, Severin và thêm 11 câu của Mikololo.',
        en: '69 voice lines that were text only can be heard now: every line of F., Yuri and Severin, and 11 more of Mikololo.',
        ja: 'これまで文字だけだった69のボイスを再生できます。F.、ユーリ、セヴェリンは全セリフ、ミコロロは11のセリフが加わりました。',
        ru: 'Теперь можно послушать 69 реплик, у которых был только текст: все реплики F., Юрия и Северина и ещё 11 реплик Микололо.',
        zh: '69条原本只有文字的语音现在可以播放：F.、尤里与西维林的全部语音，以及米可洛洛的11条语音。'
      },
      {
        vi: 'Thêm biểu tượng cho 201 vật phẩm, 18 công thức và 19 kẻ địch. Mọi món nội thất đều có hình, danh sách có thêm 18 món.',
        en: '201 more items, 18 recipes and 19 enemies have their icons. Every piece of furniture has a picture, and 18 pieces are new to the list.',
        ja: 'アイテム201種、レシピ18種、敵19体にアイコンを追加しました。家具はすべて画像付きになり、18点が新たに加わりました。',
        ru: 'Значки получили ещё 201 предмет, 18 рецептов и 19 врагов. У всей мебели теперь есть изображения, а в списке прибавилось 18 предметов обстановки.',
        zh: '新增201种道具、18个配方与19名敌人的图标。所有家具均已配图，并新收录18件家具。'
      },
      {
        vi: 'Các chương của Sự Kiện Tân Xuân có cảnh nền và nhạc. Mục nhạc nền trong phần Cài đặt có thêm 26 bài.',
        en: 'The chapters of the Spring Festival Event have their scenes and music. The background music in the settings has 26 more tracks.',
        ja: '新春イベントの各章に背景と音楽が付きました。設定のBGMには26曲を追加しました。',
        ru: 'У глав Праздника весны появились фоны и музыка. В настройках прибавилось 26 композиций фоновой музыки.',
        zh: '新春活动的各章节已配上场景与音乐。设置中的背景音乐新增26首。'
      },
      {
        vi: 'Kênh Chuyến Đầu Tự Chọn nay quay lẻ được, và chỉ lần quay mười lượt đầu tiên được giảm giá. Nguyên liệu của từng lớp đổi tên theo lớp, ví dụ "Huy Chương Sát Thương Sơ Cấp".',
        en: 'The Maiden Voyage Selector Banner allows single pulls now, and only its first ten-pull is cheaper. The materials of each class are named after the class, such as "Basic Attack Sigil".',
        ja: '「初航海セレクトスカウト」は単発でも引けるようになり、割引は初回の10連のみです。クラスごとの素材は「初級アタック徽章」のように、クラスの名前に変わりました。',
        ru: 'На «Баннере первого плавания с выбором» теперь доступны одиночные попытки, а скидка действует только на первую десятку. Материалы классов названы по классам, например «Базовый знак атаки».',
        zh: '“首航自选频段”现在可以单抽，折扣仅限首次十连。各职业的素材改以职业命名，例如“初级泯灭证章”。'
      }
    ],
    link: { href: '/characters/4009', label: { vi: 'Xem F.', en: 'Open F.', ja: 'F.を見る', ru: 'Открыть F.', zh: '查看F.' } }
  },
  {
    id: 'coviello-tidemark-new-name',
    date: '2026-12-31',
    title: {
      vi: 'Tên mới cho Vết Triều của Coviello',
      en: 'A new name for Coviello\'s Tidemark',
      ja: 'コヴィエロの汐痕の新しい名前',
      ru: 'Новое название Следа прилива Ковьелло',
      zh: '科维耶洛的汐痕更名'
    },
    points: [
      {
        vi: 'Theo văn bản mới nhất của game, Vết Triều này và trang phục đi kèm nay tên là "Nhà Đồ Chơi Kinh Hoàng", thay cho "Thanh Âm Mê Hoặc Đêm Đột Kích".',
        en: 'Following the latest text of the game, the Tidemark and its outfit are now called "Toy House of Terror" instead of "Night Raid of Bewitching Sound".',
        ja: 'ゲームの最新テキストに合わせ、この汐痕と衣装の名前を「惑わす声の夜襲」から「戦慄のトイハウス」に変更しました。',
        ru: 'По новейшим текстам игры След прилива и его наряд теперь называются «Игрушечный дом ужасов», а не «Ночной налёт чарующих звуков».',
        zh: '依照游戏最新文本，该汐痕及其时装现名为“惊魂玩具屋”，不再使用“迷声夜袭”。'
      }
    ],
    link: { href: '/tidemarks/501001', label: { vi: 'Xem Vết Triều', en: 'Open the Tidemark', ja: '汐痕を見る', ru: 'Открыть След прилива', zh: '查看汐痕' } }
  },
  {
    id: 'enemies-spring-stages',
    date: '2026-12-31',
    title: {
      vi: 'Kẻ địch, ải Sự Kiện Tân Xuân và luật Vực Thẳm mới',
      en: 'Enemies, Spring Festival stages and new Abyss rules',
      ja: '敵の情報、新春イベントのステージ、深淵の新ルール',
      ru: 'Враги, этапы Праздника весны и новые правила Бездны',
      zh: '敌人资料、新春活动关卡与深渊新规则'
    },
    points: [
      {
        vi: '23 kẻ địch trước đây chỉ có mô tả nay có trang đầy đủ như những kẻ địch khác, kèm kháng và tốc độ. Hồi chiêu và kháng của mọi kẻ địch theo số mới nhất trong game.',
        en: '23 enemies that had only a description now have full pages like the others, with resistances and speed. The cooldowns and resistances of every enemy follow the newest numbers of the game.',
        ja: '説明しかなかった敵23体のページが、ほかの敵と同じ形になり、耐性と速度も見られます。すべての敵のクールタイムと耐性は、ゲームの最新の数値に合わせました。',
        ru: 'У 23 врагов, о которых было известно только описание, теперь такие же полные страницы, как у остальных, со стойкостью и скоростью. Перезарядка и стойкость всех врагов приведены к новейшим числам игры.',
        zh: '23名原本仅有描述的敌人现在也有完整页面，并列出抗性与速度。全部敌人的冷却时间与抗性已按游戏最新数值更新。'
      },
      {
        vi: 'Đợt quái của các ải cốt truyện và phó bản tài nguyên theo bản mới, cả năm phó bản đều có trùm. Trang Mini-Game có thêm 15 ải chính của Sự Kiện Tân Xuân, mỗi ải hai độ khó, cùng kẻ địch và nhiệm vụ.',
        en: 'The waves of the story stages and the resource dungeons follow the new version, and all five dungeons name their boss. The Mini-Games page has the 15 main stages of the Spring Festival Event in both difficulties, with their enemies and tasks.',
        ja: 'ストーリーのステージと資源ダンジョンの敵の編成を最新版に合わせ、5つのダンジョンすべてのボスを載せました。ミニゲームのページには、新春イベントのメインステージ全15面を、2つの難易度の敵と任務つきで追加しました。',
        ru: 'Волны врагов в сюжетных этапах и ресурсных подземельях приведены к новой версии, у всех пяти подземелий указан босс. На странице мини-игр появились 15 основных этапов Праздника весны на обеих сложностях, с врагами и заданиями.',
        zh: '剧情关卡与资源副本的敌人波次已按新版更新，五个副本均已列出首领。小游戏页新增新春活动的15个主线关卡，含两种难度的敌人与任务。'
      },
      {
        vi: 'Bí Cảnh Vực Thẳm có luật mới và đủ 12 tầng. Tuyến giới hạn đổi tên thành "Vực Thẳm Cực Hiểm".',
        en: 'The Abyss has its new rules and all 12 floors. The limited route is now called "Perilous Abyss".',
        ja: '深淵秘境のルールを最新のものに差し替え、全12層を載せました。期間限定ルートの名前は「深淵極危」に変わりました。',
        ru: 'В Бездне обновлены правила и показаны все 12 этажей. Временный маршрут теперь называется «Гибельная Бездна».',
        zh: '深渊秘境已换上新规则，并列出全部12层。限时路线更名为“深渊极危”。'
      },
      {
        vi: 'Farrar đã có tranh toàn thân, Yuri và F. có lời thoại riêng. Trang Hướng dẫn giải thích 39 hiệu ứng trạng thái, Đời sống trên tàu có thêm nội thất mới, Thẻ Bài Boong Tàu có Chế độ băng chuyền.',
        en: 'Farrar has his full-body art, and Yuri and F. have voice lines of their own. The Guide explains 39 status effects, Life Aboard lists new furniture, and Deck Defense has its Conveyor Mode.',
        ja: 'ファラーの全身イラストを掲載しました。ユーリとF.のボイスのセリフも読めます。ガイドでは39種類の状態効果を説明し、船上生活には新しい家具を、甲板防衛戦にはコンベアモードを追加しました。',
        ru: 'Добавлен рисунок Фаррара в полный рост, у Юрия и F. появились собственные реплики. В руководстве описаны 39 эффектов состояния, на странице «Жизнь на борту» — новая мебель, а в «Обороне палубы» — режим конвейера.',
        zh: '新增法拉尔的全身立绘，尤里与F.有了各自的语音台词。指南页说明了39种状态效果，船上生活新增家具，甲板保卫战新增传送带模式。'
      }
    ],
    link: { href: '/mini-games', label: { vi: 'Xem Sự Kiện Tân Xuân', en: 'Open the Spring Festival Event', ja: '新春イベントを見る', ru: 'Открыть Праздник весны', zh: '查看新春活动' } }
  },
  {
    id: 'spring-stories',
    date: '2026-12-31',
    title: {
      vi: '18 kịch bản mới và phần mở đầu được viết lại',
      en: '18 new stories and a rewritten opening',
      ja: '新しいストーリー18本と、書き直された序章',
      ru: '18 новых историй и переписанное начало',
      zh: '新增18段剧情，开篇剧情改写'
    },
    points: [
      {
        vi: 'Trang Cốt truyện có thêm mục Sự Kiện Tân Xuân với chín chương về Luo Wuyuan và cái Tết trên tàu.',
        en: 'The Story page has a new section, the Spring Festival Event: nine chapters about Luo Wuyuan and the New Year aboard.',
        ja: 'ストーリーのページに「新春イベント」を追加しました。洛无愿と艦内で迎える春節を描く、全9章です。',
        ru: 'На странице сюжета появился раздел «Праздник весны»: девять глав о Ло Уюане и новогодних днях на борту.',
        zh: '剧情页新增“新春活动”，共九章，讲述洛无愿与船上的新春。'
      },
      {
        vi: 'F., Yuri, Luo Wuyuan và Coviello có câu chuyện Độ Thân Thiết của riêng mình.',
        en: 'F., Yuri, Luo Wuyuan and Coviello have Affinity stories of their own.',
        ja: 'F.、ユーリ、洛无愿、コヴィエロの好感度ストーリーを読めます。',
        ru: 'У F., Юрия, Ло Уюаня и Ковьелло появились собственные истории привязанности.',
        zh: 'F.、尤里、洛无愿与科维耶洛有了各自的好感度剧情。'
      },
      {
        vi: 'Sáu chương đầu của cốt truyện chính theo bản game vừa viết lại, một số chương sau cũng đổi vài câu.',
        en: 'Six chapters at the start of the main story follow the version the game has rewritten, and a few later ones have changed lines.',
        ja: 'メインストーリー序盤の6章を、ゲームで書き直された最新版に差し替えました。その後のいくつかの章でも、一部のセリフが変わっています。',
        ru: 'Шесть глав в начале основного сюжета приведены к версии, которую игра переписала, а в нескольких следующих изменились отдельные реплики.',
        zh: '主线开头六章已换成游戏改写后的版本，后面几章也有个别台词变动。'
      }
    ],
    link: { href: '/story', label: { vi: 'Mở trang Cốt truyện', en: 'Open the Story page', ja: 'ストーリーを見る', ru: 'Открыть сюжет', zh: '查看剧情' } }
  },
  {
    id: 'farrar-yuri-new-data',
    date: '2026-12-31',
    title: {
      vi: 'Farrar, Yuri và dữ liệu mới của game',
      en: 'Farrar, Yuri and new game data',
      ja: 'ファラーとユーリ、ゲームの最新データ',
      ru: 'Фаррар, Юрий и новые данные игры',
      zh: '法拉尔、尤里与游戏最新数据'
    },
    points: [
      {
        vi: 'Farrar (5★) và Yuri (3★) có trang riêng với đủ kỹ năng, thiên phú và Tái Cấu Trúc. Vết Triều của Farrar là "Ngày Tòa Nghỉ".',
        en: 'Farrar (5★) and Yuri (3★) have pages with all their skills, talents and Reconstructions. The Tidemark of Farrar is "Court in Recess".',
        ja: 'ファラー（★5）とユーリ（★3）のページができ、スキル、天賦、再構築をすべて見られます。ファラーの汐痕は「休廷日」です。',
        ru: 'У Фаррара (5★) и Юрия (3★) появились страницы со всеми навыками, талантами и реконструкциями. След прилива Фаррара — «День без заседаний».',
        zh: '法拉尔（5★）与尤里（3★）有了自己的页面，包含全部技能、天赋与重构。法拉尔的汐痕是“休庭日”。'
      },
      {
        vi: 'Mô tả kỹ năng, thiên phú và hiệu ứng Vết Triều của mọi nhân vật theo bản mới nhất, nhiều con số đã đổi. Trang ghi thêm năng lượng mà mỗi lần ra đòn của Anthony, Oday, Coviello và Mikololo mang lại.',
        en: 'The skills, talents and Tidemark effects of every character follow the newest version, with many numbers changed. The Energy that Anthony, Oday, Coviello and Mikololo gain with each attack is shown now.',
        ja: 'すべてのキャラクターのスキル、天賦、汐痕の効果を最新版に合わせました。多くの数値が変わっています。アンソニー、オデイ、コヴィエロ、ミコロロが攻撃ごとに得るエネルギーも載せました。',
        ru: 'Навыки, таланты и эффекты Следов прилива всех персонажей приведены к новейшей версии, многие числа изменились. Теперь указано, сколько энергии дают атаки Энтони, Одея, Ковьелло и Микололо.',
        zh: '全部角色的技能、天赋与汐痕效果已按最新版本更新，不少数值有变化。安多尼、咏昼、科维耶洛与米可洛洛每次出手获得的源能也已列出。'
      },
      {
        vi: 'Trang Liên Lạc có thêm Kênh Chuyến Đầu Tự Chọn: chỉ quay mười lượt, 50 lượt là được chọn một nhân vật 5★. Kênh Hằng Quang cũng cho chọn một nhân vật 5★ sau 300 lượt.',
        en: 'The Recruitment page has the new Maiden Voyage Selector Banner: tens only, and a 5★ character of your choice after 50 pulls. The Everlight Banner gives a choice of a 5★ character after 300 pulls as well.',
        ja: 'スカウトページに「初航海セレクトスカウト」を追加しました。10連のみで、50回引くと★5キャラクターを1名選べます。恒光スカウトでも300回で★5キャラクターを1名選べます。',
        ru: 'На странице вербовки появился «Баннер первого плавания с выбором»: только десятки, а после 50 попыток можно выбрать персонажа 5★. «Баннер неугасимого света» тоже даёт выбрать персонажа 5★ после 300 попыток.',
        zh: '招募页面新增“首航自选频段”：只能十连，累计50次可任选1名5★角色。“恒光频段”累计300次后同样可任选1名5★角色。'
      },
      {
        vi: 'Quà nạp lần đầu nay tặng Farrar. Thẻ tháng có tên mới là "Chứng Nhận Bảo Trì Viễn Dương".',
        en: 'The gift for the first top-up now includes Farrar. The monthly card has a new name, "Ocean Voyage Maintenance Permit".',
        ja: '初回チャージの贈り物がファラーになりました。月間カードの名前は「遠洋保守証書」に変わりました。',
        ru: 'В подарок за первое пополнение теперь входит Фаррар. Месячная карта получила новое название — «Сертификат дальнего обслуживания».',
        zh: '首充谢礼现在赠送法拉尔。月卡更名为“远航保修授凭”。'
      },
      {
        vi: 'Thêm 6 kẻ địch chỉ mới có mô tả và kỹ năng, 8 vật phẩm và một đột phá trong Viễn Chinh Phòng Thủ Tháp.',
        en: 'Also new: 6 enemies known by description and skills only, 8 items and one more breakthrough of the Tower Defense Expedition.',
        ja: 'ほかに、説明とスキルだけが判明している敵6体、アイテム8種、タワーディフェンス遠征の突破1つを追加しました。',
        ru: 'Кроме того, добавлены 6 врагов, у которых пока есть только описание и навыки, 8 предметов и ещё один прорыв в экспедиции.',
        zh: '另外新增6名仅有描述与技能的敌人、8种道具，以及塔防远征的1个突破。'
      }
    ],
    link: { href: '/characters/5012', label: { vi: 'Xem Farrar', en: 'Open Farrar', ja: 'ファラーを見る', ru: 'Открыть Фаррара', zh: '查看法拉尔' } }
  },
  {
    id: 'matchups-rules-enemies',
    date: '2026-12-30',
    title: {
      vi: 'Khắc chế thẻ bài, luật vé cào và điện thoại, 17 kẻ địch chưa ra mắt',
      en: 'Card matchups, scratch card and phone rules, 17 enemies still to come',
      ja: 'カードの相性、スクラッチと通信のルール、未登場の敵17種を追加',
      ru: 'Сильные и слабые стороны карт, правила скретч-карт и телефона, 17 будущих врагов',
      zh: '新增卡牌克制、刮刮乐与通讯规则，以及17种尚未登场的敌人'
    },
    points: [
      {
        vi: 'Mỗi thẻ trong Thẻ Bài Boong Tàu ghi rõ khắc chế ai và bị ai khắc chế.',
        en: 'Every card of Deck Defense now says what it is strong against and what it is weak to.',
        ja: '甲板防衛戦の各カードに、有利な相手と苦手な相手を載せました。',
        ru: 'У каждой карты «Обороны палубы» указано, против кого она сильна и кого ей стоит опасаться.',
        zh: '甲板保卫战的每张卡牌都注明克制谁、怕谁。'
      },
      {
        vi: 'Trang Kẻ địch có thêm 17 quái và trùm đã có tên, mô tả hoặc kỹ năng trong game nhưng chưa xuất hiện. Hai kẻ địch cũ có thêm một kỹ năng sắp ra.',
        en: 'Enemies lists 17 more monsters and bosses that have a name, a description or skills in the game but do not appear yet. Two known enemies show one skill still to come.',
        ja: '敵のページに、名前や説明、スキルはあるもののまだ登場していないモンスターとボス17種を追加しました。既存の敵2種には、今後登場するスキルも載せています。',
        ru: 'В разделе врагов ещё 17 монстров и боссов, у которых уже есть имя, описание или навыки, но которых в игре пока не встретить. У двух известных врагов показано по одному будущему навыку.',
        zh: '敌人页新增17种已有名字、描述或技能但尚未登场的怪物与首领；另有两种已知敌人补充了一个即将登场的技能。'
      },
      {
        vi: 'Trang Vé Cào có cách chơi của từng loại vé. Trang Điện thoại có luật về điểm liên lạc, buổi hẹn, tiểu kịch trường, bảng tin và Quảng Trường Chuyện Kể.',
        en: 'Scratch Cards explains how to win each card. Phone has the rules for communication points, dates, the mini-theater, Moments and the Story Plaza.',
        ja: 'スクラッチカードのページに各カードの遊び方を、通信機のページに通信ポイント、お出かけ、ミニシアター、モーメント、ストーリー広場のルールを載せました。',
        ru: 'На странице скретч-карт описано, как выиграть в каждой из них. На странице телефона есть правила единиц связи, свиданий, мини-театра, «Моментов» и Площади историй.',
        zh: '刮刮乐页说明了每种票的玩法；通讯器页补充了通讯点数、赴约、小剧场、朋友圈与故事广场的规则。'
      },
      {
        vi: 'Trang Trực Tiếp Khoang Tàu có thêm các khu vực để dạo chơi và câu thoại khi gặp sáu nhân vật, gồm Liufeng, Coviello và Mikololo trước đây chưa có câu nào.',
        en: 'Cabin Live adds the areas you can walk around and what six characters say when you meet them, among them Liufeng, Coviello and Mikololo, who had no lines before.',
        ja: '船室ライブのページに、散歩できるエリアと、船内で出会った6人のセリフを追加しました。これまでセリフがなかった流烽、コヴィエロ、ミコロロも含まれます。',
        ru: 'На странице «Прямой эфир из кают» появились места для прогулок и реплики шести персонажей при встрече, в том числе Люфэна, Ковьелло и Микололо, у которых реплик раньше не было.',
        zh: '舱内实况页新增可散步的区域，以及六名角色在船上相遇时的台词，其中流烽、科维耶洛、米可洛洛此前没有台词。'
      }
    ]
  },
  {
    id: 'stage-characters-check-in',
    date: '2026-12-30',
    title: {
      vi: 'Nhân vật tặng ở màn 0-3, lịch điểm danh và thưởng Độ Thân Thiết',
      en: 'Free characters from stage 0-3, check-in calendars and the Affinity bonus',
      ja: 'ステージ0-3でもらえるキャラクター、ログインボーナス、好感度ボーナスを追加',
      ru: 'Персонажи за этап 0-3, календари отметок и бонус привязанности',
      zh: '新增 0-3 赠送角色、签到日历与好感加成'
    },
    points: [
      {
        vi: 'Trang màn 0-3 ghi ba nhân vật nhận được khi vượt lần đầu: Opray, KPW-3 và Heming. Trang của từng nhân vật cũng ghi điều này.',
        en: 'The page of stage 0-3 lists the three characters given for the first clear: Opray, KPW-3 and Heming. Their own pages say so too.',
        ja: 'ステージ0-3のページに、初回クリアで仲間になる3人（オプレイ、KPW-3、ヘミング）を載せました。各キャラクターのページにも記載しています。',
        ru: 'На странице этапа 0-3 указаны три персонажа за первое прохождение: Опрей, KPW-3 и Хеминг. Это отмечено и на их страницах.',
        zh: '0-3 关卡页列出首次通关赠送的三名角色：奥普雷、防卫3号与海冥，角色页也有标注。'
      },
      {
        vi: 'Trang Nhiệm vụ có thêm mục Điểm danh: 7 ngày tân thủ, 31 ngày trong tháng và giá điểm danh bù.',
        en: 'Missions has a new Check-in part: the 7 newcomer days, the 31 days of the month and the price of making up a missed day.',
        ja: '任務ページに「ログインボーナス」を追加しました。初心者の7日間、月間の31日分、受け取り損ねた日の補填に必要な数がわかります。',
        ru: 'На странице заданий появился раздел «Отметки о входе»: 7 дней новичка, 31 день месяца и цена пропущенного дня.',
        zh: '任务页新增签到部分：新手七日、每月三十一日的奖励与补签价格。'
      },
      {
        vi: 'Bảng chỉ số của nhân vật có thêm phần cộng theo cấp Độ Thân Thiết. Trang chương ghi màn cần vượt để mở chương.',
        en: 'The stat tables of a character include the bonus of each Affinity level. A chapter shows the stage that opens it.',
        ja: 'キャラクターのステータス表に、好感度レベルごとのボーナスを追加しました。各章には、開放に必要なステージを表示しています。',
        ru: 'В таблицах характеристик персонажа появился бонус каждого уровня привязанности. У глав указан этап, который их открывает.',
        zh: '角色属性表新增各级好感加成；章节页标明开启所需关卡。'
      },
      {
        vi: 'Ngoài ra: nhân vật cố định ở lần quay đầu của hai banner đợt test 2, bộ trang phục "Tiệc Pijama", cấp thân thiết cần có của lời thoại trên tàu và lượng Nguyên Khí mà thuốc hồi phục.',
        en: 'Also new: the fixed character of the first pull on two banners of the second test, the "Pajama Party" outfits, the Affinity level some visit lines need, and how much Vigor the reagent restores.',
        ja: 'このほか、第2回テストの2つのスカウトで初回に必ず登場するキャラクター、「パジャマパーティー」シリーズの衣装、訪問時のセリフに必要な好感度、試薬で回復する元気の量も載せました。',
        ru: 'Также добавлены: гарантированный персонаж первой попытки в двух баннерах второго теста, серия нарядов «Пижамная вечеринка», уровень привязанности для реплик на корабле и сколько бодрости восстанавливает реагент.',
        zh: '另外补充：二测两个频段首次抽取的固定角色、“睡衣派对”系列服装、部分探访台词所需的好感等级，以及恢复试剂恢复的元气值。'
      }
    ]
  },
  {
    id: 'coviello-tidemark-name',
    date: '2026-12-30',
    title: {
      vi: 'Tên chính thức cho Vết Triều của Coviello',
      en: 'The official name of Coviello\'s Tidemark',
      ja: 'コヴィエロの汐痕が正式名称に',
      ru: 'Официальное название Следа прилива Ковьелло',
      zh: '科维耶洛的汐痕改用正式名称'
    },
    points: [
      {
        vi: 'Vết Triều này nay mang tên theo hình công bố của game: "Thanh Âm Mê Hoặc Đêm Đột Kích". Tên cũ "Bán Theo Gói" chỉ là tên tạm trong dữ liệu.',
        en: 'It now has the name shown on the game\'s own artwork: "Night Raid of Bewitching Sound". The old name, "Bundle Deal", was a working title in the data.',
        ja: 'ゲーム公式のイラストにある名前に合わせ、「惑わす声の夜襲」としました。これまでの「抱き合わせ販売」は、データ上の仮の名前でした。',
        ru: 'Теперь он называется так, как на официальной иллюстрации игры: «Ночной налёт чарующих звуков». Прежнее «Продажа набором» было рабочим названием в данных.',
        zh: '现按游戏官方图中的名称显示为“迷声夜袭”。此前的“捆绑销售”只是数据中的暂定名。'
      }
    ],
    link: { href: '/tidemarks/501001', label: { vi: 'Xem Vết Triều', en: 'Open the Tidemark', ja: '汐痕を見る', ru: 'Открыть След прилива', zh: '查看汐痕' } }
  },
  {
    id: 'equipment-system',
    date: '2026-12-30',
    title: {
      vi: 'Trang Hệ thống trang bị trở lại',
      en: 'The Equipment system page is back',
      ja: '「装備システム」のページが復活',
      ru: 'Страница «Система снаряжения» вернулась',
      zh: '“装备系统”页面回归'
    },
    points: [
      {
        vi: 'Mở từ thẻ Hệ thống ở trang Trang bị: quy tắc cường hóa, EXP từng cấp, dòng chính theo vị trí, dòng phụ kèm tỷ lệ, nguyên liệu và bộ gợi ý của game.',
        en: 'Open it from the System tab of the Equipment page: enhancement rules, EXP per level, main stats by slot, sub-stats with their chances, materials and the sets the game recommends.',
        ja: '装備ページの「システム」タブから開けます。強化のルール、レベルごとの経験値、部位別のメインステータス、サブステータスと確率、強化素材、ゲームのおすすめセットを載せています。',
        ru: 'Откройте вкладку «Система» на странице снаряжения: правила усиления, опыт по уровням, основные характеристики по ячейкам, дополнительные — с шансами, материалы и комплекты, которые советует игра.',
        zh: '可从装备页的“系统”标签打开：强化规则、各级经验、各部位主属性、副属性及概率、强化材料，以及游戏推荐的套装。'
      }
    ],
    link: { href: '/equipment/system', label: { vi: 'Hệ thống trang bị', en: 'Equipment system', ja: '装備システム', ru: 'Система снаряжения', zh: '装备系统' } }
  },
  {
    id: 'formation-bonus',
    date: '2026-12-29',
    title: {
      vi: 'Thưởng đội hình và nguồn của trang phục',
      en: 'Formation bonuses, and where outfits come from',
      ja: '編成ボーナスと衣装の入手方法',
      ru: 'Бонусы состава и откуда берутся наряды',
      zh: '编队加成与时装来源'
    },
    points: [
      {
        vi: 'Trang nhân vật Thủ Hộ và Sát Thương 4★, 5★ nay ghi phần thưởng mà nhân vật mang lại cho cả đội. Trang Hướng dẫn có đủ các mức và cách cộng dồn.',
        en: 'The pages of 4★ and 5★ Defense and Attack characters now say what they add for the whole team. The Guides page lists every bonus and explains how they add up.',
        ja: '4★・5★のディフェンスとアタックのキャラクターのページに、チーム全体に与えるボーナスを載せました。すべての数値と計算のしかたはガイドのページにあります。',
        ru: 'На страницах персонажей 4★ и 5★ классов «Защита» и «Атака» теперь указано, что они дают всему отряду. Все бонусы и то, как они складываются, описаны в руководствах.',
        zh: '4★和5★铁卫、泯灭角色的页面现在会写明其为全队提供的加成。引导页列出全部数值以及计算方式。'
      },
      {
        vi: 'Trang phục được tặng kèm Vết Triều nay có liên kết đến Vết Triều đó, và ngược lại.',
        en: 'Outfits that come with a Tidemark now link to it, and the Tidemark links back.',
        ja: '汐痕に付属する衣装から、その汐痕のページへ移動できるようになりました。汐痕のページからも衣装を見られます。',
        ru: 'Наряды, которые выдаются вместе со Следом прилива, теперь ссылаются на него, а он — на них.',
        zh: '随汐痕附赠的时装现在可以直接跳转到对应汐痕，反之亦然。'
      },
      {
        vi: 'Trang Hướng dẫn có thêm mục Bạn bè trợ chiến: cách mượn một nhân vật của bạn bè.',
        en: 'The Guides page has a new topic, Friend Assist: how borrowing a character from a friend works.',
        ja: 'ガイドに「フレンド支援」を追加しました。フレンドのキャラクターを1人借りるときのルールです。',
        ru: 'В руководствах появилась тема «Помощь друзей»: как взять в бой персонажа друга.',
        zh: '引导页新增“好友助战”：借用一名好友角色的规则。'
      },
      {
        vi: 'Bảng chỉ số của nhân vật nay ghi tổng, phần cộng từ Đột Phá để trong ngoặc, thay vì tách thành hàng riêng.',
        en: 'Character stats now show the total with the Breakthrough bonus in brackets, instead of listing it in rows of its own.',
        ja: 'キャラクターのステータスは合計値で表示し、突破による加算分をカッコ内に示すようにしました。',
        ru: 'Характеристики персонажей теперь показаны общей суммой, а бонус за прорыв указан в скобках, а не отдельными строками.',
        zh: '角色属性现在直接显示总值，突破加成写在括号内，不再单独占行。'
      },
      {
        vi: 'Trang kỹ năng nay ghi đúng năng lượng của Tuyệt Kỹ: cần đầy 100, kèm mức có sẵn đầu trận, tốc độ hồi và lượng nhận được khi dùng Tấn Công Thường và Kỹ Năng. Con số 2–4 trước đây là của bản cũ.',
        en: 'Skill panels now show the right Energy for Ultimates: a full bar of 100, with the starting amount, how fast it fills, and what Normal Attacks and Skills add. The 2 to 4 shown before came from an older version.',
        ja: '必殺技のエネルギーを正しい値に直しました。必要量は100で、開始時の量、回復速度、通常攻撃とスキルで得られる量も表示します。これまでの2～4は旧バージョンの値でした。',
        ru: 'В описании навыков исправлена энергия сверхспособностей: нужна полная шкала в 100 единиц. Указаны также запас в начале боя, скорость накопления и сколько дают обычные атаки и навыки. Прежние числа от 2 до 4 относились к старой версии.',
        zh: '技能面板现已显示正确的大招能量：需要攒满100点，并写明开场能量、回复速度，以及普通攻击和技能提供的能量。此前显示的2至4是旧版本的数值。'
      },
      {
        vi: 'Tám trang phục ở Cửa hàng nay có ảnh. Bấm vào tên là đến mục Trang phục của nhân vật.',
        en: 'The eight outfits in the shop now have pictures. Their names lead to the outfits on the character\'s page.',
        ja: 'ショップの衣装8着に画像を付けました。名前を選ぶと、キャラクターのページの衣装欄が開きます。',
        ru: 'У восьми нарядов в магазине появились изображения. Название ведёт к нарядам на странице персонажа.',
        zh: '商店中的八套时装现在有了图片。点击名称可直接查看角色页面的时装部分。'
      }
    ],
    link: { href: '/guide#topic-mechanics-team', label: { vi: 'Xem Thưởng đội hình', en: 'See the formation bonuses', ja: '編成ボーナスを見る', ru: 'Посмотреть бонусы состава', zh: '查看编队加成' } }
  },
  {
    id: 'search-everything',
    date: '2026-12-29',
    title: {
      vi: 'Tìm kiếm ra mọi mục trên trang',
      en: 'Search finds everything on the site',
      ja: 'サイト全体を検索できるように',
      ru: 'Поиск по всему сайту',
      zh: '搜索覆盖全站内容'
    },
    points: [
      {
        vi: 'Ô tìm kiếm nay tìm được cả các trang, kênh Liên Lạc, Thẻ Bài Boong Tàu, Bí Cảnh Vực Thẳm, thành tựu, nhiệm vụ và hướng dẫn. Bấm vào kết quả là đến đúng mục đó, kể cả khi mục đang được gấp lại.',
        en: 'Search now also finds pages, banners, Deck Defense cards, the Abyss, achievements, missions and guides. A result takes you straight to the entry, even if it was folded away.',
        ja: '各ページ、スカウト、甲板防衛戦のカード、深淵秘境、アチーブメント、任務、ガイドも検索できるようになりました。結果を選ぶと、折りたたまれている項目もその場所が開きます。',
        ru: 'Теперь поиск находит и страницы, баннеры, карты «Обороны палубы», Бездну, достижения, задания и руководства. Результат ведёт прямо к нужной записи, даже если она была свёрнута.',
        zh: '现在还能搜到各个页面、频段、甲板保卫战卡牌、深渊秘境、成就、任务和引导。点击结果会直接打开对应条目，即使它原本是折叠的。'
      },
      {
        vi: 'Trang của nhân vật và Vết Triều chưa có chỉ số nay hiện hồ sơ hoặc hiệu ứng ngay cạnh hình.',
        en: 'Characters and Tidemarks without stats yet now show their profile or effect right beside the picture.',
        ja: 'ステータスがまだないキャラクターと汐痕のページでは、プロフィールや効果を画像の横に表示します。',
        ru: 'У персонажей и Следов прилива, для которых ещё нет характеристик, рядом с изображением теперь показан профиль или эффект.',
        zh: '尚无属性数据的角色与汐痕，现在会在立绘旁显示档案或效果。'
      },
      {
        vi: 'Trên máy tính, chương đang mở ở trang Cốt truyện trải hết chiều ngang. Bảng cấp người chơi chia theo từng 20 cấp. Nhật ký này gom theo ngày.',
        en: 'On computers, the open chapter of the Story page uses the full width. The player level table goes 20 levels at a time. This devlog is sorted by day.',
        ja: 'パソコンでは、ストーリーで開いた章の一覧が横幅いっぱいに広がります。プレイヤーレベルの表は20レベルずつ、この開発日誌は日ごとにまとまりました。',
        ru: 'На компьютере открытая глава на странице сюжета занимает всю ширину. Таблица уровней игрока разбита по 20 уровней, а записи этого дневника — по дням.',
        zh: '在电脑上，剧情页打开的章节会占满整行。玩家等级表按每 20 级分段，本日志则按日期归组。'
      }
    ]
  },
  {
    id: 'equipment-descriptions',
    date: '2026-12-29',
    title: {
      vi: 'Mô tả của từng món trang bị',
      en: 'A description for every equipment piece',
      ja: '装備ごとの説明文',
      ru: 'Описание каждого предмета снаряжения',
      zh: '每件装备的描述'
    },
    points: [
      {
        vi: 'Trang của ba bộ trang bị nay có mô tả của cả 18 món như trong game, bằng năm ngôn ngữ. Kết quả tìm kiếm cũng trích một đoạn của mô tả.',
        en: 'The pages of the three equipment sets now show the in-game description of all 18 pieces, in five languages. Search results quote it, too.',
        ja: '3つの装備セットのページに、ゲーム内にある18点すべての説明文を5言語で載せました。検索結果にもその一部が表示されます。',
        ru: 'На страницах трёх комплектов снаряжения теперь есть игровые описания всех 18 предметов на пяти языках. Их цитируют и результаты поиска.',
        zh: '三套装备的页面现在列出全部 18 件装备的游戏内描述，共五种语言。搜索结果也会引用其中一段。'
      },
      {
        vi: 'Bộ trang bị "Thần Nhật" nay mang tên dễ hiểu hơn: "Nắng Mai".',
        en: 'In Vietnamese, the Morningsun set is now called "Nắng Mai" (morning sun) in place of the Sino-Vietnamese "Thần Nhật".',
        ja: 'ベトナム語では、朝陽セットの名前を漢越語の「Thần Nhật」から分かりやすい「Nắng Mai」（朝の日差し）に改めました。',
        ru: 'По-вьетнамски комплект «Утреннее солнце» теперь называется «Nắng Mai» вместо китайско-вьетнамского «Thần Nhật».',
        zh: '越南语中，晨日套装的名称由汉越词“Thần Nhật”改为更易懂的“Nắng Mai”（晨光）。'
      }
    ]
  },
  {
    id: 'less-repetition',
    date: '2026-12-29',
    title: {
      vi: 'Giao diện gọn hơn, bớt lặp lại',
      en: 'A tidier site with less repetition',
      ja: '重複を減らして画面をすっきり整理',
      ru: 'Меньше повторов, проще интерфейс',
      zh: '界面更简洁，减少重复内容'
    },
    points: [
      {
        vi: 'Thanh trượt cấp gọn lại trong một hàng, không còn khung bao quanh. Phần Hệ số chính và Hệ số phụ của kỹ năng đã bỏ, vì con số trong mô tả đã đổi theo cấp.',
        en: 'Level sliders now take a single line and have no frame. The main and secondary multipliers of skills are gone, as the numbers in the descriptions follow the level.',
        ja: 'レベルのスライダーを枠のない1行にまとめました。説明文の数値がレベルに合わせて変わるため、スキルの主倍率と副倍率の表示はなくしました。',
        ru: 'Ползунки уровня теперь занимают одну строку и не заключены в рамку. Основной и дополнительный множители навыков убраны: числа в описаниях сами меняются с уровнем.',
        zh: '等级滑块精简为一行，并去掉了外框。由于描述中的数值已随等级变化，不再显示技能的主倍率与次倍率。'
      },
      {
        vi: 'Những thông tin bị ghi hai lần nay chỉ còn một: tên mục trên đầu trang, đường dẫn ở trang chi tiết, ô tìm kiếm ở trang chủ, số bậc trên các mảnh Tái Cấu Trúc và cấp Độ Thân Thiết trên từng thẻ truyện.',
        en: 'What used to be written twice now stands once: the section name at the top of a page, the path on detail pages, the search box on the home page, the tier on the Reconstruction shards and the Affinity level on each story card.',
        ja: '二重に表示していたものを1か所にまとめました。ページ上部の分類名、詳細ページのパンくず、ホームの検索欄、再構築の破片の段階、ストーリーごとの好感度レベルが対象です。',
        ru: 'То, что было написано дважды, теперь указано один раз: название раздела вверху страницы, путь на страницах с подробностями, строка поиска на главной, ступень на осколках реконструкции и уровень привязанности на карточках историй.',
        zh: '原本重复出现的信息现在只保留一处：页面顶部的分区名称、详情页的路径、首页的搜索框、重构碎片上的层数，以及每张剧情卡片上的好感度等级。'
      },
      {
        vi: 'Trang Liên Lạc gấp luật nguyên văn của từng kênh vào mục "Luật đầy đủ", vì tỷ lệ và bảo hiểm đã hiện sẵn bên trên.',
        en: 'The Recruitment page folds the original rules of each banner into "Full rules", as the rates and pity are already shown.',
        ja: 'スカウトページでは、確率と天井がすでに表示されているため、各スカウトの原文ルールを「ルールの全文」に折りたたみました。',
        ru: 'На странице вербовки исходные правила каждого баннера свёрнуты в пункт «Полные правила»: шансы и гарант и так показаны.',
        zh: '招募页面将各频段的规则原文收进“完整规则”，因为概率与保底已经直接列出。'
      }
    ]
  },
  {
    id: 'skill-levels',
    date: '2026-12-29',
    title: {
      vi: 'Mô tả kỹ năng hiện đúng con số của từng cấp',
      en: 'Skill descriptions now show the numbers of each level',
      ja: 'スキルの説明文がレベルごとの数値に対応',
      ru: 'Описания навыков показывают числа каждого уровня',
      zh: '技能描述现可显示各等级的数值'
    },
    points: [
      {
        vi: 'Kéo thanh Cấp Kỹ Năng ở trang nhân vật, các con số trong mô tả Tấn Công Thường và Kỹ Năng sẽ đổi theo cấp 1–6. Số in đậm là số tăng theo cấp; số còn lại giữ nguyên ở mọi cấp.',
        en: 'Move the Skill Level slider on a character page and the numbers in the descriptions of the Normal Attack and the Skill follow, from level 1 to 6. Bold numbers grow with the level; the others are the same at every level.',
        ja: 'キャラクターページの「スキルレベル」のスライダーを動かすと、通常攻撃とスキルの説明文の数値がLv.1～6に合わせて変わります。太字の数値はレベルで上がるもの、それ以外はどのレベルでも同じです。',
        ru: 'Передвиньте ползунок «Уровень навыка» на странице персонажа, и числа в описаниях обычной атаки и навыка изменятся: от 1 до 6 уровня. Жирным выделены числа, которые растут с уровнем, остальные одинаковы на всех уровнях.',
        zh: '在角色页面拖动“技能等级”滑块，普通攻击与技能描述中的数值会随 1–6 级变化。加粗的数值会随等级提升，其余数值在各等级均相同。'
      },
      {
        vi: 'Trang So sánh nhân vật cũng vậy: chọn cấp kỹ năng, mô tả của mọi nhân vật đổi theo.',
        en: 'The character comparison does the same: choose a skill level and the descriptions of all characters follow.',
        ja: 'キャラクター比較のページも同様です。スキルレベルを選ぶと、すべてのキャラクターの説明文に反映されます。',
        ru: 'Так же работает сравнение персонажей: выберите уровень навыка, и описания всех персонажей изменятся.',
        zh: '角色对比页面同样如此：选择技能等级后，所有角色的描述会一并更新。'
      },
      {
        vi: 'Thanh mục dài hơn màn hình nay mờ dần ở mép còn mục và có nút để cuộn bằng chuột.',
        en: 'A bar of sections that is wider than the screen now fades where it goes on, with a button to move it by mouse.',
        ja: '画面に収まらない項目バーは、続きのある側が薄くなり、マウスで動かせるボタンが付きました。',
        ru: 'Панель разделов, которая не помещается на экране, теперь плавно исчезает у края, за которым есть продолжение, и прокручивается кнопкой с помощью мыши.',
        zh: '超出屏幕宽度的分区栏，现在会在仍有内容的一侧渐隐，并可用鼠标点击按钮滚动。'
      }
    ],
    link: { href: '/characters/5001', label: { vi: 'Xem kỹ năng của Zero', en: 'See the skills of Zero', ja: 'ゼロのスキルを見る', ru: 'Смотреть навыки Зеро', zh: '查看零的技能' } }
  },
  {
    id: 'new-banners-first',
    date: '2026-12-29',
    title: {
      vi: 'Banner mới lên đầu trang Liên Lạc',
      en: 'The new banners now lead the Recruitment page',
      ja: '新しいスカウトをスカウトページの先頭に配置',
      ru: 'Новые баннеры теперь в начале страницы вербовки',
      zh: '新频段移至招募页面最前'
    },
    points: [
      {
        vi: 'Năm kênh mới thay chỗ các kênh cũ. Bốn kênh cũ gộp vào một phần riêng tên là "Banner đợt test 2", ngay bên dưới.',
        en: 'The five new banners take the place of the old ones. The four old banners now share a section of their own, "Test 2 banners", right below.',
        ja: '新しい5つのスカウトが、これまでのスカウトに代わって先頭に並びます。以前の4つは、すぐ下の「第2回テストのスカウト」にまとめました。',
        ru: 'Пять новых баннеров заняли место старых. Четыре прежних собраны в отдельный раздел «Баннеры второго теста» сразу под ними.',
        zh: '五个新频段取代了旧频段的位置；原来的四个频段合并为紧随其后的“二测频段”部分。'
      },
      {
        vi: 'Phần Quay thử có thêm cả năm kênh mới. Các kênh dùng chung bảo hiểm cũng đếm chung số lượt như trong luật.',
        en: 'The pull simulator now has all five new banners. Banners that share their pity count their pulls together, as the rules say.',
        ja: 'スカウトシミュレーターに新しい5つのスカウトを追加しました。天井を共有するスカウトは、ルールどおり回数もまとめて数えます。',
        ru: 'В симуляторе вербовки появились все пять новых баннеров. Баннеры с общим гарантом считают попытки вместе, как и сказано в правилах.',
        zh: '“模拟招募”新增全部五个新频段；共用保底的频段会按规则合并计算抽数。'
      },
      {
        vi: 'Phần "Kênh giới hạn" giải thích điểm đổi chung: cách tích, cách dùng và điểm thừa sẽ ra sao. Game mới có luật, chưa có kênh nào thuộc loại này.',
        en: 'The "Limited banners" section explains the shared exchange points: how to earn them, how to spend them and what happens to those left over. So far the game has only the rules, and no such banner.',
        ja: '「限定スカウト」の項目で、共通交換ポイントのため方、使い道、余ったポイントの扱いを説明しています。今のところゲームにあるのはルールだけで、該当するスカウトはまだありません。',
        ru: 'Раздел «Лимитированные баннеры» объясняет общие очки обмена: как их копить, на что тратить и что станет с остатком. Пока в игре есть только правила, а самих баннеров нет.',
        zh: '“限定频段”部分说明了共用的兑换点数：如何累计、如何使用，以及剩余点数的处理方式。目前游戏中只有规则，尚无此类频段。'
      },
      {
        vi: 'Rà lại bản dịch cả năm ngôn ngữ và sửa những chỗ sai, như câu nói trên Vết Triều Suy Tư Sâu Sắc của Joshua.',
        en: 'The translations in all five languages were checked again and mistakes corrected, such as the line on Joshua\'s Tidemark Deep in Thought.',
        ja: '5言語すべての翻訳を見直し、ジョシュアの汐痕「深い思考」のセリフなど、誤りを修正しました。',
        ru: 'Мы заново проверили переводы на всех пяти языках и исправили ошибки, например в реплике на следе прилива Джошуа «Глубокие раздумья».',
        zh: '重新检查了五种语言的译文并修正错误，例如约书亚的汐痕“深度思考”上的台词。'
      }
    ],
    link: { href: '/gacha', label: { vi: 'Mở trang Liên Lạc', en: 'Open Recruitment', ja: 'スカウトページを開く', ru: 'Открыть вербовку', zh: '打开招募页面' } }
  },
  {
    id: 'banners-top-up',
    date: '2026-12-29',
    title: {
      vi: 'Năm Kênh Liên Lạc mới, thẻ tháng và gói quà',
      en: 'Five new banners, the month card and gift packs',
      ja: '新しいスカウト5種、月間パス、パックの情報を追加',
      ru: 'Пять новых баннеров, месячная карта и наборы',
      zh: '新增五个频段、月卡与礼包信息'
    },
    points: [
      {
        vi: 'Trang Liên Lạc có thêm năm kênh game đã viết luật nhưng chưa rõ ngày mở, trong đó có kênh UP Luo Wuyuan và Mikololo. Mỗi kênh có tỷ lệ, bảo hiểm, UP và danh sách đầy đủ; máy tính xác suất cũng có năm kênh này.',
        en: 'The Recruitment page has five more banners whose rules are written but whose opening dates are unknown, among them the UP banners of Luo Wuyuan and Mikololo. Each shows its rates, pity, UP and full pool, and the probability calculator covers them too.',
        ja: 'スカウトのページに、ルールは書かれているものの開始日がわからない5つのスカウトを追加しました。洛无愿とミコロロのピックアップも含まれます。確率、天井、ピックアップ、対象一覧を掲載し、「スカウト確率の計算」でも選べます。',
        ru: 'На странице «Вербовка» появились ещё пять баннеров: их правила в игре уже написаны, но даты начала неизвестны. Среди них UP-баннеры Ло Уюаня и Микололо. Для каждого указаны шансы, гарант, UP и полный набор, а калькулятор вероятности тоже их учитывает.',
        zh: '招募页面新增五个规则已写好但开放时间未知的频段，包括洛无愿和米可洛洛的 UP 频段。每个频段都列出概率、保底、UP 与完整名单，“抽卡概率计算”也已支持。'
      },
      {
        vi: 'Trang Nạp nay có quyền lợi của thẻ tháng, luật của Nhật Ký Hành Trình, quà nạp lần đầu, 18 gói quà cùng quy định về nạp tích lũy và hoàn tiền. Game chưa ghi giá của thẻ và gói quà.',
        en: 'The Top-Up page now has the benefits of the month card, the rules of the Voyage Journal, the first top-up gift, 18 gift packs, and the rules for cumulative top-ups and rebates. The game does not state the prices of the cards and packs yet.',
        ja: 'チャージのページに、月間パスの特典、航海の手記のルール、初回チャージのお礼、パック18種、累計チャージと還元の規則を掲載しました。パスとパックの価格は、まだゲームのデータにありません。',
        ru: 'На странице пополнения теперь есть преимущества месячной карты, правила «Записок о плавании», подарок за первое пополнение, 18 наборов, а также правила накопительных пополнений и возврата. Цен карт и наборов в игре пока нет.',
        zh: '充值页面新增月卡权益、航行手记规则、首充谢礼、18 个礼包，以及累充与返还规则。游戏中尚无月卡和礼包的价格。'
      }
    ],
    link: { href: '/gacha', label: { vi: 'Xem các kênh mới', en: 'See the new banners', ja: '新しいスカウトを見る', ru: 'Смотреть новые баннеры', zh: '查看新频段' } }
  },
  {
    id: 'text-characters',
    date: '2026-12-29',
    title: {
      vi: 'Luo Wuyuan, F. và ba Vết Triều vào danh sách chính',
      en: 'Luo Wuyuan, F. and three Tidemarks join the main lists',
      ja: '洛无愿、F.、汐痕3枚を通常の一覧に追加',
      ru: 'Ло Уюань, F. и три следа прилива теперь в основных списках',
      zh: '洛无愿、F. 与三张汐痕加入主列表'
    },
    points: [
      {
        vi: 'Luo Wuyuan và F. nay có trang như mọi nhân vật khác: cây Thiên Phú, các mảnh Tái Cấu Trúc, hồ sơ và giọng lồng. Game chưa có chỉ số theo cấp, vai trò và vị trí của hai nhân vật này nên các mục đó còn trống.',
        en: 'Luo Wuyuan and F. now have the same page as every other character: talent tree, shards of the Reconstruction, profile and voice actor. The game has no level stats, role or position for the two yet, so those stay empty.',
        ja: '洛无愿とF.のページが、ほかのキャラクターと同じ形式になりました。天賦ツリー、再構築のガラス片、プロフィール、声優を確認できます。レベル別ステータス、役割、配置はまだゲームのデータにないため、空欄です。',
        ru: 'Страницы Ло Уюаня и F. теперь такие же, как у остальных персонажей: древо талантов, осколки реконструкции, профиль и актёр озвучки. Параметров по уровням, роли и позиции для них в игре пока нет, поэтому эти поля пусты.',
        zh: '洛无愿和 F. 的页面现在与其他角色相同：天赋树、重构碎片、档案与配音。游戏中还没有两人的等级属性、定位和站位，因此这些内容暂缺。'
      },
      {
        vi: 'Ba Vết Triều 5★ của Coviello, Mikololo và Luo Wuyuan có trang riêng với hiệu ứng ở từng bậc. Game chưa viết câu chuyện của ba Vết Triều này.',
        en: 'The three 5★ Tidemarks of Coviello, Mikololo and Luo Wuyuan have their own pages, with the effect at each tier. The game has no story for them yet.',
        ja: 'コヴィエロ、ミコロロ、洛无愿の★5汐痕3枚に、段階ごとの効果を載せた個別ページができました。ストーリーはまだゲームのデータにありません。',
        ru: 'У трёх следов прилива 5★ — Ковьелло, Микололо и Ло Уюаня — появились свои страницы с эффектом на каждой ступени. Историй для них в игре пока нет.',
        zh: '科维耶洛、米可洛洛和洛无愿的三张 5★ 汐痕有了独立页面，可查看各阶效果。游戏中尚无这三张汐痕的故事。'
      },
      {
        vi: 'Đã bổ sung hình cho 13 đột phá của Viễn Chinh Phòng Thủ Tháp và 12 vật phẩm, trong đó có Tinh Thể Đỏ và Chìa Khóa Hằng Quang.',
        en: 'Pictures were added for 13 breakthroughs of the Tower Defense Expedition and for 12 items, among them Scarlet Crystal and the Everlight Key.',
        ja: 'タワーディフェンス遠征の突破13種と、赤晶や恒光の鍵などアイテム12種に画像を追加しました。',
        ru: 'Добавлены изображения 13 прорывов режима «Экспедиция: башенная оборона» и 12 предметов, среди них алый кристалл и ключ неугасимого света.',
        zh: '补充了塔防远征 13 项突破和 12 种道具的图片，包括赤晶和恒光密钥。'
      }
    ],
    link: { href: '/characters', label: { vi: 'Xem danh sách nhân vật', en: 'See the characters', ja: 'キャラクター一覧を見る', ru: 'Смотреть персонажей', zh: '查看角色' } }
  },
  {
    id: 'game-data-december',
    date: '2026-12-29',
    title: {
      vi: 'Dữ liệu mới của game, từ đợt quái đến Mini-Game',
      en: 'New game data, from enemy waves to mini-games',
      ja: 'ゲームの新データを反映：敵のウェーブからミニゲームまで',
      ru: 'Новые данные игры: от волн врагов до мини-игр',
      zh: '更新游戏数据：从敌人波次到小游戏'
    },
    points: [
      {
        vi: 'Màn chơi cho biết mỗi đợt có những kẻ địch nào và bao nhiêu, cả ở lộ trình Vực Thẳm thường trực. Phó bản tài nguyên đang mở nay có tên trùm.',
        en: 'Stages tell which enemies each wave brings and how many, also on the permanent Abyss route. The open resource dungeons now name their bosses.',
        ja: 'ステージごとに、各ウェーブに登場する敵と数を掲載しました。深淵の常設ルートも対象です。開放中の資源ダンジョンにはボスの名前も載せています。',
        ru: 'На страницах этапов указано, какие враги и в каком количестве приходят с каждой волной, в том числе на постоянном маршруте Бездны. У открытых ресурсных подземелий теперь названы боссы.',
        zh: '关卡页面列出每一波出现的敌人及数量，深渊常驻路线也有。已开放的资源副本现在会显示首领。'
      },
      {
        vi: 'Lựa chọn trong cốt truyện nay hiện lời đáp riêng của từng phương án, và chỗ các nhánh gặp lại nhau.',
        en: 'Choices in the story now show the answers to each option, and where the branches meet again.',
        ja: 'ストーリーの選択肢ごとに、それぞれの返答と、分岐が合流する場所がわかるようになりました。',
        ru: 'В сюжете для каждого варианта выбора показаны свои ответы и место, где ветви снова сходятся.',
        zh: '剧情中的每个选项现在都会显示各自的回应，以及分支重新汇合的位置。'
      },
      {
        vi: 'Có trang Mini-Game mới. Thẻ Bài Boong Tàu, Viễn Chinh Phòng Thủ Tháp và Bí Cảnh Vực Thẳm theo luật hiện tại của game; Vực Thẳm có thêm danh sách 103 cường hóa.',
        en: 'There is a new page for the mini-games. Deck Defense, the Tower Defense Expedition and the Abyss follow the current rules of the game, and the Abyss lists its 103 upgrades.',
        ja: 'ミニゲームのページを追加しました。甲板防衛戦、タワーディフェンス遠征、深淵秘境は現在のルールに合わせて更新し、深淵秘境には103種類の強化の一覧も加わりました。',
        ru: 'Появилась страница мини-игр. «Оборона палубы», «Экспедиция: башенная оборона» и Бездна приведены к нынешним правилам игры, а для Бездны есть список из 103 усилений.',
        zh: '新增小游戏页面。甲板保卫战、塔防远征和深渊秘境已更新为游戏当前的规则，深渊秘境还列出了 103 项强化。'
      }
    ],
    link: { href: '/stages', label: { vi: 'Xem màn chơi', en: 'See the stages', ja: 'ステージを見る', ru: 'Смотреть этапы', zh: '查看关卡' } }
  },
  {
    id: 'character-screen',
    date: '2026-12-27',
    title: {
      vi: 'Trang nhân vật theo giao diện của game',
      en: 'Character pages styled after the game',
      ja: 'キャラクターページがゲーム画面のデザインに',
      ru: 'Страницы персонажей в стиле игры',
      zh: '角色页面采用游戏界面的风格'
    },
    points: [
      {
        vi: 'Kỹ Năng và Thiên Phú nay là một cây như trong game: Tấn Công Thường, Kỹ Năng, 2 Thiên Phú Lớn và 10 Thiên Phú Nhỏ. Bấm vào một nút để xem chi tiết.',
        en: 'Skills and Talents are now one tree, as in the game: Normal Attack, Skill, 2 Major Talents and 10 Minor Talents. Select a node to see its details.',
        ja: 'スキルと天賦が、ゲームと同じ1つのツリーになりました。通常攻撃、スキル、大天賦2つ、小天賦10個が並び、選ぶと詳細が表示されます。',
        ru: 'Навыки и таланты теперь собраны в одно древо, как в игре: обычная атака, навык, 2 больших и 10 малых талантов. Нажмите на узел, чтобы увидеть подробности.',
        zh: '技能与天赋现在合为一棵天赋树，与游戏中一样：普通攻击、技能、2 个大天赋和 10 个小天赋。点击节点即可查看详情。'
      },
      {
        vi: 'Tuyệt Kỹ và 5 bậc Tái Cấu Trúc nay là 6 mảnh kính ghép từ tranh của nhân vật. Bấm vào một mảnh để xem Tuyệt Kỹ ở bậc đó.',
        en: 'The Ultimate and the 5 tiers of Reconstruction are now 6 shards of glass made from the character\'s art. Select a shard to see the Ultimate at that tier.',
        ja: '必殺技と再構築の5段階が、キャラクターのイラストを映した6枚のガラス片になりました。選ぶと、その段階の必殺技が表示されます。',
        ru: 'Сверхспособность и 5 ступеней реконструкции теперь показаны как 6 осколков стекла с изображением персонажа. Нажмите на осколок, чтобы увидеть сверхспособность на этой ступени.',
        zh: '大招与 5 层重构现在以 6 块映出角色立绘的玻璃碎片呈现。点击碎片即可查看该层的大招。'
      },
      {
        vi: 'Có dải avatar để đổi nhân vật mà vẫn ở đúng mục đang xem: bên trái trang trên máy tính, trong nút tròn ở góc dưới trên điện thoại.',
        en: 'A strip of portraits switches between characters and keeps you in the section you are reading: on the left on computers, behind the round button at the bottom on phones.',
        ja: '見ている項目のままキャラクターを切り替えられるアイコンの列を追加しました。パソコンでは左側、スマートフォンでは下の丸いボタンから開けます。',
        ru: 'Появилась лента портретов: она переключает персонажей и оставляет вас в том же разделе. На компьютере она слева, на телефоне открывается круглой кнопкой внизу.',
        zh: '新增头像栏，切换角色时会停留在正在查看的部分：电脑上位于左侧，手机上点击下方的圆形按钮打开。'
      }
    ]
  },
  {
    id: 'link-language',
    date: '2026-12-25',
    title: {
      vi: 'Link chia sẻ giữ đúng ngôn ngữ',
      en: 'Shared links keep their language',
      ja: '共有リンクが言語を引き継ぐように',
      ru: 'Ссылки сохраняют язык',
      zh: '分享链接会保留语言'
    },
    points: [
      {
        vi: 'Địa chỉ trang nay có mã ngôn ngữ, ví dụ "?lang=vi". Người nhận link sẽ thấy trang bằng đúng ngôn ngữ của người gửi.',
        en: 'The address of a page now names its language, for example "?lang=en". Whoever gets the link sees the page in the language of the sender.',
        ja: 'ページのアドレスに「?lang=ja」のような言語コードが付くようになりました。リンクを受け取った方にも、送った方と同じ言語で表示されます。',
        ru: 'В адресе страницы теперь указан язык, например «?lang=ru». Получатель ссылки увидит страницу на языке отправителя.',
        zh: '页面地址现在带有语言代码，例如「?lang=zh」。收到链接的人会看到与分享者相同的语言。'
      },
      {
        vi: 'Ảnh hiện kèm khi gửi link được làm mới theo giao diện hiện tại, mỗi ngôn ngữ một ảnh.',
        en: 'The picture shown with a shared link has a new design in the current style of the site, one for each language.',
        ja: 'リンクを共有したときに表示される画像も、現在のサイトに合わせた新しいデザインになりました。言語ごとに用意しています。',
        ru: 'Картинка, которая появляется вместе со ссылкой, нарисована заново в нынешнем стиле сайта: своя для каждого языка.',
        zh: '分享链接时显示的预览图也按网站现在的风格重新制作，每种语言各有一张。'
      }
    ]
  },
  {
    id: 'announcement-again',
    date: '2026-12-25',
    title: {
      vi: 'Xem lại pop-up của từng thông báo',
      en: 'Open the pop-up of an announcement again',
      ja: 'お知らせのポップアップをもう一度表示',
      ru: 'Окно объявления можно открыть снова',
      zh: '可以重新查看公告弹窗'
    },
    points: [
      {
        vi: 'Ở trang Thông báo, mỗi thông báo có nút "Xem lại pop-up" để mở lại cửa sổ đã hiện lúc đầu.',
        en: 'On the Announcements page, every announcement has a "Show pop-up again" button that opens the window it first came in.',
        ja: '「お知らせ」ページの各お知らせに「ポップアップをもう一度見る」ボタンを追加しました。最初に表示されたウィンドウをいつでも開けます。',
        ru: 'На странице «Объявления» у каждого объявления есть кнопка «Показать окно снова»: она открывает то самое окно, которое появлялось вначале.',
        zh: '在「公告」页面，每条公告都有「重看弹窗」按钮，可以再次打开最初出现的窗口。'
      },
      {
        vi: 'Pop-up Giáng Sinh có tuyết rơi, dây đèn và hộp quà tự mở. Nếu thiết bị của bạn đang giảm chuyển động, các hình này đứng yên.',
        en: 'The Christmas pop-up has falling snow, a string of lights and a gift that opens by itself. If your device is set to reduce motion, they stand still.',
        ja: 'クリスマスのポップアップでは、雪が降り、電飾が光り、プレゼントの箱がひとりでに開きます。端末で視差効果などの動きを減らす設定にしている場合は、静止した絵で表示されます。',
        ru: 'В рождественском окне идёт снег, горит гирлянда и сам собой открывается подарок. Если на устройстве включено уменьшение движения, картинка остаётся неподвижной.',
        zh: '圣诞弹窗里有飘落的雪、闪烁的彩灯和自动打开的礼物盒。如果您的设备开启了减少动态效果，画面会保持静止。'
      }
    ]
  },
  {
    id: 'russian',
    date: '2026-12-25',
    title: {
      vi: 'Trang có thêm tiếng Nga',
      en: 'The site speaks Russian',
      ja: 'ロシア語に対応しました',
      ru: 'Сайт заговорил по-русски',
      zh: '新增俄语'
    },
    points: [
      {
        vi: 'Chọn tiếng Nga trong Cài Đặt: toàn bộ giao diện, dữ liệu, cốt truyện, tin nhắn và lời thoại chuyển sang tiếng Nga.',
        en: 'Choose Russian in Settings, and the interface, the data, the story, the messages and the texts of the voice lines are all in Russian.',
        ja: '「設定」で「Русский」を選ぶと、画面の表示、データ、ストーリー、メッセージ、ボイスのテキストがすべてロシア語になります。',
        ru: 'Выберите русский в настройках, и на нём будет всё: интерфейс, данные, сюжет, сообщения и тексты реплик.',
        zh: '在「设置」中选择「Русский」，界面、数据、剧情、消息和语音文本都会以俄语显示。'
      },
      {
        vi: 'Dữ liệu game chưa có tiếng Nga, nên phần này do trang tự dịch từ tiếng Trung. Tên riêng và thuật ngữ có thể khác bản chính thức sau này; nếu thấy chỗ sai, hãy báo cho chúng tôi.',
        en: 'The game data has no Russian yet, so this translation is our own, made from the Chinese. Names and terms may differ from an official one later; if you find a mistake, please tell us.',
        ja: 'ゲームのデータにはまだロシア語がないため、この翻訳は中国語版をもとに当サイトが独自に作成したものです。固有名詞や用語は、今後の公式の表記と異なる場合があります。誤りを見つけた際は、ぜひお知らせください。',
        ru: 'Русского в данных игры пока нет, поэтому этот перевод сделан нами с китайского. Имена и термины могут отличаться от будущих официальных. Если найдёте ошибку, сообщите нам.',
        zh: '游戏数据目前没有俄语，因此这些译文由本站依据中文自行翻译。名称和术语可能与日后的官方译法不同；如发现错误，欢迎告诉我们。'
      },
      {
        vi: 'Trên điện thoại, nút nhảy mục hiện đủ những tên mục dài, thành hai dòng.',
        en: 'On phones, the button that jumps between sections shows long section names in full, on two lines.',
        ja: 'スマートフォンのセクション切り替えボタンで、長い見出しも2行で表示されるようになりました。',
        ru: 'На телефоне кнопка перехода по разделам показывает длинные названия целиком, в две строки.',
        zh: '在手机上，分区跳转按钮会以两行完整显示较长的分区名称。'
      }
    ]
  },
  {
    id: 'language-wheel',
    date: '2026-12-25',
    title: {
      vi: 'Chọn ngôn ngữ bằng danh sách cuộn',
      en: 'Languages on a scrolling list',
      ja: '言語をスクロールで選択',
      ru: 'Язык выбирается прокруткой',
      zh: '滚动选择语言'
    },
    points: [
      {
        vi: 'Trong Cài Đặt, cuộn hoặc chọn một ngôn ngữ rồi bấm "Xác nhận" ở bên cạnh. Trang chỉ đổi ngôn ngữ sau khi bạn xác nhận.',
        en: 'In Settings, scroll to a language or select it, then press "Confirm" beside the list. The site changes only once you confirm.',
        ja: '「設定」で言語をスクロールまたはタップして選び、横の「決定」を押してください。決定するまで表示言語は変わりません。',
        ru: 'В настройках прокрутите список до нужного языка или нажмите на него, а затем на кнопку «Применить» рядом. Язык сайта сменится только после подтверждения.',
        zh: '在「设置」中滚动或点选语言，再按旁边的「确认」。确认后网站才会切换语言。'
      }
    ]
  },
  {
    id: 'announcement-window',
    date: '2026-12-25',
    title: {
      vi: 'Thông báo mới hiện thành cửa sổ',
      en: 'New announcements open in a window',
      ja: '新しいお知らせをポップアップで表示',
      ru: 'Новые объявления открываются в окне',
      zh: '新公告以弹窗显示'
    },
    points: [
      {
        vi: 'Thông báo mới nhất hiện một lần trên trang đầu tiên bạn mở. Trên điện thoại, nội dung dài được rút gọn; chọn "Xem thêm" để đọc hết.',
        en: 'The newest announcement opens once, over the first page you visit. On a phone a long text is shortened; choose "Show more" to read all of it.',
        ja: '最新のお知らせが、最初に開いたページの上に一度だけ表示されます。スマホでは長い文章が省略され、「もっと見る」を選ぶと全文を読めます。',
        ru: 'Последнее объявление показывается один раз, поверх первой открытой страницы. На телефоне длинный текст сокращён; нажмите «Показать ещё», чтобы прочитать его целиком.',
        zh: '最新公告会在你打开的第一个页面上弹出一次。手机上较长的内容会折叠，点击「展开」即可阅读全文。'
      },
      {
        vi: 'Muốn đọc lại, bạn mở trang Thông báo. Trình duyệt ghi nhớ thông báo đã hiện, nên nếu bạn đổi thiết bị hoặc xóa dữ liệu trình duyệt, thông báo sẽ hiện lại.',
        en: 'To read it again, open the announcements page. The browser remembers what it has shown, so the announcement opens again on another device or after you clear the browser data.',
        ja: 'もう一度読みたいときは、お知らせページを開いてください。表示済みかどうかはブラウザに保存されるため、別の端末で開いた場合や、ブラウザのデータを削除した場合は、もう一度表示されます。',
        ru: 'Перечитать его можно на странице объявлений. Браузер запоминает, что уже показывал, поэтому на другом устройстве или после очистки данных браузера объявление появится снова.',
        zh: '想再次阅读时，请打开公告页面。浏览器会记住已显示的公告，更换设备或清除浏览器数据后会再次弹出。'
      }
    ],
    link: { href: '/announcements', label: { vi: 'Xem thông báo', en: 'See the announcements', ja: 'お知らせを見る', ru: 'Смотреть объявления', zh: '查看公告' } }
  },
  {
    id: 'japanese-combat-wording',
    date: '2026-12-24',
    title: {
      vi: 'Mô tả chiến đấu tiếng Nhật dùng chung một cách viết',
      en: 'Japanese combat descriptions now share one wording',
      ja: '日本語の戦闘に関する説明文の書き方を統一',
      ru: 'Единые формулировки боевых описаний на японском',
      zh: '统一日语战斗说明的写法'
    },
    points: [
      {
        vi: 'Trong bản tiếng Nhật, cùng một hiệu ứng nay được viết giống nhau ở Kỹ Năng, Thiên Phú, Vết Triều, kẻ địch và hiệu ứng: thời gian kéo dài, sát thương gây ra và phải chịu, hồi HP, Khiên, số tầng, mục tiêu.',
        en: 'In Japanese, the same effect now has the same words in Skills, Talents, Tidemarks, enemies and buffs: duration, damage dealt and taken, healing, Shield, stacks and targets.',
        ja: 'スキル、天賦、汐痕、敵、バフの説明で、同じ効果は同じ言い方になりました。持続時間、与ダメージと被ダメージ、HPの回復、シールド、層数、対象の書き方をそろえています。',
        ru: 'В японской версии одинаковые эффекты теперь описаны одинаковыми словами в навыках, талантах, следах прилива, у врагов и в эффектах: длительность, наносимый и получаемый урон, лечение, щит, заряды и цели.',
        zh: '日语版的技能、天赋、汐痕、敌人和增益说明中，相同的效果现在使用相同的写法，包括持续时间、造成与受到的伤害、生命恢复、护盾、层数和目标。'
      },
      {
        vi: 'Chỉ câu chữ thay đổi, số liệu giữ nguyên.',
        en: 'Only the wording changed; the numbers are the same.',
        ja: '変わったのは文章だけで、数値はそのままです。',
        ru: 'Изменились только слова, числа остались прежними.',
        zh: '只调整了文字，数值没有变化。'
      }
    ],
    link: {
      href: '/characters',
      label: { vi: 'Xem nhân vật', en: 'See the characters', ja: 'キャラクターを見る', ru: 'Смотреть персонажей', zh: '查看角色' }
    }
  },
  {
    id: 'piece-energy-and-metal-picture',
    date: '2026-12-24',
    title: {
      vi: 'Sửa năng lượng của Piece trong luật Thẻ Bài Boong Tàu và ảnh của Kim loại',
      en: 'Corrected: the energy of Piece in the Deck Defense rules, the picture of Metal',
      ja: '甲板防衛戦のルールにあるピースのエネルギーと、「金属」の画像を修正',
      ru: 'Исправлено: энергия Писа в правилах «Обороны палубы» и изображение металла',
      zh: '修正甲板保卫战规则中皮皮的舰能与“金属”的图片'
    },
    points: [
      {
        vi: 'Luật chơi nay ghi Piece cho thêm 50 Năng lượng tàu mỗi 9 giây, 100 trong Giai đoạn cuối, đúng với số liệu thẻ hiện tại của game. Số cũ là 55 và 110.',
        en: 'The rules now say that Piece adds 50 Ship Energy every 9s and 100 in the Final Phase, as the card does in the current game data. The old numbers were 55 and 110.',
        ja: 'ルールの説明を、現在のゲームデータに合わせて「ピースは9秒ごとに艦エネルギー+50、最終局面では+100」に直しました。以前の数値は55と110でした。',
        ru: 'Теперь в правилах сказано, что Пис даёт 50 корабельной энергии каждые 9 сек. и 100 в финальной фазе, как и карта в текущих данных игры. Раньше стояло 55 и 110.',
        zh: '规则现在写明皮皮每 9 秒额外提供 50 舰能，终极时刻为 100，与游戏当前的卡牌数据一致。旧数值为 55 和 110。'
      },
      {
        vi: 'Vật phẩm Kim loại không còn hiện một tấm ghép nhiều icon. Dữ liệu chưa có ảnh riêng của vật phẩm này.',
        en: 'The item Metal no longer shows a sheet of many icons. The data has no picture of its own for it yet.',
        ja: 'アイテム「金属」に、多数のアイコンを並べた画像が表示されないようにしました。このアイテム専用の画像は、まだデータにありません。',
        ru: 'У предмета «Металл» больше не показывается лист со множеством значков. Своего изображения для него в данных пока нет.',
        zh: '物品“金属”不再显示由多个图标拼成的图片。数据中目前还没有它自己的图片。'
      }
    ],
    link: {
      href: '/deck-battle',
      label: { vi: 'Mở trang Thẻ Bài Boong Tàu', en: 'Open Deck Defense', ja: '甲板防衛戦を開く', ru: 'Открыть «Оборону палубы»', zh: '前往甲板保卫战' }
    }
  },
  {
    id: 'english-character-stories-rewrite',
    date: '2026-12-24',
    title: {
      vi: 'Viết lại lời thoại tiếng Anh của truyện nhân vật',
      en: 'Character stories rewritten in English',
      ja: 'キャラクターストーリーの英語台詞を書き直し',
      ru: 'Истории персонажей заново переведены на английский',
      zh: '重写角色剧情的英文台词'
    },
    points: [
      {
        vi: 'Tiếp theo cốt truyện chính, hơn 2.000 câu tiếng Anh trong truyện nhân vật và mục "Kịch bản không dùng" được viết lại theo văn nói tự nhiên, đối chiếu từng câu với bản tiếng Trung.',
        en: 'After the main story, more than 2,000 English lines in the character stories and in "Unused Scripts" now read like natural speech, each one checked against the Chinese.',
        ja: 'メインストーリーに続き、キャラクターストーリーと「未使用スクリプト」の英語の台詞2,000行以上を、中国語の原文と一文ずつ照らし合わせながら自然な話し言葉に書き直しました。',
        ru: 'Вслед за основным сюжетом более 2 000 английских реплик в историях персонажей и в «Неиспользованных сценариях» звучат как живая речь, каждая сверена с китайским текстом.',
        zh: '继主线剧情之后，角色剧情与“未使用剧本”中的 2000 余句英文台词也已逐句对照中文重写，读起来更像自然的口语。'
      },
      {
        vi: 'Tiếng động, tiếng thở dài và lựa chọn của bạn được viết cùng một kiểu ở mọi truyện; phần tóm tắt tiếng Anh dùng cùng một loại dấu ngoặc kép.',
        en: 'Sounds, sighs and your own choices are written the same way in every story, and the English summaries use one kind of quotation mark.',
        ja: '物音やため息、あなたの選択肢の書き方をすべてのストーリーでそろえ、英語のあらすじの引用符も統一しました。',
        ru: 'Звуки, вздохи и ваши варианты ответа записаны одинаково во всех историях, а в английских пересказах используется один вид кавычек.',
        zh: '所有剧情中的音效、叹息和你的选项都采用统一写法，英文梗概的引号也已统一。'
      },
      {
        vi: 'Nếu bạn đã đặt tên trong hồ sơ, bản tiếng Anh không còn thay nhầm tên bạn vào những chỗ nói về chức danh, ví dụ "the last Navigator" hay "being the Navigator".',
        en: 'If you have set a name in your profile, English texts no longer put it where the office itself is meant, as in "the last Navigator" or "being the Navigator".',
        ja: 'プロフィールで名前を設定している場合に、「the last Navigator」や「being the Navigator」など、役職を指す英語の部分まで名前に置き換わることがなくなりました。',
        ru: 'Если вы указали имя в профиле, английские тексты больше не подставляют его там, где речь идёт о самой должности: «прошлый Навигатор», «быть Навигатором».',
        zh: '如果你在个人资料中设置了名字，英文文本中指代职务的地方（例如“the last Navigator”“being the Navigator”）不会再被误换成你的名字。'
      }
    ],
    link: {
      href: '/story',
      label: { vi: 'Mở trang Cốt truyện', en: 'Open Story', ja: 'ストーリーを開く', ru: 'Открыть сюжет', zh: '前往剧情' }
    }
  },
  {
    id: 'english-main-story-rewrite',
    date: '2026-12-24',
    title: {
      vi: 'Viết lại lời thoại tiếng Anh của cốt truyện chính, thống nhất cách viết chiến đấu',
      en: 'Main story dialogue rewritten in English, combat texts use one wording',
      ja: 'メインストーリーの英語台詞を書き直し、戦闘テキストの表記を統一',
      ru: 'Диалоги основного сюжета заново переведены на английский, боевые описания приведены к единому виду',
      zh: '重写主线剧情的英文台词，统一战斗文本用词'
    },
    points: [
      {
        vi: 'Hơn 2.000 câu tiếng Anh ở chương 1 đến chương 4 được viết lại theo văn nói tự nhiên, đối chiếu từng câu với bản tiếng Trung. Mỗi nhân vật giữ giọng riêng: Severin kiêu kỳ, Anthony lém lỉnh, KPW-3 trang trọng, Zero trẻ con.',
        en: 'More than 2,000 English lines in chapters 1 to 4 now read like natural speech, each one checked against the Chinese. Every character keeps a voice of their own: Severin is haughty, Anthony cheeky, KPW-3 formal, Zero childlike.',
        ja: '第1章から第4章までの英語の台詞2,000行以上を、中国語の原文と一文ずつ照らし合わせながら自然な話し言葉に書き直しました。プライドの高いセヴェリン、お調子者のアンソニー、堅い口調のKPW-3、子どもらしいゼロなど、それぞれの話し方も生かしています。',
        ru: 'Более 2 000 английских реплик в главах 1–4 звучат как живая речь, каждая сверена с китайским текстом. У каждого персонажа свой голос: Северин высокомерен, Энтони дерзок, KPW-3 официален, Зеро по-детски непосредствен.',
        zh: '第一章至第四章的 2000 余句英文台词已逐句对照中文重写，读起来更像自然的口语，并保留了每个角色的语气：西维林的傲气、安多尼的油滑、防卫3号的正式、零的孩子气。'
      },
      {
        vi: 'Mô tả Kỹ Năng, Thiên Phú và Vết Triều bằng tiếng Việt và tiếng Anh dùng cùng một cách viết cho cùng một hiệu ứng, ví dụ thời gian hồi chiêu, xác suất kích hoạt và xua tan hiệu ứng.',
        en: 'Skill, Talent and Tidemark descriptions in Vietnamese and English use the same wording for the same effect, such as cooldowns, trigger chances and dispelling.',
        ja: 'ベトナム語と英語のスキル、天賦、汐痕の説明で、クールタイム、発動確率、効果の解除など、同じ効果には同じ表現を使うようにしました。',
        ru: 'Описания навыков, талантов и следов прилива на вьетнамском и английском одинаково называют одинаковые эффекты: перезарядку, шанс срабатывания, снятие эффектов.',
        zh: '越南语和英语的技能、天赋、汐痕描述中，相同的效果统一使用相同的写法，例如冷却时间、触发概率和驱散效果。'
      }
    ],
    link: {
      href: '/story',
      label: { vi: 'Mở trang Cốt truyện', en: 'Open Story', ja: 'ストーリーを開く', ru: 'Открыть сюжет', zh: '前往剧情' }
    }
  },
  {
    id: 'card-rules-and-relationship-texts',
    date: '2026-12-24',
    title: {
      vi: 'Bổ sung văn bản game còn thiếu: luật từng thẻ bài, bậc quan hệ, lời đáp sinh nhật',
      en: 'Missing game texts added: card rules, relationship tiers, birthday replies',
      ja: '不足していたゲーム内テキストを追加：カードの効果、関係の段階、誕生日の返事',
      ru: 'Добавлены недостающие тексты: правила карт, уровни отношений, ответы на поздравления',
      zh: '补充缺失的游戏文本：卡牌规则、关系阶段、生日回复'
    },
    points: [
      {
        vi: '38 trên 41 thẻ của Thẻ Bài Boong Tàu có thêm mục "Chi tiết": tầm đánh, nhịp ra đòn, điều kiện kích hoạt. Mọi con số lấy thẳng từ bảng của game, vì mô tả gốc còn giữ nhiều số cũ. Ba thẻ còn lại chưa có mô tả trong dữ liệu.',
        en: '38 of the 41 cards of Deck Defense have a new "Details" fold: range, attack interval, what triggers them. Every number comes straight from the game table, because many of the original descriptions still carry old numbers. The other three cards have no description in the data.',
        ja: '甲板防衛戦のカード41枚のうち38枚に「詳細」を追加しました。射程、攻撃の間隔、発動の条件が分かります。もとの説明文には古い数値が多く残っているため、数値はすべてゲームのデータから直接取っています。残りの3枚は、データに説明文がありません。',
        ru: 'У 38 из 41 карты «Обороны палубы» появился раздел «Подробнее»: дальность, интервал атаки, условия срабатывания. Все числа взяты прямо из таблиц игры, потому что во многих исходных описаниях остались старые значения. У трёх остальных карт описания в данных нет.',
        zh: '甲板保卫战的 41 张卡牌中有 38 张新增“详情”：射程、攻击间隔、触发条件。原说明里不少数值已过时，因此所有数字都直接取自游戏数据表。其余 3 张在数据中没有说明。'
      },
      {
        vi: 'Trang Điện thoại có tên năm bậc quan hệ theo cấp Độ Thân Thiết kèm lời tâm sự, và câu trả lời khi bạn chúc mừng sinh nhật.',
        en: 'The Phone page shows the five relationship tiers by Affinity level with the thought that comes with each, and the replies to your birthday wishes.',
        ja: '通信機のページに、好感度レベルごとの五つの関係とその気持ち、誕生日を祝ったときの返事を追加しました。',
        ru: 'На странице «Телефон» показаны пять ступеней отношений по уровню привязанности с мыслями персонажей и ответы на ваши поздравления с днём рождения.',
        zh: '通讯器页面新增按好感度等级划分的五个关系阶段及心声，以及送上生日祝福后的回复。'
      },
      {
        vi: 'Trực Tiếp Khoang Tàu có thêm ba địa điểm ngoài tàu; mục kịch bản không dùng của Cốt truyện có thêm hai cảnh hướng dẫn.',
        en: 'Cabin Live lists three places off the ship, and the unused scripts of the Story page gain two tutorial scenes.',
        ja: '船室ライブに船の外の場所を三つ、ストーリーの未使用スクリプトにチュートリアルの場面を二つ追加しました。',
        ru: 'В «Прямом эфире из кают» появились три места вне корабля, а среди неиспользованных сценариев — две обучающие сцены.',
        zh: '舱内实况新增三处船外地点；剧情页的未使用剧本新增两段教学场景。'
      }
    ],
    link: { href: '/deck-battle', label: { vi: 'Xem thẻ bài', en: 'See the cards', ja: 'カードを見る', ru: 'Смотреть карты', zh: '查看卡牌' } }
  },
  {
    id: 'separate-dialogue-lines',
    date: '2026-12-24',
    title: {
      vi: 'Mỗi câu thoại trong cốt truyện là một ô riêng',
      en: 'Every line of story dialogue has its own bubble',
      ja: 'ストーリーのセリフを一つずつ表示',
      ru: 'Каждая реплика в своём облачке',
      zh: '剧情对话逐句分开显示'
    },
    points: [
      {
        vi: 'Khi một người nói nhiều câu liền nhau, các câu không còn dính vào một khung lớn; ảnh và tên chỉ hiện một lần ở câu đầu.',
        en: 'When somebody says several lines in a row, they no longer run together in one large box; the portrait and the name stand once, by the first line.',
        ja: '同じ人物が続けて話すとき、セリフが一つの大きな枠にまとまらなくなりました。顔と名前は最初のセリフにだけ表示します。',
        ru: 'Когда кто-то говорит несколько фраз подряд, они больше не сливаются в один большой блок. Портрет и имя стоят один раз, у первой фразы.',
        zh: '同一人物连续说多句时，不再挤在一个大框里；头像和名字只在第一句旁显示一次。'
      }
    ],
    link: { href: '/story', label: { vi: 'Đọc cốt truyện', en: 'Read the story', ja: 'ストーリーを読む', ru: 'Читать сюжет', zh: '阅读剧情' } }
  },
  {
    id: 'vietnamese-game-texts',
    date: '2026-12-24',
    title: {
      vi: 'Trau chuốt mô tả và hồ sơ nhân vật tiếng Việt',
      en: 'Vietnamese descriptions and character profiles polished',
      ja: 'ベトナム語の説明文とキャラクターの資料を見直し',
      ru: 'Улучшены вьетнамские описания и анкеты персонажей',
      zh: '润色越南语说明与角色档案'
    },
    points: [
      {
        vi: 'Hơn 230 câu mô tả vật phẩm, kẻ địch, thành tựu và hồ sơ nhân vật được viết lại cho tự nhiên hơn, ý nghĩa giữ nguyên theo bản gốc.',
        en: 'More than 230 Vietnamese texts of items, enemies, achievements and character profiles read more naturally; their meaning is unchanged.',
        ja: 'アイテム・敵・アチーブメントの説明とキャラクターの資料など、ベトナム語の文章230件以上を、意味はそのままに自然な表現へ直しました。',
        ru: 'Более 230 вьетнамских текстов о предметах, врагах, достижениях и персонажах читаются естественнее; смысл не изменился.',
        zh: '重写了 230 多条物品、敌人、成就说明和角色档案的越南语文本，读起来更自然，含义不变。'
      }
    ],
    link: { href: '/characters', label: { vi: 'Xem nhân vật', en: 'See the characters', ja: 'キャラクターを見る', ru: 'Смотреть персонажей', zh: '查看角色' } }
  },
  {
    id: 'vietnamese-wording',
    date: '2026-12-24',
    title: {
      vi: 'Kế hoạch bồi dưỡng và câu chữ tiếng Việt mượt hơn',
      en: 'Smoother Vietnamese wording',
      ja: 'ベトナム語の文章をより自然に',
      ru: 'Более гладкий вьетнамский текст',
      zh: '越南语文字更加通顺'
    },
    points: [
      {
        vi: '"Kế hoạch nuôi" đổi tên thành "Kế hoạch bồi dưỡng", phần "Nuôi" ở trang nhân vật thành "Bồi dưỡng".',
        en: 'In Vietnamese, the planner and the Build part of the character pages have a better name.',
        ja: 'ベトナム語版で、育成プランとキャラクターページの「育成」の名称を改めました。',
        ru: 'Во вьетнамской версии план развития и раздел «Развитие» на страницах персонажей получили более удачные названия.',
        zh: '越南语版的“培养规划”和角色页“养成”部分换用了更合适的名称。'
      },
      {
        vi: 'Hơn 100 câu mô tả và ghi chú trên giao diện được viết lại cho rõ và tự nhiên hơn.',
        en: 'More than 100 Vietnamese descriptions and notes of the interface were rewritten to read more clearly.',
        ja: 'ベトナム語の画面説明と注記を100件以上、読みやすく書き直しました。',
        ru: 'Более 100 вьетнамских описаний и примечаний интерфейса переписаны понятнее.',
        zh: '重写了 100 多条越南语界面说明与注释，读起来更清楚自然。'
      }
    ],
    link: { href: '/planner', label: { vi: 'Mở Kế hoạch bồi dưỡng', en: 'Open the planner', ja: '育成プランを開く', ru: 'Открыть план развития', zh: '打开培养规划' } }
  },
  {
    id: 'japanese-proofread',
    date: '2026-12-24',
    title: {
      vi: 'Đọc lại toàn bộ bản tiếng Nhật, trang thông báo gọn lại',
      en: 'The Japanese text proofread, and a single announcement',
      ja: '日本語の文章をすべて読み直し、お知らせを一つに整理',
      ru: 'Вычитан японский текст, оставлено одно объявление',
      zh: '日语文本全文校对，公告精简为一条'
    },
    points: [
      {
        vi: 'Bản tiếng Nhật: cốt truyện, kỹ năng, vật phẩm và chữ trên giao diện được đọc lại từng dòng cạnh bản tiếng Trung. Vài câu thoại được sửa, mô tả kỹ năng dùng chung một cách viết.',
        en: 'Japanese: the story, skills, items and interface were read line by line beside the Chinese. A few lines of dialogue were corrected, and the skill descriptions share one wording.',
        ja: 'ストーリー、スキル、アイテム、画面の表示を、中国語の原文と一行ずつ照らし合わせて読み直しました。会話の一部を修正し、スキル説明の書き方をそろえています。',
        ru: 'Японский: сюжет, навыки, предметы и интерфейс построчно сверены с китайским. Исправлено несколько реплик, описания навыков приведены к единым формулировкам.',
        zh: '日语：剧情、技能、物品与界面文字均已对照中文逐行重读，修正了几句对话，并统一了技能描述的写法。'
      },
      {
        vi: 'Trang Thông báo giờ chỉ còn một mục: tuyên bố về vận hành trang và bản quyền tài nguyên của game.',
        en: 'The Announcements page now holds one entry: the statement on the operation of this site and the copyright of the game assets.',
        ja: 'お知らせのページは、サイトの運営とゲーム素材の著作権についての一件だけになりました。',
        ru: 'На странице «Объявления» теперь одна запись: о работе сайта и авторских правах на материалы игры.',
        zh: '公告页面现在只保留一条：关于本站运营与游戏素材版权的声明。'
      }
    ],
    link: { href: '/announcements', label: { vi: 'Xem thông báo', en: 'Read the announcement', ja: 'お知らせを見る', ru: 'Читать объявление', zh: '查看公告' } }
  },
  {
    id: 'translation-review',
    date: '2026-12-24',
    title: {
      vi: 'Soát lại bản dịch và cách gọi tên bạn',
      en: 'Translations and your name, checked again',
      ja: '翻訳と名前の呼び方を見直し',
      ru: 'Ещё раз проверены переводы и ваше имя в текстах',
      zh: '重新校对译文与对你的称呼'
    },
    points: [
      {
        vi: 'Bản tiếng Việt: câu hỏi có đủ dấu hỏi, Opray luôn xưng "tớ" với bạn, nhiều câu đọc tự nhiên hơn.',
        en: 'The English story talks to you as "you" throughout its narration, and many lines read more naturally.',
        ja: '日本語版：不自然だった言い回しを直し、「Lv.」などの表記をそろえました。',
        ru: 'Повествование в английском сюжете теперь везде обращается к вам, и многие реплики читаются естественнее.',
        zh: '越南语、英语和日语译文经过校对，修正了语气、标点与不自然的句子。'
      },
      {
        vi: 'Tên trong hồ sơ chỉ thay vào chỗ gọi chính bạn. Chỗ nói về chức vị Người Dẫn Lối, luật chơi và tên màn giữ nguyên chữ của game.',
        en: 'The name from your profile appears only where somebody means you. Lines about the title of Navigator, the rules of the modes and the stage names keep the word of the game.',
        ja: 'プロフィールの名前は、あなた自身を指すところにだけ入ります。役職としての「ナビゲーター」、モードのルール、ステージ名はゲームの表記のままです。',
        ru: 'Имя из профиля появляется только там, где имеют в виду вас. В репликах о должности Навигатора, в правилах режимов и названиях этапов остаётся слово из игры.',
        zh: '档案中的名字只出现在称呼你本人的地方。指“领航者”这一职位的句子、玩法规则和关卡名称保留游戏原文。'
      },
      {
        vi: 'Chín câu thoại của Mikololo ở cửa hàng có tên riêng thay vì cùng tên "Giọng nói NPC". Tiêu đề trang của mỗi khoảnh khắc và mỗi công thức cũng khác nhau, dễ tìm lại trong lịch sử trình duyệt.',
        en: "Mikololo's nine shop lines have names of their own instead of all being called \"NPC voice\". Every post and every recipe has its own page title as well, which makes them easier to find in the browser history.",
        ja: 'ミコロロのショップでのボイス9件が、すべて「NPCボイス」ではなく、それぞれの名前で並ぶようになりました。モーメントとレシピもページごとにタイトルが分かれ、ブラウザの履歴から探しやすくなりました。',
        ru: 'Девять реплик Микололо в магазине получили свои названия, раньше все они назывались «Реплика NPC». У каждой записи и каждого рецепта теперь свой заголовок страницы, поэтому их легче найти в истории браузера.',
        zh: '米可洛洛的九条商店语音不再统称“NPC 语音”，各有名称。每条动态和每个配方的页面标题也各不相同，便于在浏览记录中查找。'
      }
    ],
    link: { href: '/story?kind=npc-voice', label: { vi: 'Nghe Mikololo ở cửa hàng', en: 'Hear Mikololo at the shop', ja: 'ショップのミコロロを聴く', ru: 'Послушать Микололо в магазине', zh: '听米可洛洛的商店语音' } }
  },
  {
    id: 'missing-pictures',
    date: '2026-12-24',
    title: {
      vi: 'Bổ sung ảnh và lời thoại còn thiếu',
      en: 'Missing pictures and voice lines added',
      ja: '不足していた画像とボイスを追加',
      ru: 'Добавлены недостающие изображения и реплики',
      zh: '补全缺失的图片与语音'
    },
    points: [
      {
        vi: 'Các trang sự kiện có đủ ảnh: Đột Phá Tiềm Năng và bản đồ thử thách của Viễn Chinh Phòng Thủ Tháp, các quầy và món ăn trong Tiệm Ăn Của Laimont, vé cào, bộ sưu tập hình QQ và biểu cảm trong trận thẻ bài.',
        en: "The event pages have their pictures: the Potential Breakthroughs and challenge maps of the Tower Defense Expedition, the stations and dishes of Laimont's Kitchen, the scratch cards, the QQ Figure Collection and the emotes of the deck battles.",
        ja: 'イベントページの画像がそろいました。タワーディフェンス遠征の潜在能力突破とチャレンジマップ、ライモントのキッチンの作業台と料理、スクラッチカード、QQフィギュア図鑑、甲板防衛戦のエモートです。',
        ru: 'На страницах событий появились изображения: прорывы потенциала и карты испытаний башенной обороны, рабочие места и блюда кухни Лаймонта, скретч-карты, коллекция фигурок QQ и эмоции карточных боёв.',
        zh: '活动页面补全图片：塔防远征的潜能突破与挑战地图、莱蒙的美食店的工作台与菜品、刮刮乐票面、QQ人图鉴，以及甲板保卫战的表情。'
      },
      {
        vi: 'Trực Tiếp Khoang Tàu có ảnh của sáu khoang, Đời sống trên tàu có thêm mục Công trình, các ải của Phó bản tài nguyên và Bí Cảnh Vực Thẳm có ảnh nơi diễn ra.',
        en: 'Cabin Live shows six of the cabins, Life Aboard has a new section for the buildings, and the stages of the Resource Dungeons and the Abyss show the place they are set in.',
        ja: '船室ライブに六つの船室の画像を、船上生活に「施設」の項目を追加しました。資源ダンジョンと深淵秘境の各ステージには、その舞台の画像が表示されます。',
        ru: 'В «Прямом эфире из кают» видны шесть кают, в «Жизни на борту» есть новый раздел о постройках, а этапы ресурсных подземелий и Бездны показывают место действия.',
        zh: '舱内实况新增六个舱室的图片，船上生活新增“建筑”栏目，资源副本与深渊秘境的关卡显示所在场景。'
      },
      {
        vi: 'Trang nhân vật có thêm 33 lời thoại nghe được, ảnh chụp, biểu tượng hàng đứng và loại sát thương, huy hiệu vai trò sau phần Thiên Phú.',
        en: 'The character pages gain 33 more voice lines to listen to, a photo, icons for the row and the kind of damage, and the emblem of the role behind the talents.',
        ja: 'キャラクターページに、再生できるボイス33件、写真、ポジションとダメージタイプのアイコン、天賦の背景となるロールの紋章を追加しました。',
        ru: 'На страницах персонажей стало на 33 озвученные реплики больше, а ещё появились фото, значки ряда и типа урона и эмблема роли за талантами.',
        zh: '角色页面新增33条可播放的语音、照片、站位与伤害类型图标，以及天赋栏目背后的职业徽记。'
      },
      {
        vi: 'Mỗi chương cốt truyện có huy hiệu riêng, Chương 2 và Chương 3 có ảnh nền, 15 người trước đây chưa có ảnh đại diện nay đã có. Trang Liên Lạc có ảnh của bốn đợt.',
        en: 'Every story chapter carries its emblem, Chapters 2 and 3 have their scenes, and 15 people who had no portrait now do. The Recruitment page shows the pictures of four banners.',
        ja: 'ストーリーの各章に紋章を付け、第2章と第3章に背景画像を追加しました。これまでアイコンのなかった15人にもアイコンが付きました。スカウトページでは四つのバナーの画像を見られます。',
        ru: 'У каждой главы сюжета есть эмблема, у глав 2 и 3 появились сцены, а 15 действующих лиц без портрета его получили. На странице вербовки видны изображения четырёх баннеров.',
        zh: '每个剧情章节配有徽记，第二章与第三章新增场景图，15位此前没有头像的人物现已补上。招募页面显示四个卡池的图片。'
      }
    ],
    link: { href: '/cabin-live', label: { vi: 'Xem các khoang tàu', en: 'See the cabins', ja: '船室を見る', ru: 'Смотреть каюты', zh: '查看舱室' } }
  },
  {
    id: 'square-tiles',
    date: '2026-12-24',
    title: {
      vi: 'Ô vật phẩm vuông trở lại, thêm nhiều trang ngắn hơn trên điện thoại',
      en: 'Square item tiles again, more short pages on phones',
      ja: 'アイテム枠を正方形に戻し、スマホで短いページを追加',
      ru: 'Снова квадратные ячейки предметов, ещё более короткие страницы на телефоне',
      zh: '物品格恢复正方形，手机端更多页面变短'
    },
    points: [
      {
        vi: 'Ảnh vật phẩm trên điện thoại hiện trong ô vuông, không còn bị ép dẹt và cắt mất hai đầu.',
        en: 'On phones the picture of an item stands in a square again, no longer flattened with its top and bottom cut off.',
        ja: 'スマホのアイテム画像は再び正方形の枠に収まり、上下が切れてつぶれることがなくなりました。',
        ru: 'На телефоне изображение предмета снова стоит в квадрате, его больше не сплющивает и не обрезает сверху и снизу.',
        zh: '手机端的物品图片重新显示在正方形格子中，不再被压扁、裁掉上下两端。'
      },
      {
        vi: 'Cửa hàng, Nhiệm vụ, Thành tựu, Liên Lạc, Phó bản tài nguyên, Trực Tiếp Khoang Tàu và Tùy Chỉnh hiện từng mục một trên điện thoại; bảng Cấp người chơi hiện 20 cấp mỗi lần.',
        en: 'Shops, Missions, Achievements, Recruitment, Resource Dungeons, Cabin Live and Customization show one section at a time on phones, and the Player Level table 20 levels at a time.',
        ja: 'ショップ、任務、アチーブメント、スカウト、資源ダンジョン、船室ライブ、カスタマイズは、スマホで一項目ずつ表示します。プレイヤーレベルの表は20レベルずつです。',
        ru: 'Магазины, задания, достижения, вербовка, ресурсные подземелья, прямой эфир из кают и оформление показывают на телефоне по одному разделу, а таблица уровней игрока — по 20 уровней.',
        zh: '商店、任务、成就、招募、资源副本、舱内实况与个性化页面在手机端每次显示一个栏目，玩家等级表每次显示20级。'
      },
      {
        vi: 'Sửa lỗi hai mũi tên trên thanh mục lục nhảy cách một mục trên điện thoại.',
        en: 'Fixed: the two arrows beside the list of sections skipped a section on phones.',
        ja: 'スマホで、目次の両側の矢印が項目を一つ飛ばしてしまう不具合を修正しました。',
        ru: 'Исправлено: стрелки возле списка разделов пропускали один раздел на телефоне.',
        zh: '修复手机端目录两侧箭头会跳过一个栏目的问题。'
      }
    ],
    link: { href: '/items', label: { vi: 'Xem vật phẩm', en: 'See the items', ja: 'アイテムを見る', ru: 'Смотреть предметы', zh: '查看物品' } }
  },
  {
    id: 'game-icons',
    date: '2026-12-24',
    title: {
      vi: 'Biểu tượng và nút bấm theo kiểu trong game',
      en: 'Icons and buttons after the game',
      ja: 'アイコンとボタンもゲーム風に',
      ru: 'Значки и кнопки в стиле игры',
      zh: '图标与按钮采用游戏风格'
    },
    points: [
      {
        vi: 'Toàn bộ biểu tượng trên trang được vẽ lại thành hình đặc như trong game: vé cho Liên Lạc, ba lô cho Vật phẩm, bánh lái cho Viễn Chinh Phòng Thủ Tháp, quái vật cho Kẻ địch…',
        en: 'Every icon of the site is redrawn as a solid shape like those in the game: a ticket for Recruitment, a backpack for Items, a helm for Tower Defense Expedition, a monster for Enemies and more.',
        ja: 'サイトのアイコンをすべて、ゲームと同じ塗りつぶしの形に描き直しました。スカウトはチケット、アイテムはバックパック、タワーディフェンス遠征は舵輪、敵はモンスターなどです。',
        ru: 'Все значки сайта перерисованы сплошными фигурами, как в игре: билет для вербовки, рюкзак для предметов, штурвал для башенной обороны, монстр для врагов и другие.',
        zh: '全站图标重新绘制为与游戏一致的实心造型：招募为票券，物品为背包，塔防远征为船舵，敌人为怪物等。'
      },
      {
        vi: 'Nút cài đặt, hồ sơ, chuyển trang, trước/sau, nghe lời thoại, đóng cửa sổ và công tắc nhạc nền có kiểu nút tròn, nút vuông của game, giống nhau trên điện thoại và máy tính.',
        en: 'The buttons for settings, profile, pages, previous and next, voice lines and closing a window, and the music switch, follow the round and square buttons of the game, the same on phones and computers.',
        ja: '設定、プロフィール、ページ送り、前後の移動、ボイス再生、閉じるボタンと音楽のスイッチを、ゲームの丸型・角型ボタンに合わせました。スマホでもパソコンでも同じです。',
        ru: 'Кнопки настроек, профиля, страниц, перехода, реплик и закрытия окна, а также переключатель музыки повторяют круглые и квадратные кнопки игры, одинаково на телефоне и компьютере.',
        zh: '设置、个人资料、翻页、上一个与下一个、语音播放、关闭窗口的按钮以及音乐开关，均采用游戏中的圆形与方形按钮样式，手机与电脑一致。'
      }
    ],
    link: { href: '/', label: { vi: 'Mở Trang chủ', en: 'Open the home page', ja: 'ホームを開く', ru: 'Открыть главную', zh: '打开首页' } }
  },
  {
    id: 'rarity-star',
    date: '2026-12-24',
    title: {
      vi: 'Ngôi sao độ hiếm như trong game, ảnh nhân vật không còn bị che',
      en: 'The rarity star of the game, and character art no longer covered',
      ja: 'レアリティの星をゲームと同じ形に、キャラクターの絵も隠れなくなりました',
      ru: 'Звезда редкости из игры, арт персонажей больше ничем не закрыт',
      zh: '稀有度星星与游戏一致，角色立绘不再被遮挡'
    },
    points: [
      {
        vi: 'Các ngôi sao chỉ độ hiếm và đánh giá trên trang được vẽ theo hình ngôi sao nghiêng có vết cắt của game.',
        en: 'The stars for rarity and ratings are drawn as the tilted star with two cuts from the game.',
        ja: 'レアリティと評価の星を、ゲームと同じ、切れ込みの入った傾いた星で描くようにしました。',
        ru: 'Звёзды редкости и оценок нарисованы как в игре: наклонённая звезда с двумя прорезями.',
        zh: '页面中表示稀有度和评价的星星，改为游戏中带切口的倾斜星形。'
      },
      {
        vi: 'Trên điện thoại và máy tính bảng, thẻ số thứ tự ở trang nhân vật và Vết Triều nằm ngay trên tên, không còn che mặt nhân vật.',
        en: 'On phones and tablets, the number ticket of a character or Tidemark stands right above the name and no longer covers the face.',
        ja: 'スマホとタブレットでは、キャラクターと汐痕の番号チケットが名前のすぐ上に移り、顔を隠さなくなりました。',
        ru: 'На телефонах и планшетах билет с номером персонажа или следа прилива стоит прямо над именем и больше не закрывает лицо.',
        zh: '在手机和平板上，角色与汐痕页面的编号票券移到名字上方，不再遮住脸部。'
      }
    ],
    link: { href: '/characters', label: { vi: 'Mở Nhân vật', en: 'Open Characters', ja: 'キャラクターを開く', ru: 'Открыть персонажей', zh: '打开角色' } }
  },
  {
    id: 'game-style',
    date: '2026-12-24',
    title: {
      vi: 'Giao diện gần với trong game hơn',
      en: 'A look closer to the game',
      ja: 'ゲームに近いデザインに',
      ru: 'Вид ближе к игре',
      zh: '界面更贴近游戏'
    },
    points: [
      {
        vi: 'Khung vật phẩm và ảnh đại diện chuyển dần sang màu độ hiếm, có vạch màu ở chân như trong túi đồ.',
        en: 'Frames of items and portraits fade into the colour of the rarity, with a bar at the foot as in the bag.',
        ja: 'アイテムとアイコンの枠は、バッグと同じように下へ向かってレアリティの色になり、一番下に色の線が入ります。',
        ru: 'Рамки предметов и портретов переходят в цвет редкости, а снизу стоит полоса, как в инвентаре.',
        zh: '物品和头像的边框会向下渐变为稀有度颜色，底部有色条，与背包中一致。'
      },
      {
        vi: 'Nút, bộ lọc, thanh kéo và đầu các cửa sổ được vẽ lại theo kiểu của game. Lựa chọn đang bật có nền kem và cạnh đỏ.',
        en: 'Buttons, filters, sliders and the heads of windows are redrawn in the style of the game. What is chosen is cream with a red edge.',
        ja: 'ボタン、絞り込み、スライダー、ウィンドウの見出しをゲーム風に描き直しました。選択中の項目はクリーム色に赤い縁で表示されます。',
        ru: 'Кнопки, фильтры, ползунки и шапки окон перерисованы в стиле игры. Выбранное выделено кремовым цветом с красным краем.',
        zh: '按钮、筛选、滑块和窗口标题栏按游戏风格重新绘制，选中的选项为米色底、红色边。'
      },
      {
        vi: 'Mỗi nhiệm vụ và thành tựu là một tấm vé, phần thưởng nằm ở cuống vé; việc đã xong chuyển sang màu be.',
        en: 'Each mission and achievement is a ticket with the reward on its stub; what you have done turns beige.',
        ja: '任務とアチーブメントは一件ずつチケットになり、報酬は半券に載っています。済んだものはベージュに変わります。',
        ru: 'Каждое задание и достижение — билет с наградой на корешке; выполненное становится бежевым.',
        zh: '每个任务和成就都是一张票券，奖励写在票根上，已完成的会变为米色。'
      }
    ],
    link: { href: '/tasks', label: { vi: 'Mở Nhiệm vụ', en: 'Open Missions', ja: '任務を開く', ru: 'Открыть задания', zh: '打开任务' } }
  },
  {
    id: 'shorter-pages',
    date: '2026-12-24',
    title: {
      vi: 'Trang ngắn hơn, ít phải vuốt hơn',
      en: 'Shorter pages, less scrolling',
      ja: 'ページを短く、スクロールを少なく',
      ru: 'Страницы короче, меньше прокрутки',
      zh: '页面更短，滑动更少'
    },
    points: [
      {
        vi: 'Trên điện thoại, trang nhân vật chia thành bốn phần: Kỹ Năng, Bồi dưỡng, Cốt truyện, Lời thoại. Bấm phần nào thì xem phần đó.',
        en: 'On phones, a character page has four parts: Skills, Build, Story and Voice lines. Tap one to see it.',
        ja: 'スマホでは、キャラクターページが「スキル」「育成」「ストーリー」「ボイス」の四つに分かれ、タップした部分だけが表示されます。',
        ru: 'На телефоне страница персонажа разделена на четыре части: «Навыки», «Развитие», «Сюжет» и «Реплики». Нажмите на нужную.',
        zh: '在手机上，角色页分为技能、养成、剧情、语音四个部分，点哪个就看哪个。'
      },
      {
        vi: 'Các trang dài khác hiện từng mục một. Nút ở đầu trang mở mục lục, hai mũi tên chuyển sang mục trước và mục sau.',
        en: 'Other long pages show one section at a time. The button at the top opens the list of sections, and the arrows go to the one before or after.',
        ja: 'ほかの長いページも一項目ずつ表示されます。上のボタンで目次が開き、矢印で前後の項目に移れます。',
        ru: 'Остальные длинные страницы показывают по одному разделу. Кнопка сверху открывает список разделов, стрелки ведут к предыдущему и следующему.',
        zh: '其他较长的页面一次只显示一个栏目。顶部的按钮可打开目录，两侧箭头可切换到上一个或下一个栏目。'
      },
      {
        vi: 'Vật phẩm và Đời sống trên tàu xếp thành ô nhỏ như túi đồ trong game; Phó bản tài nguyên có nút chọn tầng.',
        en: 'Items and Life Aboard are laid out in small tiles like the bag in the game, and Resource Dungeons have a floor picker.',
        ja: 'アイテムと船上生活はゲームのバッグのような小さなマスで並び、資源ダンジョンでは階層を選べます。',
        ru: '«Предметы» и «Жизнь на борту» выложены маленькими ячейками, как инвентарь в игре, а в ресурсных подземельях можно выбрать ярус.',
        zh: '物品和船上生活改为像游戏背包那样的小格排列，资源副本可以选择层数。'
      },
      {
        vi: 'Trên máy tính, trang nhân vật và Cốt truyện xếp hai cột; phần dài được gập lại.',
        en: 'On a computer, character pages and Story are in two columns, with the long parts folded.',
        ja: 'パソコンでは、キャラクターページとストーリーが二列になり、長い部分は折りたたまれています。',
        ru: 'На компьютере страницы персонажей и сюжет идут в две колонки, длинные части свёрнуты.',
        zh: '在电脑上，角色页和剧情页改为两栏，较长的部分会收起。'
      }
    ],
    link: { href: '/characters', label: { vi: 'Mở Nhân vật', en: 'Open Characters', ja: 'キャラクターを開く', ru: 'Открыть персонажей', zh: '打开角色' } }
  },
  {
    id: 'new-game-pictures',
    date: '2026-12-24',
    title: {
      vi: 'Thêm ảnh gốc của game vào những chỗ còn trống',
      en: 'Original game pictures where there were none',
      ja: '画像がなかった場所にゲームの画像を追加',
      ru: 'Изображения из игры там, где их не было',
      zh: '为缺图的位置补上游戏原图'
    },
    points: [
      {
        vi: 'Thiên Phú Lớn của từng nhân vật có icon riêng.',
        en: "Every character's Major Talents have their own icons.",
        ja: 'キャラクターごとの大天賦に、それぞれのアイコンが付きました。',
        ru: 'У больших талантов каждого персонажа свои значки.',
        zh: '每位角色的大天赋都有了各自的图标。'
      },
      {
        vi: 'Phó bản tài nguyên, hai lộ trình của Bí Cảnh Vực Thẳm và hình nền sảnh chính có ảnh ở đầu thẻ; hiệu ứng hỗ trợ trong Vực Thẳm có icon.',
        en: 'Resource Dungeons, the two routes of the Abyss and the home backgrounds show their picture on the card, and the Abyss supports have icons.',
        ja: '資源ダンジョン、深淵秘境の二つのルート、ホーム画面の背景のカードに画像が入り、深淵秘境のサポート効果にもアイコンが付きました。',
        ru: 'У ресурсных подземелий, двух маршрутов Бездны и фонов главного экрана есть изображения на карточках, а у поддержки Бездны — значки.',
        zh: '资源副本、深渊秘境的两条路线和主界面背景的卡片都有了配图，深渊秘境的支援效果也有了图标。'
      },
      {
        vi: 'Cree, Nguyên Khí và 10 món quà tặng có icon; trang phục và ảnh đại diện còn thiếu của Ricochet, RTW-5, KPW-3, AXE và Mikololo đã đủ.',
        en: 'Cree, Vigor and the 10 gifts have icons, and the missing outfits and avatars of Ricochet, RTW-5, KPW-3, AXE and Mikololo are in place.',
        ja: 'クリー、元気、10種類のプレゼントにアイコンが付き、リコシェ、RTW-5、KPW-3、AXE、ミコロロの足りなかった衣装やアイコンもそろいました。',
        ru: 'У кри, бодрости и 10 подарков появились значки, на месте недостающие наряды и аватары Рикошета, RTW-5, KPW-3, AXE и Микололо.',
        zh: '贝里、元气值和 10 种礼物都有了图标，弹痕、医疗5号、防卫3号、AXE 和米可洛洛缺少的时装与头像也已补齐。'
      }
    ],
    link: { href: '/resource-dungeons', label: { vi: 'Mở Phó bản tài nguyên', en: 'Open Resource Dungeons', ja: '資源ダンジョンを開く', ru: 'Открыть ресурсные подземелья', zh: '打开资源副本' } }
  },
  {
    id: 'japanese',
    date: '2026-12-24',
    title: {
      vi: 'Trang có thêm tiếng Nhật',
      en: 'The site speaks Japanese',
      ja: '日本語に対応しました',
      ru: 'Сайт заговорил по-японски',
      zh: '新增日语'
    },
    points: [
      {
        vi: 'Chọn tiếng Nhật trong Cài đặt: toàn bộ giao diện, dữ liệu, cốt truyện, tin nhắn và lời thoại chuyển sang tiếng Nhật.',
        en: 'Choose Japanese in the settings, and the interface, the data, the story, the messages and the texts of the voice lines are all in Japanese.',
        ja: '設定で「日本語」を選ぶと、画面の表示、データ、ストーリー、メッセージ、ボイスのテキストがすべて日本語になります。',
        ru: 'Выберите японский в настройках, и на нём будет всё: интерфейс, данные, сюжет, сообщения и тексты реплик.',
        zh: '在设置中选择“日本語”，界面、数据、剧情、消息和语音文本都会以日语显示。'
      },
      {
        vi: 'Các chữ kanji khó có furigana (hiragana nhỏ) ở phía trên.',
        en: 'Difficult kanji have their reading in small hiragana above them.',
        ja: '難しい漢字には、ひらがなのふりがなが付きます。',
        ru: 'Над сложными иероглифами стоит чтение мелкой хираганой.',
        zh: '较难的汉字上方标有平假名注音。'
      },
      {
        vi: 'Tìm kiếm không phân biệt hiragana và katakana, và tìm được cả kanji theo cách đọc: chỉ cần gõ bằng hiragana.',
        en: 'The search takes hiragana and katakana alike, and finds kanji by their reading: just type it in hiragana.',
        ja: '検索はひらがなとカタカナを区別しません。漢字は読みでも探せます。「せきこん」で「汐痕」が見つかります。',
        ru: 'Поиск одинаково понимает хирагану и катакану и находит иероглифы по чтению: просто введите его хираганой.',
        zh: '搜索不区分平假名和片假名，汉字也可以按读音查找：输入“せきこん”即可找到“汐痕”。'
      },
      {
        vi: 'Game chưa có bản tiếng Nhật, nên phần này do trang tự dịch từ tiếng Trung. Tên riêng và thuật ngữ có thể khác bản chính thức sau này; nếu thấy chỗ sai, hãy báo cho chúng tôi.',
        en: 'The game has no Japanese version yet, so this translation is our own, made from the Chinese. Names and terms may differ from an official one later; if you find a mistake, please tell us.',
        ja: 'ゲームにはまだ日本語版がないため、この翻訳は中国語版をもとに当サイトが独自に作成したものです。固有名詞や用語は、今後の公式の表記と異なる場合があります。誤りを見つけた際は、ぜひお知らせください。',
        ru: 'Японской версии у игры пока нет, поэтому этот перевод сделан нами с китайского. Имена и термины могут отличаться от будущих официальных. Если найдёте ошибку, сообщите нам.',
        zh: '游戏目前没有日语版，因此这些译文由本站依据中文自行翻译。名称和术语可能与日后的官方译法不同；如发现错误，欢迎告诉我们。'
      }
    ]
  },
  {
    id: 'posts-and-choices',
    date: '2026-12-23',
    title: {
      vi: 'Khoảnh khắc như bài đăng, lựa chọn của bạn dễ nhận ra hơn',
      en: 'Moments look like posts, choices like choices',
      ja: 'モーメントは投稿らしく、選択肢は選択肢らしく',
      ru: '«Моменты» похожи на записи в соцсети, а выбор — на выбор',
      zh: '动态更像帖子，选项更像选项'
    },
    points: [
      {
        vi: 'Mỗi khoảnh khắc được trình bày như một bài đăng mạng xã hội: người đăng và dịp đăng ở trên, ảnh tràn hai mép, số bình luận, rồi các bình luận dạng bong bóng; câu trả lời nằm dưới bình luận mà nó đáp lại.',
        en: 'Every moment is laid out like a post of a social network: who posts and on what occasion at the top, the picture from edge to edge, the number of comments, and the comments as bubbles, with an answer under the comment it replies to.',
        ja: 'モーメントを、SNSの投稿と同じレイアウトにしました。一番上に投稿者と投稿のきっかけ、続いて横幅いっぱいの画像、コメント数、吹き出し形式のコメントが並び、返信は元のコメントの下に表示されます。',
        ru: 'Каждый момент оформлен как запись в социальной сети: сверху автор и повод, изображение во всю ширину, число комментариев и сами комментарии в облачках, а ответ стоит под тем, на что отвечают.',
        zh: '每条动态都采用社交帖子的排版：顶部是发布者和发布契机，图片左右通栏，随后是评论数和气泡式评论，回复会挂在对应的评论下方。'
      },
      {
        vi: 'Những câu để bạn chọn trong cốt truyện, tin nhắn và lời mở đầu của Vết Triều nằm trong một khung riêng giữa cuộc trò chuyện, có đánh số và chữ "hoặc" ở giữa, không còn trông như hai câu nói liên tiếp.',
        en: 'The lines you choose from in stories, messages and Tidemark openers stand in a frame of their own in the middle of the conversation, numbered and with "or" between them. They no longer look like two lines said one after the other.',
        ja: 'ストーリー、メッセージ、汐痕の冒頭の会話であなたが選ぶセリフは、会話の中央にある専用の枠にまとまり、番号が付いて「または」で区切られるようになりました。二つのセリフを続けて話しているように見えることもなくなりました。',
        ru: 'Реплики на выбор в историях, переписке и первых сообщениях следов прилива стоят в отдельной рамке посреди разговора, пронумерованы и разделены словом «или». Они больше не похожи на две фразы подряд.',
        zh: '剧情、短信和汐痕开场白中供你选择的台词，现在集中在对话中间的独立框内，带有编号，并以“或”隔开，不再像连续说出的两句话。'
      },
      {
        vi: 'Trang nhân vật xếp tin nhắn, truyện và hồ sơ theo từng cấp Độ Thân Thiết, bắt đầu từ cấp 1. Nhân vật nào chưa có truyện trong dữ liệu game thì có ghi rõ.',
        en: 'Character pages list messages, stories and archives by Affinity level, from level 1 on. Where the game data has no story for a character yet, the page says so.',
        ja: 'キャラクターページでは、メッセージ、ストーリー、記録を好感度レベル1から順に並べています。ゲームデータにまだストーリーがないキャラクターには、その旨を表示します。',
        ru: 'На страницах персонажей сообщения, истории и архивы разложены по уровню привязанности начиная с первого. Если истории персонажа в данных игры ещё нет, страница об этом говорит.',
        zh: '角色页面按好感度等级列出短信、剧情和档案，从1级开始。游戏数据中暂无剧情的角色会加以说明。'
      },
      {
        vi: 'Coviello đã có Tuyệt Kỹ, trước đây trang nhân vật và trang so sánh bỏ sót.',
        en: 'Coviello has his Ultimate, which his page and the comparison had left out.',
        ja: 'キャラクターページと比較ページの両方で抜けていた、コヴィエロの必殺技を追加しました。',
        ru: 'У Ковьелло появилась сверхспособность, которой не хватало на его странице и в сравнении.',
        zh: '补上了科维耶洛的大招，此前角色页面和对比页面均有遗漏。'
      }
    ],
    link: { href: '/story?kind=moment', label: { vi: 'Xem các khoảnh khắc', en: 'See the moments', ja: 'モーメントを見る', ru: 'Смотреть моменты', zh: '查看动态' } }
  },
  {
    id: 'official-look',
    date: '2026-12-23',
    title: {
      vi: 'Giao diện gần hơn với trang chính thức',
      en: 'A look closer to the official site',
      ja: '公式サイトに近いデザインに',
      ru: 'Вид ближе к официальному сайту',
      zh: '界面更贴近官网风格'
    },
    points: [
      {
        vi: 'Trang nhân vật và Vết Triều có tên lớn mờ sau tranh, đĩa sáng, nét ngắm quanh tên và một chiếc vé ghi số thứ tự trong danh sách. Tranh nhân vật không còn bị phủ mờ.',
        en: 'Character and Tidemark pages have a huge faint name behind the picture, a light disc, fine marks around the name and a ticket with the place in the list. The pictures of the characters are no longer veiled.',
        ja: 'キャラクターと汐痕のページに、画像の背後の大きな文字、明るい円、名前を囲む細い目盛り線、一覧での番号を示すチケットを加えました。キャラクターの立ち絵にかかっていたもやもなくなりました。',
        ru: 'На страницах персонажей и следов прилива за изображением видны огромное бледное имя и светлый диск, вокруг имени — тонкие метки и билет с номером в списке. Изображения персонажей больше не затемнены.',
        zh: '角色与汐痕页面加入了画面后方的大字、明亮圆盘、名字周围的准线，以及标注列表序号的票券。角色立绘不再蒙上一层雾。'
      },
      {
        vi: 'Đầu trang, chân trang và nền có đường đồng mức, chữ chìm và lưới có nút giao.',
        en: 'Page headers, the footer and the background have contour lines, faint lettering and a grid with nodes.',
        ja: 'ページのヘッダー、フッター、背景に、等高線、淡い大きな文字、節点のあるグリッドを加えました。',
        ru: 'В шапках страниц, внизу сайта и на фоне появились горизонтали, бледные надписи и сетка с узлами.',
        zh: '页眉、页脚和背景加入了等高线、淡色大字和带节点的网格。'
      },
      {
        vi: 'Trang chủ đánh số các danh mục, còn tin tức có nhãn đỏ kèm ngày.',
        en: 'The home page numbers its categories, and news entries have a red label with the date.',
        ja: 'ホームのカテゴリに番号が付き、ニュースの各項目には赤いラベルと日付が付きました。',
        ru: 'Категории на главной пронумерованы, у новостей красная метка с датой.',
        zh: '首页的分类加上了编号，资讯条目配有红色标签和日期。'
      },
      {
        vi: 'Dấu hoàn thành, thanh tiến độ và vé phần thưởng theo kiểu trang phần thưởng chính thức.',
        en: 'Done marks, progress bars and reward tickets follow the official rewards page.',
        ja: '完了マーク、進行度バー、報酬チケットは、公式サイトの報酬ページにならったデザインです。',
        ru: 'Отметки о выполнении, полосы прогресса и билеты с наградами сделаны по образцу официальной страницы наград.',
        zh: '完成标记、进度条和奖励票券采用官网奖励页的样式。'
      },
      {
        vi: 'Các mục còn lại (trang bị, Liên Lạc, chiến đấu, sự kiện, cốt truyện, vật phẩm, hướng dẫn) dùng chung kiểu này; trang kẻ địch, màn chơi, vật phẩm, công thức, trang bị và đoạn truyện cũng có vé ghi số thứ tự.',
        en: 'The other sections (equipment, Recruitment, combat, events, story, items, guide) share this look, and the pages of enemies, stages, items, recipes, equipment and story parts have the ticket with the place in the list too.',
        ja: 'ほかのコーナー（装備、スカウト、戦闘、イベント、ストーリー、アイテム、ガイド）も同じデザインにそろえました。敵、ステージ、アイテム、レシピ、装備、ストーリー各話のページにも、番号入りのチケットが付いています。',
        ru: 'Остальные разделы (снаряжение, вербовка, бой, события, сюжет, предметы, руководства) выглядят так же, а на страницах врагов, этапов, предметов, рецептов, снаряжения и частей сюжета тоже есть билет с номером в списке.',
        zh: '其余板块（装备、招募、战斗、活动、剧情、物品、指南）统一采用这一风格；敌人、关卡、物品、配方、装备和剧情段落页面同样配有标注序号的票券。'
      },
      {
        vi: 'Trên điện thoại, đầu trang giờ có tranh cảnh và vé ghi số thứ tự, trang chủ có chiếc vé đỏ, các danh sách có số 01, 02, 03 như trên máy tính.',
        en: 'On phones, page headers now have their scene and the ticket with the place in the list, the home page has its red ticket, and lists have the numbers 01, 02, 03, as on a computer.',
        ja: 'スマホでも、ヘッダーの背景画と番号入りのチケット、ホームの赤いチケット、一覧の01、02、03という番号が、パソコンと同じように表示されるようになりました。',
        ru: 'На телефоне у шапок страниц появились сцена и билет с номером в списке, у главной — красный билет, а у списков — номера 01, 02, 03, как на компьютере.',
        zh: '在手机上，页眉现在也有场景图和标注序号的票券，首页有红色票券，列表有 01、02、03 编号，与电脑端一致。'
      },
      {
        vi: 'Cửa sổ Cài đặt là một chiếc vé hai phần, còn thẻ của bạn ở trang hồ sơ có đường đồng mức và viền ảnh mới.',
        en: 'The Settings window is a ticket in two parts, and your card on the profile page has contour lines and a new frame for the avatar.',
        ja: '設定ウィンドウは二つに分かれたチケットの形になり、プロフィールページにあるあなたのカードには等高線と新しいアイコン枠が付きました。',
        ru: 'Окно настроек — билет из двух частей, а на карточке в профиле есть горизонтали и новая рамка аватара.',
        zh: '设置窗口变为两段式票券，档案页的个人卡片加入了等高线和新的头像边框。'
      }
    ],
    link: { href: '/characters', label: { vi: 'Xem các nhân vật', en: 'See the characters', ja: 'キャラクターを見る', ru: 'Смотреть персонажей', zh: '查看角色' } }
  },
  {
    id: 'texts-and-speed',
    date: '2026-12-23',
    title: {
      vi: 'Soát lại câu chữ cả trang, mở trang nhanh hơn',
      en: 'Texts proofread across the site, pages open faster',
      ja: 'サイト全体の文章を校正、ページの表示も高速化',
      ru: 'Тексты вычитаны по всему сайту, страницы открываются быстрее',
      zh: '全站文本校对，页面打开更快'
    },
    points: [
      {
        vi: 'Kỹ năng, vật phẩm, công thức, thành tựu, nhiệm vụ, sự kiện, hướng dẫn, tin nhắn và các nhãn trên trang được đối chiếu lại với bản tiếng Trung. Hơn 400 chỗ dịch sai, thiếu ý hoặc dùng từ không thống nhất đã được sửa ở bản tiếng Việt, tiếng Anh và nhãn tiếng Trung.',
        en: 'Skills, items, recipes, achievements, missions, events, guides, messages and the labels of the site were compared with the Chinese texts again. More than 400 places that were wrong, incomplete or inconsistent are corrected in Vietnamese, English and the Chinese labels.',
        ja: 'スキル、アイテム、レシピ、アチーブメント、任務、イベント、ガイド、メッセージ、サイト内のラベルを、中国語の原文ともう一度照らし合わせました。ベトナム語と英語の文章、中国語のラベルで、誤訳、訳し漏れ、用語の不統一など400か所以上を修正しています。',
        ru: 'Навыки, предметы, рецепты, достижения, задания, события, руководства, сообщения и надписи сайта ещё раз сверены с китайскими текстами. Во вьетнамской, английской и китайской версиях исправлено более 400 неверных, неполных или несогласованных мест.',
        zh: '技能、物品、配方、成就、任务、活动、指南、消息以及站内标签均已重新对照中文原文校对，修正了越南语、英语文本及中文标签中 400 多处错译、漏译或用词不统一的地方。'
      },
      {
        vi: 'Năm kỹ năng chỉ huy ở trang Thẻ Bài Boong Tàu từng hiện mã thay cho số, giờ hiện đúng số giây và hệ số.',
        en: 'Five commander skills on the Deck Defense page showed codes in place of numbers. They now show the seconds and multipliers.',
        ja: '甲板防衛戦のページで、指揮官スキル5つに数値ではなくコードが表示されていた問題を修正しました。秒数と倍率が正しく表示されます。',
        ru: 'У пяти навыков командира на странице «Обороны палубы» вместо чисел стояли коды. Теперь там секунды и множители.',
        zh: '甲板保卫战页面有五个指挥官技能曾显示代码而非数值，现已正确显示秒数和倍率。'
      },
      {
        vi: 'Mở một nhân vật, Vết Triều, vật phẩm, màn chơi hay đoạn truyện từ danh sách nhanh hơn, rõ nhất trên điện thoại yếu và mạng chậm.',
        en: 'Opening a character, Tidemark, item, stage or story script from its list is faster, most of all on slow phones and connections.',
        ja: '一覧からキャラクター、汐痕、アイテム、ステージ、ストーリーを開く速度が上がりました。性能が控えめなスマホや遅い回線では、特に違いを感じられます。',
        ru: 'Персонажи, следы прилива, предметы, этапы и сценарии открываются из списков быстрее, особенно на слабых телефонах и медленном соединении.',
        zh: '从列表打开角色、汐痕、物品、关卡或剧情更快，在性能较弱的手机和较慢的网络上尤为明显。'
      },
      {
        vi: 'Khi bạn đọc tới cuối một phần truyện, phần kế tiếp đã được tải sẵn nên mở ra gần như ngay. Máy bật chế độ tiết kiệm dữ liệu thì không tải trước.',
        en: 'When you reach the end of a story part, the next one is already loaded and opens almost at once. With data saver on, nothing is loaded ahead.',
        ja: 'ストーリーを終わりまで読むころには次の話が読み込み済みになっていて、ほぼ一瞬で開けます。データセーバーがオンのときは先読みしません。',
        ru: 'Когда вы дочитываете часть сюжета, следующая уже загружена и открывается почти сразу. При включённой экономии трафика ничего заранее не загружается.',
        zh: '读到一段剧情的结尾时，下一段已提前载入，几乎可以立即打开。开启省流量模式时不会提前载入。'
      },
      {
        vi: 'Tìm kiếm nay khớp với đúng các chương truyện đang hiện ở trang nhân vật.',
        en: 'Search now matches the story chapters as the character pages show them.',
        ja: '検索でヒットするストーリーの章が、キャラクターページの表示と一致するようになりました。',
        ru: 'Поиск находит главы историй в том виде, в каком их показывают страницы персонажей.',
        zh: '搜索现在匹配角色页面实际显示的故事章节。'
      }
    ]
  },
  {
    id: 'story-proofread',
    date: '2026-12-23',
    title: {
      vi: 'Cốt truyện được đọc soát lại từng câu',
      en: 'The story, proofread line by line',
      ja: 'ストーリーを一文ずつ校正',
      ru: 'Сюжет вычитан построчно',
      zh: '剧情逐句校对'
    },
    points: [
      {
        vi: 'Toàn bộ 117 kịch bản, lời thoại nhân vật, tin nhắn, bài đăng và tóm tắt đã được đọc lại cùng bản tiếng Trung. Hơn 260 câu được sửa: sai nghĩa, sai người được nhắc tới, xưng hô không khớp và tên gọi chưa thống nhất.',
        en: 'All 117 scripts, the voice lines, messages, posts and summaries were read again next to the Chinese. More than 260 texts are corrected: wrong meanings, the wrong person meant, and names that differed from place to place.',
        ja: '全117本のシナリオと、キャラクターボイス、メッセージ、モーメント、あらすじを、中国語と照らし合わせて読み直しました。誤訳、人物の取り違え、呼び方や訳名の不統一など、260か所以上の訳文を修正しています。',
        ru: 'Все 117 сценариев, реплики, сообщения, записи и пересказы заново прочитаны рядом с китайским текстом. Исправлено более 260 текстов: неверный смысл, не тот человек и имена, которые отличались от места к месту.',
        zh: '对照中文重新通读了全部 117 份剧本、角色语音、短信、动态和剧情摘要，修正 260 多处译文，包括误译、指代错误、称呼不一致和译名不统一。'
      },
      {
        vi: 'Năm chỗ ghi nhầm người nói đã đúng: câu "Vụ giết người?" ở màn 2-1 là của Severin, hai tin nhắn cuối về hộp thuốc của Joshua về đúng bên, người hỏi tên cậu bé ở màn 1-1 là bạn, câu đùa về chiều cao của Opray ở đoạn mở đầu cũ cũng là của bạn, và người kể truyền thuyết Atlas là Serval.',
        en: 'Five places with the wrong speaker are right now: "Murders?" in stage 2-1 is said by Severin, the last two messages about Joshua\'s first-aid kit are on the right sides, you are the one who asks the boy for his name in stage 1-1 and who jokes about Opray\'s height in the older opening, and Serval tells the legend of Atlas.',
        ja: '話し手の誤りを5か所修正しました。2-1の「殺人事件？」はセヴェリンのセリフです。ジョシュアの救急箱についての最後のメッセージ2件は、正しい側に表示されます。1-1で少年に名前を尋ねるのも、旧版の冒頭でオプレイの身長をからかうのも、あなたです。アトラスの伝説を語るのはサーバルです。',
        ru: 'Исправлены пять мест, где был указан не тот говорящий: «Убийства?» на этапе 2-1 произносит Северин, два последних сообщения об аптечке Джошуа стоят на своих сторонах, имя мальчика на этапе 1-1 спрашиваете вы, о росте Опрея в старом вступлении шутите тоже вы, а легенду об Атласе рассказывает Сервал.',
        zh: '更正了五处说话人：2-1 中的“凶杀案？”出自西维林；与约书亚关于医药箱的最后两条短信已归到正确的一方；1-1 中询问少年名字的是你；旧版开头调侃奥普雷身高的也是你；讲述阿特拉斯传说的是瑟瓦尔。'
      },
      {
        vi: 'Xưng hô với bạn đã thống nhất: Opray và bạn luôn là "tớ - cậu", còn bản tiếng Anh không gọi bạn là "he" nữa.',
        en: 'You are addressed the same way everywhere: Opray and you are close friends in every Vietnamese line, and the English no longer calls you "he".',
        ja: 'あなたの呼ばれ方を統一しました。ベトナム語では、あなたとオプレイが常に親友らしい口調で話します。英語でも、あなたを「he」と呼ばなくなりました。',
        ru: 'К вам везде обращаются одинаково: во всех вьетнамских репликах вы с Опреем близкие друзья, а английский текст больше не называет вас «он».',
        zh: '对你的称呼已统一：越南语中你与奥普雷始终以好友口吻相称，英语中也不再用“he”指代你。'
      }
    ]
  },
  {
    id: 'right-face-for-every-line',
    date: '2026-12-23',
    title: {
      vi: 'Cốt truyện: đúng người nói, đúng ảnh',
      en: 'Story: the right face for every line',
      ja: 'ストーリー：セリフ、話し手、アイコンが一致',
      ru: 'Сюжет: у каждой реплики правильное лицо',
      zh: '剧情：台词、说话人与头像一致'
    },
    points: [
      {
        vi: 'Màn 0-1 luôn mang tên "Người Dẫn Lối", kể cả khi bạn đã đặt tên riêng trong hồ sơ.',
        en: 'Stage 0-1 is always called "Navigator", also when your profile has a name of your own.',
        ja: 'ステージ0-1のタイトルは、プロフィールで自分の名前を設定していても、常に「ナビゲーター」と表示されます。',
        ru: 'Этап 0-1 всегда называется «Навигатор», даже если в профиле указано ваше имя.',
        zh: '关卡 0-1 始终显示为“领航者”，即使你在个人资料中设置了自己的名字。'
      },
      {
        vi: 'Đã đối chiếu mọi câu của người chưa lộ tên ("???") trong 117 kịch bản. Vài câu ở màn 0-1, 1-1 và 1-14 mang ảnh của nhân vật khác, nay đã đúng.',
        en: 'Every line of somebody still unnamed ("???") in the 117 scripts was checked. A few lines of stages 0-1, 1-1 and 1-14 had the portrait of another character; they are right now.',
        ja: '117本のシナリオで、名前がまだ明かされていない人物（「？？？」）のセリフをすべて確認しました。0-1、1-1、1-14の一部のセリフに別のキャラクターのアイコンが付いていたため、修正しました。',
        ru: 'Проверена каждая реплика ещё не названных персонажей («???») в 117 сценариях. У нескольких реплик этапов 0-1, 1-1 и 1-14 стоял чужой портрет, теперь всё верно.',
        zh: '核对了 117 份剧本中所有未露名者（“？？？”）的台词。0-1、1-1 和 1-14 有几句配了其他角色的头像，现已更正。'
      },
      {
        vi: 'Ở màn 0-1, lời của bạn nằm bên phải với ảnh đại diện của bạn, ngay cả khi trò chơi còn ghi "???".',
        en: 'In stage 0-1 your own lines stand on the right with your avatar, even while the game still calls you "???".',
        ja: '0-1では、ゲーム内の表記がまだ「？？？」のときでも、あなたのセリフが右側にあなたのアイコン付きで表示されます。',
        ru: 'На этапе 0-1 ваши реплики стоят справа с вашим аватаром, даже пока игра называет вас «???».',
        zh: '在 0-1 中，你的台词显示在右侧并配上你的头像，即使游戏里还写着“？？？”。'
      }
    ]
  },
  {
    id: 'names-in-full',
    date: '2026-12-23',
    title: {
      vi: 'Tên hiện đủ, thẻ không còn bị bóp hẹp',
      en: 'Names in full, no more squeezed cards',
      ja: '名前を省略せずに表示、カードも窮屈でなくなりました',
      ru: 'Полные названия, карточки больше не сжаты',
      zh: '名称完整显示，卡片不再过窄'
    },
    points: [
      {
        vi: 'Tên Vết Triều ở trang danh sách và trang chủ xuống dòng thay vì bị cắt bằng dấu ba chấm.',
        en: 'Tidemark names on the list and the home page wrap onto a new line instead of ending in an ellipsis.',
        ja: '一覧ページとホームの汐痕の名前は、省略記号で途切れず、折り返して表示されるようになりました。',
        ru: 'Названия следов прилива в списке и на главной переносятся на новую строку, а не обрываются многоточием.',
        zh: '列表页和首页的汐痕名称会换行显示，不再以省略号截断。'
      },
      {
        vi: 'Dự tính nguyên liệu: tên nguyên liệu hiện đủ cả phần Sơ Cấp, Trung Cấp, Cao Cấp.',
        en: 'Material estimate: the names of the materials are shown in full, including their tier.',
        ja: '素材の見積もり：素材の名前が、初級・中級・上級の区別も含めてすべて表示されます。',
        ru: 'Расчёт материалов: названия материалов показаны полностью, вместе с уровнем.',
        zh: '材料预估：材料名称完整显示，包括初级、中级、高级。'
      },
      {
        vi: 'Trang nhân vật trên máy tính bảng và laptop nhỏ: trang phục, lời thoại và truyện xếp số cột theo chỗ trống thật, dễ đọc hơn.',
        en: 'Character pages on tablets and small laptops: outfits, voice lines and stories use as many columns as there is room for, which is easier to read.',
        ja: 'タブレットや小型ノートパソコンでのキャラクターページ：衣装、ボイス、ストーリーが画面の広さに合った列数で並び、読みやすくなりました。',
        ru: 'Страницы персонажей на планшетах и небольших ноутбуках: наряды, реплики и истории занимают столько колонок, сколько помещается, читать удобнее.',
        zh: '平板和小屏笔记本上的角色页面：服装、语音和剧情按实际空间排列列数，更易阅读。'
      }
    ]
  },
  {
    id: 'every-screen',
    date: '2026-12-23',
    title: {
      vi: 'Giao diện vừa với nhiều loại màn hình hơn',
      en: 'The site fits many more kinds of screens',
      ja: 'より多くの種類の画面に対応',
      ru: 'Сайт подходит для гораздо большего числа экранов',
      zh: '界面适配更多类型的屏幕'
    },
    points: [
      {
        vi: 'Màn hình 2K, siêu rộng, 4K và cửa sổ trải hai màn hình: danh sách có thêm cột, chữ lớn hơn trên màn 4K và TV.',
        en: '2K, ultrawide and 4K screens and windows across two monitors: lists have more columns, and text is larger on 4K screens and televisions.',
        ja: '2K、ウルトラワイド、4K、2台のモニターにまたがるウィンドウ：一覧の列数が増え、4K画面とテレビでは文字が大きくなりました。',
        ru: 'Экраны 2K, 4K, сверхширокие и окна на двух мониторах: в списках больше колонок, а на 4K и телевизорах крупнее текст.',
        zh: '2K、超宽屏、4K 以及横跨两台显示器的窗口：列表列数更多，4K 屏幕和电视上的文字更大。'
      },
      {
        vi: 'Màn hình thấp (điện thoại xoay ngang, màn ngoài của máy gập, màn phụ dẹt): thanh trên cùng và thanh mục không còn che nội dung khi cuộn.',
        en: 'Short screens (phones on their side, cover screens of folding phones, strip displays): the top bar and the section bars no longer cover the page while scrolling.',
        ja: '高さの低い画面（横向きのスマホ、折りたたみスマホのカバー画面、細長いサブディスプレイ）：スクロール中に、内容が上部のバーやセクションバーに隠れなくなりました。',
        ru: 'Низкие экраны (телефон на боку, внешний экран складного телефона, дополнительные дисплеи): верхняя панель и панели разделов не закрывают страницу при прокрутке.',
        zh: '较矮的屏幕（横屏手机、折叠手机外屏、长条副屏）：滚动时顶栏和分区栏不再遮挡内容。'
      },
      {
        vi: 'Điện thoại gập đang gập nửa: các cột và bảng chỉ số tránh đường gập. Trang cũng vừa với màn hình đồng hồ.',
        en: 'Folding phones while half folded: columns and stat tables keep clear of the fold. Pages also fit on watches.',
        ja: '半分に折った状態の折りたたみスマホ：段組みとステータス表が折り目を避けて表示されます。スマートウォッチの画面にも対応しました。',
        ru: 'Полусложенные складные телефоны: колонки и таблицы характеристик не попадают на сгиб. Страницы помещаются и на экране часов.',
        zh: '折叠手机半折时：分栏和属性表会避开折痕。页面也能适配手表屏幕。'
      },
      {
        vi: 'Máy gập đang mở, máy tính bảng và điện thoại xoay ngang: trang nhân vật và Vết Triều đặt tranh và bảng Cấp cạnh nhau.',
        en: 'Opened folding phones, tablets and phones on their side: character and Tidemark pages show the art and the levels side by side.',
        ja: '開いた状態の折りたたみスマホ、タブレット、横向きのスマホ：キャラクターと汐痕のページで、イラストとレベルのパネルが横に並びます。',
        ru: 'Раскрытые складные телефоны, планшеты и телефоны на боку: на страницах персонажей и следов прилива арт и уровни стоят рядом.',
        zh: '展开的折叠手机、平板和横屏手机：角色与汐痕页面将立绘和等级面板并排显示。'
      },
      {
        vi: 'Nhiệm vụ và Cửa hàng xếp hai hàng cạnh nhau trên màn hình siêu rộng, nên tên và giá trị không còn cách nhau quá xa. Hàng đang trỏ chuột trong bảng được tô nền.',
        en: 'Missions and Shops put two rows side by side on ultrawide screens, so a name and its value are no longer far apart. The table row under the pointer is highlighted.',
        ja: 'ウルトラワイド画面では、任務とショップが1行に2件ずつ並び、名前と数値が離れすぎなくなりました。表では、マウスを重ねた行が強調表示されます。',
        ru: 'На сверхширокий экран задания и магазины выводят по две строки рядом, чтобы название и значение не расходились далеко. Строка таблицы под курсором подсвечивается.',
        zh: '超宽屏上，任务与商店每行并排显示两条，名称与数值不再相距过远。表格中鼠标所指的行会高亮。'
      },
      {
        vi: 'Chế độ tương phản cao của hệ điều hành: thanh kéo và mục đang chọn hiện rõ. Khi in, trang dùng nền sáng và bỏ các thanh điều hướng.',
        en: 'High-contrast mode of the operating system: sliders and chosen items are clearly visible. Printed pages use light colours and leave out the navigation bars.',
        ja: 'OSのハイコントラストモードで、スライダーと選択中の項目がはっきり見えるようになりました。印刷時は明るい配色になり、ナビゲーションバーは省かれます。',
        ru: 'Режим высокой контрастности системы: ползунки и выбранное хорошо видны. Для печати страницы используют светлые цвета и не выводят панели навигации.',
        zh: '系统高对比度模式下，滑块和已选项目清晰可见。打印时页面使用浅色并省去导航栏。'
      },
      {
        vi: 'So sánh nhân vật: bảng chỉ số của hai nhân vật vừa trọn màn hình điện thoại, không phải kéo ngang.',
        en: 'Compare characters: the stat table of two characters fits a phone screen without scrolling sideways.',
        ja: 'キャラクター比較：2人のステータス表がスマホの画面に収まり、横にスクロールする必要がなくなりました。',
        ru: 'Сравнение персонажей: таблица характеристик двух персонажей помещается на экран телефона без прокрутки вбок.',
        zh: '角色对比：两名角色的属性表在手机上完整显示，无需左右滑动。'
      },
      {
        vi: 'Đoạn văn dừng ở khoảng 100 ký tự mỗi dòng để dễ đọc trên màn hình rộng. Bảng Cài Đặt không còn bị cắt mép trên điện thoại hẹp.',
        en: 'Running text stops at about 100 characters a line, easier to read on wide screens. The settings are no longer cut off on narrow phones.',
        ja: '本文は1行およそ100文字で折り返され、広い画面でも読みやすくなりました。幅の狭いスマホで設定パネルが途切れることもなくなりました。',
        ru: 'Сплошной текст ограничен примерно 100 знаками в строке, на широком экране его легче читать. Окно настроек больше не обрезается на узких телефонах.',
        zh: '正文每行约 100 个字符即换行，宽屏上更易阅读。设置面板在窄屏手机上不再被裁切。'
      }
    ]
  },
  {
    id: 'recently-viewed',
    date: '2026-12-23',
    title: {
      vi: 'Ô tìm kiếm gợi lại các trang vừa xem',
      en: 'The search box remembers what you opened last',
      ja: '検索ボックスに最近見た内容を表示',
      ru: 'Поиск помнит, что вы открывали последним',
      zh: '搜索框会显示最近浏览的内容'
    },
    points: [
      {
        vi: 'Bấm vào ô tìm kiếm khi chưa gõ gì sẽ thấy những nhân vật, vật phẩm, màn chơi... bạn vừa xem. Tìm kiếm nhanh (Ctrl+K) cũng vậy.',
        en: 'Click the search box before typing to see the characters, items, stages and so on you opened last. The quick search (Ctrl+K) does the same.',
        ja: '文字を入力する前に検索ボックスをクリックすると、最近開いたキャラクター、アイテム、ステージなどが表示されます。クイック検索（Ctrl+K）でも同じです。',
        ru: 'Нажмите на строку поиска до ввода текста, чтобы увидеть недавно открытых персонажей, предметы, этапы и прочее. Быстрый поиск (Ctrl+K) делает то же самое.',
        zh: '在输入前点击搜索框，即可看到最近打开的角色、物品、关卡等。快速搜索（Ctrl+K）也是如此。'
      },
      {
        vi: 'Danh sách chỉ lưu trên trình duyệt này và có nút xóa.',
        en: 'The list is kept in this browser only and has a button to clear it.',
        ja: 'この一覧はこのブラウザだけに保存され、ボタン一つで消去できます。',
        ru: 'Список хранится только в этом браузере, его можно очистить кнопкой.',
        zh: '该列表仅保存在此浏览器中，并可一键清空。'
      }
    ]
  },
  {
    id: 'compare-skill-levels',
    date: '2026-12-23',
    title: {
      vi: 'So sánh nhân vật: chọn cấp Kỹ Năng để xem hệ số',
      en: 'Compare characters: multipliers at any skill level',
      ja: 'キャラクター比較：スキルレベルを選んで倍率を確認',
      ru: 'Сравнение персонажей: множители на любом уровне навыка',
      zh: '角色对比：可选择技能等级查看倍率'
    },
    points: [
      {
        vi: 'Phần Kỹ Năng của trang so sánh có ô chọn cấp; mỗi Kỹ Năng hiện hệ số chính và hệ số phụ ở cấp đó.',
        en: 'The skills of the comparison have a level to choose; each skill shows its main and secondary multiplier at that level.',
        ja: '比較ページのスキル欄でレベルを選べるようになりました。各スキルについて、そのレベルでの主倍率と副倍率が表示されます。',
        ru: 'У навыков в сравнении можно выбрать уровень; для каждого показаны основной и дополнительный множители на этом уровне.',
        zh: '对比页面的技能部分可选择等级，每个技能显示该等级的主倍率与副倍率。'
      },
      {
        vi: 'Trang có thanh chuyển nhanh tới chỉ số và Kỹ Năng; trên điện thoại ô chọn nhân vật xếp bốn cột.',
        en: 'A bar jumps to the stats and the skills; on phones the characters stand in four columns.',
        ja: 'ステータスとスキルへ直接移動できるジャンプバーを追加しました。スマホではキャラクターが4列で並びます。',
        ru: 'Панель ведёт к характеристикам и навыкам; на телефоне персонажи стоят в четыре колонки.',
        zh: '新增跳转栏，可直达属性与技能；手机上角色改为四列显示。'
      }
    ],
    link: { href: '/compare', label: { vi: 'Mở So sánh nhân vật', en: 'Compare characters', ja: 'キャラクター比較を開く', ru: 'Сравнить персонажей', zh: '打开角色对比' } }
  },
  {
    id: 'planner-list',
    date: '2026-12-23',
    title: {
      vi: 'Kế hoạch bồi dưỡng: sao chép danh sách còn thiếu, gọn hơn trên điện thoại',
      en: 'Upgrade planner: copy the missing list, shorter on phones',
      ja: '育成プラン：不足リストをコピー、スマホではよりコンパクトに',
      ru: 'План развития: копирование недостающего, короче на телефоне',
      zh: '培养规划：复制所缺清单，手机上更紧凑'
    },
    points: [
      {
        vi: 'Nút sao chép ở phần Tổng nguyên liệu cho danh sách còn thiếu ở dạng chữ, tiện dán vào ghi chú hoặc tin nhắn.',
        en: 'A copy button at the material totals gives the missing list as plain text, ready for a note or a chat.',
        ja: '素材の合計にあるコピーボタンで、不足分のリストをテキスト形式でコピーできます。メモやチャットにそのまま貼り付けられます。',
        ru: 'Кнопка у итога по материалам копирует список недостающего обычным текстом, готовым для заметки или чата.',
        zh: '材料总计处的复制按钮可将所缺清单复制为纯文本，方便粘贴到笔记或聊天中。'
      },
      {
        vi: 'Trang có thanh chuyển nhanh tới mục tiêu, tổng nguyên liệu và nơi lấy.',
        en: 'A bar jumps to the goals, the totals and the places to get materials.',
        ja: '目標、素材の合計、入手場所へ直接移動できるジャンプバーを追加しました。',
        ru: 'Панель ведёт к целям, итогам и местам добычи материалов.',
        zh: '新增跳转栏，可直达目标、材料总计和获取地点。'
      },
      {
        vi: 'Trên điện thoại, ô chọn nhân vật xếp bốn cột và nguyên liệu xếp hai cột.',
        en: 'On phones the characters stand in four columns and the materials in two.',
        ja: 'スマホでは、キャラクターが4列、素材が2列で並びます。',
        ru: 'На телефоне персонажи стоят в четыре колонки, материалы — в две.',
        zh: '手机上角色改为四列、材料改为两列显示。'
      }
    ],
    link: { href: '/planner', label: { vi: 'Mở Kế hoạch bồi dưỡng', en: 'Open the planner', ja: '育成プランを開く', ru: 'Открыть план развития', zh: '打开培养规划' } }
  },
  {
    id: 'empty-results',
    date: '2026-12-23',
    title: {
      vi: 'Lọc không ra kết quả: có lối quay lại và tìm toàn trang',
      en: 'When a filter finds nothing: a way back and a site-wide search',
      ja: '絞り込み結果が0件のとき：ワンタップで解除、またはサイト全体を検索',
      ru: 'Если фильтр ничего не нашёл: шаг назад и поиск по всему сайту',
      zh: '筛选无结果时：一键清除或全站搜索'
    },
    points: [
      {
        vi: 'Khi bộ lọc không khớp mục nào, trang có nút xóa bộ lọc và nút tìm chính từ đó trên toàn trang web.',
        en: 'When nothing matches a filter, the page offers a button to clear it and one to search the whole site for the same words.',
        ja: '絞り込みに一致するものがない場合、条件を解除するボタンと、同じ言葉でサイト全体を検索するボタンが表示されます。',
        ru: 'Когда под фильтр ничего не подходит, страница предлагает сбросить его или искать те же слова по всему сайту.',
        zh: '当筛选没有匹配项时，页面会提供清除筛选的按钮，以及用相同词语进行全站搜索的按钮。'
      },
      {
        vi: 'Tìm kiếm trong một loại mà không có kết quả sẽ cho biết các loại khác có bao nhiêu.',
        en: 'A search within one type that finds nothing tells you how many results the other types have.',
        ja: '特定の種類に絞った検索で結果がない場合、ほかの種類に何件あるかをお知らせします。',
        ru: 'Если поиск по одному типу ничего не дал, вы увидите, сколько результатов у других типов.',
        zh: '在某一类型中搜索无结果时，会提示其他类型有多少条结果。'
      },
      {
        vi: 'Trên điện thoại và máy tính bảng, chân trang nằm sát đáy màn hình ở các trang ngắn.',
        en: 'On phones and tablets the footer of short pages now sits at the bottom of the screen.',
        ja: 'スマホとタブレットで、短いページのフッターが画面の一番下に収まるようになりました。',
        ru: 'На телефонах и планшетах нижняя часть коротких страниц стоит у нижнего края экрана.',
        zh: '在手机和平板上，较短页面的页脚现在紧贴屏幕底部。'
      }
    ],
    link: { href: '/search', label: { vi: 'Mở Tìm kiếm', en: 'Open Search', ja: '検索を開く', ru: 'Открыть поиск', zh: '打开搜索' } }
  },
  {
    id: 'full-texts-on-phones',
    date: '2026-12-23',
    title: {
      vi: 'Hết chữ bị cắt trên điện thoại, tìm màn theo kẻ địch',
      en: 'No more cut-off names on phones, find stages by enemy',
      ja: 'スマホでも名前が途切れず、ステージを敵の名前で探せます',
      ru: 'Названия на телефоне больше не обрезаны, этапы можно искать по врагу',
      zh: '手机上名称不再被截断，可按敌人查找关卡'
    },
    points: [
      {
        vi: 'Tên nguyên liệu, trang bị, phần thưởng và đoạn trích tìm kiếm hiện đủ thay vì bị cắt giữa chừng.',
        en: 'Names of materials, equipment and rewards, and the lines quoted by the search, are shown in full instead of being cut off.',
        ja: '素材、装備、報酬の名前と、検索結果に引用されるセリフが、途切れずすべて表示されるようになりました。',
        ru: 'Названия материалов, снаряжения и наград, а также строки, найденные поиском, показаны целиком.',
        zh: '材料、装备、奖励的名称以及搜索引用的句子现在完整显示，不再被截断。'
      },
      {
        vi: 'Trang bộ trang bị trên điện thoại: món đang chọn nằm ngay trên danh sách, bấm là thấy chỉ số đổi.',
        en: 'Equipment sets on phones: the chosen piece stands above the list, so a tap shows its stats at once.',
        ja: 'スマホの装備セットのページ：選んだ部位が一覧の上に表示され、タップするとすぐにステータスの変化がわかります。',
        ru: 'Комплекты снаряжения на телефоне: выбранный предмет стоит над списком, его характеристики видны сразу после нажатия.',
        zh: '手机上的装备套装页面：所选部件显示在列表上方，点击后立即看到属性变化。'
      },
      {
        vi: 'Danh sách Màn chơi tìm được theo tên kẻ địch. Ô lọc ở các trang khớp từ đầu mỗi chữ, ít kết quả lạc hơn.',
        en: 'The Stages list can be searched by enemy. The filters of all pages match words from their beginning, with fewer stray results.',
        ja: 'ステージ一覧を敵の名前で検索できます。各ページの絞り込みは単語の先頭から照合するようになり、無関係な結果が減りました。',
        ru: 'В списке этапов можно искать по врагу. Фильтры на всех страницах сопоставляют слова с начала, поэтому лишних результатов меньше.',
        zh: '关卡列表可按敌人名称搜索。各页面的筛选框从词首开始匹配，减少无关结果。'
      },
      {
        vi: 'Ô đánh dấu ở Nhiệm vụ, Thành tựu và Tổng tài nguyên có vùng bấm rộng hơn trên màn hình cảm ứng.',
        en: 'The check boxes of Missions, Achievements and the resource totals are easier to hit on touch screens.',
        ja: '任務、アチーブメント、全資源の合計ページのチェックボックスが、タッチ画面で押しやすくなりました。',
        ru: 'По флажкам заданий, достижений и ресурсов за всю игру легче попасть пальцем.',
        zh: '任务、成就与资源总计页面的勾选框在触摸屏上更容易点中。'
      }
    ],
    link: { href: '/stages', label: { vi: 'Mở Màn chơi', en: 'Open Stages', ja: 'ステージを開く', ru: 'Открыть этапы', zh: '打开关卡' } }
  },
  {
    id: 'shorter-lists',
    date: '2026-12-23',
    title: {
      vi: 'Trang dài gọn lại, dễ tìm hơn trên điện thoại',
      en: 'Long pages are shorter and easier to scan on phones',
      ja: '長いページを短くまとめ、スマホで見やすく',
      ru: 'Длинные страницы на телефоне короче и нагляднее',
      zh: '长页面更简短，手机上更易浏览'
    },
    points: [
      {
        vi: 'Hướng dẫn & cơ chế mở ra như một mục lục: bấm vào chủ đề để đọc, hoặc mở tất cả. Khi tìm kiếm, chủ đề khớp tự mở.',
        en: 'Guides & Mechanics now opens as an index: tap a topic to read it, or open them all. A search opens the topics it finds.',
        ja: '「ガイド・仕組み」ページが目次形式になりました。項目をタップして読むことも、すべて展開することもできます。検索すると、一致した項目が自動で開きます。',
        ru: '«Руководства и механики» открываются как оглавление: нажмите на тему, чтобы прочитать её, или разверните все сразу. Поиск сам открывает найденные темы.',
        zh: '引导与机制页面改为目录形式：点击主题即可阅读，也可全部展开。搜索时会自动展开匹配的主题。'
      },
      {
        vi: 'Vật phẩm có thanh chuyển nhanh tới từng nhóm. Danh sách Vật phẩm và Kẻ địch xếp hai cột trên điện thoại.',
        en: 'Items has a bar to jump to each group. The Items and Enemies lists have two columns on phones.',
        ja: 'アイテムページに、各グループへのジャンプバーを追加しました。スマホでは、アイテムと敵の一覧が2列になります。',
        ru: 'В «Предметах» есть панель для перехода к группам. Списки предметов и врагов на телефоне идут в две колонки.',
        zh: '物品页面新增分组跳转栏；手机上物品与敌人列表改为两列显示。'
      },
      {
        vi: 'Ở trang màn chơi, các món trang bị rơi cùng tỷ lệ được gộp thành một dòng, bấm để xem đủ.',
        en: 'On stage pages, equipment that drops at the same chance is one line; tap it to see every piece.',
        ja: 'ステージページでは、ドロップ率が同じ装備を1行にまとめました。タップするとすべて確認できます。',
        ru: 'На страницах этапов снаряжение с одинаковым шансом выпадения собрано в одну строку; нажмите, чтобы увидеть все предметы.',
        zh: '关卡页面将掉落概率相同的装备合并为一行，点击可查看全部。'
      }
    ],
    link: { href: '/guide', label: { vi: 'Mở Hướng dẫn', en: 'Open the guides', ja: 'ガイド・仕組みを開く', ru: 'Открыть руководства', zh: '打开引导与机制' } }
  },
  {
    id: 'whole-script-search',
    date: '2026-12-23',
    title: {
      vi: 'Tìm được mọi câu thoại, ẩn truyện đã đọc',
      en: 'Search every line of dialogue, hide what you have read',
      ja: 'すべてのセリフを検索、既読のストーリーは非表示に',
      ru: 'Поиск по каждой реплике, прочитанное можно скрыть',
      zh: '可搜索全部台词，可隐藏已读剧情'
    },
    points: [
      {
        vi: 'Tìm kiếm nay quét hết từng đoạn truyện (trước đây chỉ phần đầu của các đoạn dài) và trích đúng câu có từ khóa.',
        en: 'Search now reads every story script to the end (long ones used to be cut short) and quotes the line your words are in.',
        ja: '検索がストーリーの全文を対象にするようになりました（以前は、長いストーリーは前半しか収録されていませんでした）。検索語を含む文もそのまま引用されます。',
        ru: 'Поиск просматривает каждый сценарий до конца (раньше длинные обрезались) и приводит строку, где нашлись ваши слова.',
        zh: '搜索现在覆盖每段剧情的全部内容（以前较长的剧情只收录前半部分），并直接引用关键词所在的句子。'
      },
      {
        vi: 'Từ khóa khớp từ đầu mỗi chữ, cụm từ liền nhau được xếp trước: gõ "tuong ot" ra ngay các câu có tương ớt.',
        en: 'Words match from their beginning and whole phrases come first, so short words no longer turn up inside longer ones.',
        ja: '検索語は単語の先頭から照合され、語句がそのまま続けて出てくる結果が優先されます。短い言葉が、長い単語の途中に誤って一致することもなくなりました。',
        ru: 'Слова сопоставляются с начала, целые фразы стоят первыми, поэтому короткие слова больше не находятся внутри длинных.',
        zh: '关键词从词首开始匹配，连续出现的短语优先显示，短词不再误中较长单词的中间部分。'
      },
      {
        vi: 'Trang Cốt truyện ẩn được các đoạn đã đọc và cho biết đã đọc bao nhiêu trong mỗi chương; thư của nhân vật có tên dễ hiểu.',
        en: 'The Story page can hide what you have read and shows your progress in each chapter; letters have readable titles.',
        ja: 'ストーリーページで既読の内容を非表示にでき、章ごとにどこまで読んだかも表示されます。キャラクターからの手紙には、わかりやすいタイトルが付きました。',
        ru: 'На странице сюжета можно скрыть прочитанное и увидеть прогресс каждой главы; у писем понятные названия.',
        zh: '剧情页面可隐藏已读内容，并显示每章的阅读进度；角色来信有了清晰的标题。'
      },
      {
        vi: 'Trang nguyên liệu nâng cấp có ô nhập số đang có, dùng chung với Kế hoạch bồi dưỡng.',
        en: 'Pages of upgrade materials have a field for the amount you own, shared with the upgrade planner.',
        ja: '育成素材のページに所持数を入力できます。入力した数は育成プランと共通です。',
        ru: 'На страницах материалов развития есть поле для ваших запасов, общее с планом развития.',
        zh: '培养材料页面可填写持有数量，与培养规划共用。'
      },
      {
        vi: 'Trang Điện thoại xếp sinh nhật theo ngày gần nhất, kèm số ngày còn lại.',
        en: 'The Phone page lists birthdays by the next one to come, with the days left.',
        ja: '通信機ページでは、誕生日が近い順に並び、残り日数が表示されます。',
        ru: 'Страница «Телефон» перечисляет дни рождения начиная с ближайшего и показывает, сколько дней осталось.',
        zh: '手机页面按最近的生日排序，并显示剩余天数。'
      }
    ],
    link: { href: '/search', label: { vi: 'Mở Tìm kiếm', en: 'Open Search', ja: '検索を開く', ru: 'Открыть поиск', zh: '打开搜索' } }
  },
  {
    id: 'search-marks',
    date: '2026-12-23',
    title: {
      vi: 'Tìm kiếm rõ hơn, đọc truyện tiếp từ chỗ dở',
      en: 'Clearer search, story scripts that remember your place',
      ja: '検索がより見やすく、ストーリーは前回の続きから',
      ru: 'Более понятный поиск, сценарии помнят место чтения',
      zh: '搜索更清晰，剧情可从上次位置继续'
    },
    points: [
      {
        vi: 'Trang Tìm kiếm tô sáng phần khớp với từ khóa và không lặp lại câu thoại hai lần.',
        en: 'The Search page highlights what matches your words and no longer shows a line of dialogue twice.',
        ja: '検索ページで検索語に一致する部分が強調表示され、同じセリフが重複して出ることもなくなりました。',
        ru: 'Страница поиска выделяет совпадения и больше не показывает одну реплику дважды.',
        zh: '搜索页面会高亮与关键词匹配的部分，台词也不再重复显示。'
      },
      {
        vi: 'Danh sách nhân vật có thêm bộ lọc loại sát thương; trang nhân vật có nút So sánh với nhân vật khác, giữ nguyên cấp đang xem.',
        en: 'The character list can be filtered by damage type; a character page has a button to compare with others at the level you are looking at.',
        ja: 'キャラクター一覧に、ダメージタイプでの絞り込みを追加しました。キャラクターページには、表示中のレベルのまま比較できるボタンを追加しました。',
        ru: 'Список персонажей можно отфильтровать по типу урона, а на странице персонажа есть кнопка сравнения с другими на выбранном уровне.',
        zh: '角色列表新增伤害类型筛选；角色页面新增对比按钮，并保留当前查看的等级。'
      },
      {
        vi: 'Mở lại một đoạn truyện đang đọc dở sẽ có nút tới đúng chỗ đã dừng.',
        en: 'Opening a story script you left halfway offers a button to where you stopped.',
        ja: '読みかけのストーリーをもう一度開くと、前回の位置へワンタップで移動できます。',
        ru: 'Если вы бросили сценарий на середине, при открытии появится кнопка перехода к месту остановки.',
        zh: '重新打开未读完的剧情时，可一键跳到上次停下的位置。'
      },
      {
        vi: 'Trang Cấp người chơi tính thêm tổng Nguyên Khí nhận khi lên cấp trong khoảng đã chọn.',
        en: 'The Player Level page also adds up the Vigor you receive between the two levels you choose.',
        ja: 'プレイヤーレベルのページで、選んだレベル区間のレベルアップでもらえる元気の合計もわかります。',
        ru: 'Страница «Уровень игрока» считает и бодрость, полученную между двумя выбранными уровнями.',
        zh: '玩家等级页面会合计所选等级区间内升级获得的元气值。'
      },
      {
        vi: 'Các mục gập mở dùng chung một kiểu mũi tên; trang Hướng dẫn và Thẻ Bài Boong Tàu không còn khung trống dài.',
        en: 'Everything that folds out has the same arrow; the Guides & Mechanics and Deck Defense pages no longer have long empty panels.',
        ja: '開閉できる項目の矢印をすべて統一しました。「ガイド・仕組み」と甲板防衛戦のページから、大きな空白のパネルがなくなりました。',
        ru: 'У всего, что разворачивается, одинаковая стрелка; на страницах руководств и «Обороны палубы» больше нет длинных пустых блоков.',
        zh: '所有可展开内容使用统一箭头；引导与机制和甲板保卫战页面不再出现大片空白面板。'
      }
    ],
    link: { href: '/search', label: { vi: 'Mở Tìm kiếm', en: 'Open Search', ja: '検索を開く', ru: 'Открыть поиск', zh: '打开搜索' } }
  },
  {
    id: 'stage-marks',
    date: '2026-12-23',
    title: {
      vi: 'Đánh dấu màn đã qua, đọc truyện dễ hơn',
      en: 'Mark cleared stages, read the story more comfortably',
      ja: 'クリア済みステージをチェック、ストーリーもより快適に',
      ru: 'Отметки о пройденных этапах, удобное чтение сюжета',
      zh: '标记已通关关卡，剧情阅读更舒适'
    },
    points: [
      {
        vi: 'Trang Màn chơi có ô đánh dấu đã qua cho từng màn, kèm tiến độ và lối tắt tới màn chưa qua tiếp theo. Dấu dùng chung với trang Tổng tài nguyên toàn game.',
        en: 'The Stages page has a box to mark each stage as cleared, with your progress and a shortcut to the next stage you have not cleared. The marks are shared with the Whole-game Resource Totals page.',
        ja: 'ステージページで、ステージごとにクリア済みのチェックを付けられます。進行状況と、次の未クリアステージへのショートカットも表示されます。チェックは「全資源の合計」ページと共通です。',
        ru: 'На странице этапов каждый можно отметить как пройденный; видны прогресс и ссылка на следующий непройденный этап. Отметки общие со страницей «Ресурсы за всю игру».',
        zh: '关卡页面可以逐关标记已通关，并显示进度和前往下一个未通关关卡的快捷入口。标记与全游戏资源总计页面共用。'
      },
      {
        vi: 'Khi đọc truyện, bạn chỉnh được cỡ chữ và thấy mình đã đọc tới đâu.',
        en: 'While reading a story you can change the text size and see how far you have read.',
        ja: 'ストーリーを読みながら文字の大きさを変えられ、どこまで読んだかもわかります。',
        ru: 'Во время чтения сюжета можно менять размер текста и видеть, сколько прочитано.',
        zh: '阅读剧情时可以调整文字大小，并看到阅读进度。'
      },
      {
        vi: 'Trang chủ có thêm ô "Tiến độ của bạn": cốt truyện, kế hoạch bồi dưỡng, thành tựu và nhiệm vụ.',
        en: 'The home page shows "Your progress": the story, your upgrade plan, achievements and tasks.',
        ja: 'ホームに「あなたの進行状況」を追加しました。ストーリー、育成プラン、アチーブメント、任務が対象です。',
        ru: 'На главной появился раздел «Ваш прогресс»: сюжет, план развития, достижения и задания.',
        zh: '首页新增"你的进度"：剧情、养成计划、成就与任务。'
      },
      {
        vi: 'Trang nhân vật, Vết Triều, kẻ địch và màn chơi có nút sang mục trước và mục sau. Trang kẻ địch xếp các màn xuất hiện theo chương.',
        en: 'Character, Tidemark, enemy and stage pages have links to the previous and next entry. Enemy pages list the stages by chapter.',
        ja: 'キャラクター、汐痕、敵、ステージのページに、前後の項目へのリンクを追加しました。敵のページでは、登場するステージが章ごとに並びます。',
        ru: 'На страницах персонажей, следов прилива, врагов и этапов есть ссылки на предыдущую и следующую запись. Страницы врагов перечисляют этапы по главам.',
        zh: '角色、汐痕、敌人和关卡页面新增上一个与下一个链接。敌人页面按章节列出出现的关卡。'
      },
      {
        vi: 'So sánh nhân vật có thanh dưới mỗi chỉ số. Các bảng ở Cửa hàng, Điện thoại và Nạp tiền vừa với màn hình điện thoại.',
        en: 'The character comparison has a bar under each stat. The tables of the shops, the phone and the top-up page fit a phone screen.',
        ja: 'キャラクター比較で、各ステータスの下に比較バーを追加しました。ショップ、通信機、チャージのページの表は、スマホの画面に収まるようになりました。',
        ru: 'В сравнении персонажей под каждой характеристикой есть полоса. Таблицы магазинов, телефона и пополнений помещаются на экран телефона.',
        zh: '角色对比在每项属性下方新增对比条。商店、手机与充值页面的表格已适配手机屏幕。'
      }
    ],
    link: { href: '/stages', label: { vi: 'Mở trang Màn chơi', en: 'Open the stages', ja: 'ステージを開く', ru: 'Открыть этапы', zh: '打开关卡页面' } }
  },
  {
    id: 'planner-runs',
    date: '2026-12-23',
    title: {
      vi: 'Kế hoạch bồi dưỡng tính được số lượt và Nguyên Khí cần dùng',
      en: 'The planner now counts the runs and the Vigor you need',
      ja: '育成プランで必要な周回数と元気の目安がわかります',
      ru: 'План развития считает прохождения и нужную бодрость',
      zh: '培养规划现可估算所需次数与元气值'
    },
    points: [
      {
        vi: 'Kế hoạch bồi dưỡng: mỗi phó bản tài nguyên cho biết cần khoảng bao nhiêu lượt và bao nhiêu Nguyên Khí để gom đủ phần còn thiếu, theo lượng rơi trung bình. Bạn có thể chọn tầng cao nhất mình vượt được.',
        en: 'Upgrade planner: each resource dungeon shows about how many runs and how much Vigor it takes to get what is missing, based on the average drops. You can choose the highest floor you are able to clear.',
        ja: '育成プラン：不足分を集めるのに必要な周回数と元気を、資源ダンジョンごとに平均ドロップ数から見積もります。自分がクリアできる最高層も選べます。',
        ru: 'План развития: у каждого ресурсного подземелья видно, сколько примерно прохождений и бодрости понадобится на недостающее при средней добыче. Можно выбрать самый высокий ярус, который вы проходите.',
        zh: '培养规划：每个资源副本会按平均掉落估算补齐缺口所需的次数与元气值，并可选择自己能通关的最高层。'
      },
      {
        vi: 'Tổng tài nguyên toàn game: đánh dấu những phần thưởng đã nhận để biết còn nhận được bao nhiêu. Dấu dùng chung với trang Thành tựu và Nhiệm vụ.',
        en: 'Whole-game totals: tick off the rewards you have received to see how much is still to come. The ticks are shared with the Achievements and Missions pages.',
        ja: '全資源の合計：受け取り済みの報酬にチェックを入れると、あとどれだけ入手できるかがわかります。チェックはアチーブメントと任務のページと共通です。',
        ru: 'Ресурсы за всю игру: отметьте полученные награды, чтобы увидеть, сколько ещё впереди. Отметки общие со страницами «Достижения» и «Задания».',
        zh: '全游戏资源总计：勾选已领取的奖励，即可查看还能获得多少。勾选与成就、任务页面共用。'
      },
      {
        vi: 'Cửa hàng có thêm icon mặt hàng, ô lọc theo tên và tổng giá khi mua hết hàng có giới hạn trong mỗi kỳ.',
        en: 'The shops show the icons of their goods, can be filtered by name and tell what buying everything with a limit costs per cycle.',
        ja: 'ショップに商品のアイコンと名前での絞り込み、さらに購入制限のある商品を1周期ですべて買った場合の合計額を追加しました。',
        ru: 'В магазинах видны значки товаров, их можно отфильтровать по названию, а ещё показано, сколько стоит выкупить всё с лимитом за период.',
        zh: '商店新增商品图标、按名称筛选，以及每个周期买完全部限购商品的总价。'
      }
    ],
    link: { href: '/planner', label: { vi: 'Mở kế hoạch bồi dưỡng', en: 'Open the planner', ja: '育成プランを開く', ru: 'Открыть план развития', zh: '打开培养规划' } }
  },
  {
    id: 'better-tools',
    date: '2026-12-23',
    title: {
      vi: 'Tìm kiếm có gợi ý, kế hoạch bồi dưỡng biết bạn còn thiếu gì',
      en: 'Search suggestions, and a planner that knows what you are missing',
      ja: '検索候補の表示と、不足分を計算する育成プラン',
      ru: 'Подсказки поиска и план, который знает, чего не хватает',
      zh: '搜索建议，以及会计算缺口的培养规划'
    },
    points: [
      {
        vi: 'Ô tìm kiếm gợi ý nhân vật, vật phẩm, màn chơi, cốt truyện và các trang ngay khi bạn gõ, không cần dấu. Bảng tìm nhanh (Ctrl+K) mở đúng ra giữa màn hình.',
        en: 'The search box suggests characters, items, stages, stories and pages while you type, with or without accents. Quick search (Ctrl+K) opens over the whole page as it should.',
        ja: '検索ボックスに入力すると、キャラクター、アイテム、ステージ、ストーリー、ページの候補が表示されます。クイック検索（Ctrl+K）は、ページ全体に重なって正しく表示されるようになりました。',
        ru: 'Строка поиска предлагает персонажей, предметы, этапы, истории и страницы прямо во время ввода. Быстрый поиск (Ctrl+K) открывается поверх всей страницы.',
        zh: '搜索框会在输入时提示角色、物品、关卡、剧情和页面。快速搜索（Ctrl+K）现在能正常覆盖整个页面显示。'
      },
      {
        vi: 'Kế hoạch bồi dưỡng: nhập nguyên liệu đang có để biết còn thiếu bao nhiêu và phó bản nào rơi ra chúng. Có nút Hoàn tác, và có thể thêm vào kế hoạch ngay từ trang nhân vật, Vết Triều hoặc trang so sánh.',
        en: 'Upgrade planner: enter the materials you own to see how much is missing and which dungeon drops it. Removals can be undone, and characters and Tidemarks can be added from their own page or from the comparison.',
        ja: '育成プラン：所持している素材を入力すると、不足数と、どのダンジョンでドロップするかがわかります。削除した項目は元に戻せます。キャラクター、汐痕、比較のページから直接追加することもできます。',
        ru: 'План развития: введите свои запасы, чтобы увидеть, чего не хватает и в каком подземелье это выпадает. Удаление можно отменить, а персонажей и следы прилива добавлять с их страниц или из сравнения.',
        zh: '培养规划：填入已有材料，即可查看缺口以及由哪个副本掉落。移除后可以撤销，也可以从角色页、汐痕页或对比页直接加入规划。'
      },
      {
        vi: 'So sánh nhân vật có thêm phần Kỹ Năng đặt cạnh nhau và bộ lọc vai trò. Cấp cao nhất giờ là 80, đúng với mốc Đột Phá cuối của bản này, thay vì 100.',
        en: 'The character comparison also shows the skills side by side and can be filtered by role. The highest level is now 80, as the last Breakthrough of this version allows, instead of 100.',
        ja: 'キャラクター比較で、スキルを並べて見られるようになり、ロールでの絞り込みも追加しました。最高レベルは、現在のバージョンで最後の突破による上限に合わせて、100から80に修正しました。',
        ru: 'Сравнение персонажей показывает рядом и навыки, его можно отфильтровать по роли. Наивысший уровень теперь 80, как позволяет последний прорыв этой версии, а не 100.',
        zh: '角色对比新增技能并排展示与职业筛选。最高等级由100更正为80，与当前版本最后一次突破的上限一致。'
      },
      {
        vi: 'Đánh dấu thành tựu, nhiệm vụ chính và nhiệm vụ tân thủ đã làm, xem phần thưởng còn lại.',
        en: 'Tick off the achievements, main tasks and beginner tasks you have done and see which rewards are left.',
        ja: '達成したアチーブメント、メイン任務、初心者任務にチェックを入れ、残りの報酬を確認できます。',
        ru: 'Отмечайте выполненные достижения, основные задания и задания для новичков и смотрите, какие награды остались.',
        zh: '可以勾选已完成的成就、主线任务和新手任务，并查看剩余奖励。'
      },
      {
        vi: 'Quay thử Liên Lạc giữ kết quả khi tải lại trang, có nút quay tới 5★ và chuyển thẳng số lượt đang quay sang máy tính xác suất.',
        en: 'The Recruitment simulator keeps your results after a reload, can pull until a 5★ and hands its count to the calculator.',
        ja: 'スカウトシミュレーターの結果が、ページを再読み込みしても残るようになりました。★5が出るまで引き続けることも、現在のカウントを確率の計算に引き継ぐこともできます。',
        ru: 'Симулятор вербовки сохраняет результаты после перезагрузки, умеет крутить до 5★ и передаёт число попыток калькулятору.',
        zh: '模拟招募会在刷新后保留结果，可一直抽到5★，并能把当前计数带入概率计算器。'
      },
      {
        vi: 'Mã chuyển trong hồ sơ mang theo cả nguyên liệu đang có và các mục đã đánh dấu.',
        en: 'The transfer code of your profile now carries the materials you own and what you ticked off as well.',
        ja: 'プロフィールの引き継ぎコードに、所持素材とチェック済みの項目も含まれるようになりました。',
        ru: 'Код переноса профиля теперь содержит и ваши запасы материалов, и отметки о выполненном.',
        zh: '档案的转移码现在也包含已有材料与已勾选的条目。'
      }
    ],
    link: { href: '/planner', label: { vi: 'Mở kế hoạch bồi dưỡng', en: 'Open the planner', ja: '育成プランを開く', ru: 'Открыть план развития', zh: '打开培养规划' } }
  },
  {
    id: 'your-name',
    date: '2026-12-23',
    title: {
      vi: 'Câu chuyện gọi tên bạn',
      en: 'The story calls you by your name',
      ja: 'ストーリーであなたの名前が呼ばれます',
      ru: 'Сюжет называет вас по имени',
      zh: '剧情会叫你的名字'
    },
    points: [
      {
        vi: 'Hồ sơ với tên và ảnh đại diện trong game. Tên bạn thay cho "Người Dẫn Lối" ở những chỗ nhân vật gọi bạn; chỗ nói về chức danh thì giữ nguyên.',
        en: 'A profile with a name and an avatar of the game. Your name takes the place of "Navigator" where the characters mean you; where the title is meant, it stays.',
        ja: '名前とゲーム内アイコンを設定できるプロフィールを追加しました。キャラクターがあなたに呼びかけるとき、「ナビゲーター」があなたの名前に置き換わります。役職を指す場合はそのままです。',
        ru: 'Профиль с именем и аватаром из игры. Ваше имя заменяет слово «Навигатор» там, где персонажи обращаются к вам; там, где речь о должности, слово остаётся.',
        zh: '新增档案，可设置名字和游戏头像。角色称呼你时，“领航者”会换成你的名字；指代职务时保持不变。'
      },
      {
        vi: 'Lời dẫn truyện và phần tóm tắt giờ kể cho "bạn". Lời thoại của nhân vật không đổi.',
        en: 'The narration and the summaries now speak to "you". What the characters say has not changed.',
        ja: 'ベトナム語版と英語版のナレーションとあらすじを、「あなた」に語りかける形に改めました。キャラクターのセリフは変更していません。',
        ru: 'Повествование и пересказы теперь обращаются к вам. То, что говорят персонажи, не изменилось.',
        zh: '越南语和英语版的旁白与剧情概要改为以“你”来叙述，角色台词未作改动。'
      },
      {
        vi: 'Mã chuyển mang hồ sơ, các truyện đã đọc và kế hoạch bồi dưỡng sang thiết bị khác.',
        en: 'A transfer code takes the profile, the stories you have read and your upgrade plan to another device.',
        ja: '引き継ぎコードを使えば、プロフィール、既読のストーリー、育成プランを別の端末に移せます。',
        ru: 'Код переноса перенесёт профиль, прочитанные истории и план развития на другое устройство.',
        zh: '转移码可将档案、已读剧情和培养规划带到其他设备。'
      },
      {
        vi: 'Trang thông báo và nhật ký phát triển này.',
        en: 'The announcements and this devlog.',
        ja: 'お知らせと、この開発日誌を追加しました。',
        ru: 'Объявления и этот дневник разработки.',
        zh: '新增公告与本开发日志。'
      }
    ],
    link: { href: '/profile', label: { vi: 'Mở hồ sơ', en: 'Open the profile', ja: 'プロフィールを開く', ru: 'Открыть профиль', zh: '打开档案' } }
  },
  {
    id: 'later-data',
    date: '2026-12-23',
    title: {
      vi: 'Dữ liệu mới hơn, Khoảnh khắc và vé cào',
      en: 'Later data, Moments and scratch cards',
      ja: '新しいデータ、モーメント、スクラッチカード',
      ru: 'Данные более новой сборки, моменты и скретч-карты',
      zh: '更新的数据、动态与刮刮卡'
    },
    points: [
      {
        vi: 'Khoảng 1.800 văn bản của bản dựng mới hơn, kèm bản dịch tiếng Việt và tiếng Anh.',
        en: 'About 1,800 texts of a later build, with their Vietnamese and English translations.',
        ja: 'より新しいバージョンのテキスト約1,800件を、ベトナム語訳と英語訳付きで収録しました。',
        ru: 'Около 1 800 текстов более новой сборки с вьетнамским и английским переводами.',
        zh: '收录较新版本的约 1,800 条文本，并附越南语和英语译文。'
      },
      {
        vi: 'Bảng tin Khoảnh khắc có 116 bài đăng kèm ảnh và bình luận.',
        en: 'The Moments feed has 116 posts with their pictures and comments.',
        ja: 'モーメントのコーナーには、画像とコメント付きの投稿が全116件あります。',
        ru: 'В ленте моментов 116 записей с изображениями и комментариями.',
        zh: '动态栏目共有 116 条帖子，附图片和评论。'
      },
      {
        vi: 'Trang vé cào: tỷ lệ, giá trị trung bình và bản chơi thử. Game chưa mở tính năng này.',
        en: 'A page for the scratch cards: odds, average return and a version to try. The game has not opened them yet.',
        ja: 'スクラッチカードのページを追加しました。確率と平均還元率を確認でき、お試しプレイもできます。この機能は、ゲーム内ではまだ開放されていません。',
        ru: 'Страница скретч-карт: шансы, средний возврат и пробная версия. В самой игре их ещё не открыли.',
        zh: '新增刮刮卡页面：概率、平均收益和试玩。游戏尚未开放此功能。'
      },
      {
        vi: 'Biểu tượng vai trò lấy từ game, và nhiều câu tiếng Anh bị dịch từng chữ được viết lại.',
        en: 'The role emblems are those of the game, and many word-for-word English texts are rewritten.',
        ja: 'ロールのアイコンをゲームの画像に差し替え、直訳調だった多くの英文を書き直しました。',
        ru: 'Эмблемы ролей взяты из игры, многие дословные английские тексты переписаны.',
        zh: '职能图标改用游戏原图，并重写了许多逐字直译的英语文本。'
      }
    ],
    link: { href: '/story?kind=moment', label: { vi: 'Xem Khoảnh khắc', en: 'See the Moments', ja: 'モーメントを見る', ru: 'Смотреть моменты', zh: '查看动态' } }
  },
  {
    id: 'pull-simulator',
    date: '2026-12-22',
    title: {
      vi: 'Mô phỏng Liên Lạc, sinh nhật và đánh dấu đã đọc',
      en: 'Recruitment simulator, birthdays and reading marks',
      ja: 'スカウトシミュレーター、誕生日、既読マーク',
      ru: 'Симулятор вербовки, дни рождения и отметки о прочтении',
      zh: '招募模拟、生日与已读标记'
    },
    points: [
      {
        vi: 'Mô phỏng Liên Lạc 1 lần và 10 lần trên mọi kênh, theo tỷ lệ và bảo hiểm của game.',
        en: 'Single and ten-pull simulator on every banner, with the odds and guarantees of the game.',
        ja: 'すべてのスカウトで、単発と10連を試せます。確率と天井はゲームのルールどおりです。',
        ru: 'Симулятор одной и десяти попыток для каждого баннера с шансами и гарантами игры.',
        zh: '所有卡池均可模拟单抽和十连，概率与保底遵循游戏规则。'
      },
      {
        vi: 'Mục cốt truyện nhớ bạn đã đọc tới đâu.',
        en: 'The story section remembers how far you have read.',
        ja: 'ストーリーのコーナーが、どこまで読んだかを記憶するようになりました。',
        ru: 'Раздел сюжета помнит, докуда вы дочитали.',
        zh: '剧情栏目会记住你的阅读进度。'
      },
      {
        vi: 'Trang chủ báo sinh nhật sắp tới của các nhân vật.',
        en: 'The home page shows whose birthday is next.',
        ja: 'ホームに、もうすぐ誕生日を迎えるキャラクターが表示されます。',
        ru: 'На главной видно, у кого день рождения следующий.',
        zh: '首页显示即将过生日的角色。'
      },
      {
        vi: 'Viết lại toàn bộ mô tả kỹ năng tiếng Anh của nhân vật.',
        en: 'All English skill descriptions of the characters are rewritten.',
        ja: 'キャラクターの英語版スキル説明をすべて書き直しました。',
        ru: 'Все английские описания навыков персонажей переписаны.',
        zh: '重写了角色的全部英语技能描述。'
      }
    ],
    link: { href: '/gacha', label: { vi: 'Thử mô phỏng', en: 'Try the simulator', ja: 'シミュレーターを試す', ru: 'Открыть симулятор', zh: '试用模拟器' } }
  },
  {
    id: 'story-reader',
    date: '2026-12-22',
    title: {
      vi: 'Trình đọc cốt truyện',
      en: 'Story reader',
      ja: 'ストーリーリーダー',
      ru: 'Чтение сюжета',
      zh: '剧情阅读器'
    },
    points: [
      {
        vi: 'Kịch bản có chân dung người nói, lựa chọn của bạn, cảnh nền và nhạc.',
        en: 'Scripts show who is speaking, your choices, the scenes and their music.',
        ja: 'シナリオに、話し手のアイコン、あなたの選択肢、場面、音楽が表示されます。',
        ru: 'В сценариях видно, кто говорит, ваши варианты ответа, сцены и их музыка.',
        zh: '剧本显示说话者头像、你的选项、场景与音乐。'
      },
      {
        vi: 'Tin nhắn hiện trọn cuộc trò chuyện thay vì mỗi câu một trang.',
        en: 'Text messages show the whole conversation instead of one page per line.',
        ja: 'メッセージは1ページに1文ずつではなく、会話全体がまとめて表示されます。',
        ru: 'Переписка показана целиком, а не по одной странице на строку.',
        zh: '消息以完整对话呈现，不再一句一页。'
      },
      {
        vi: 'Thêm 7 truyện của AXE, Mikololo và Oday, cùng một phiên bản khác của phần mở đầu.',
        en: 'Seven more stories of AXE, Mikololo and Oday, and another version of the opening.',
        ja: 'AXE、ミコロロ、オデイのストーリー7話と、冒頭の別バージョンを追加しました。',
        ru: 'Ещё семь историй AXE, Микололо и Одея и другая версия вступления.',
        zh: '新增 AXE、米可洛洛和咏昼的 7 篇故事，以及开篇的另一个版本。'
      }
    ],
    link: { href: '/story', label: { vi: 'Đọc cốt truyện', en: 'Read the story', ja: 'ストーリーを読む', ru: 'Читать сюжет', zh: '阅读剧情' } }
  },
  {
    id: 'items-and-drops',
    date: '2026-12-22',
    title: {
      vi: 'Vật phẩm lấy ở đâu, dùng làm gì',
      en: 'Where items come from and what they are for',
      ja: 'アイテムの入手先と使い道',
      ru: 'Откуда берутся предметы и для чего они нужны',
      zh: '物品从哪里来、有什么用'
    },
    points: [
      {
        vi: 'Mỗi vật phẩm có một trang riêng ghi nguồn nhận và công dụng, kèm số lượng.',
        en: 'Every item has its own page with its sources and uses, with amounts.',
        ja: 'アイテムごとに専用ページがあり、入手先、使い道、それぞれの数量を確認できます。',
        ru: 'У каждого предмета своя страница с источниками, применением и количеством.',
        zh: '每件物品都有独立页面，列出来源、用途及数量。'
      },
      {
        vi: 'Phần thưởng ghi theo màn chơi, phó bản và kẻ địch, kèm tỷ lệ.',
        en: 'Rewards are listed by stage, dungeon and enemy, with their chances.',
        ja: '報酬はステージ、ダンジョン、敵ごとに、確率付きで一覧になっています。',
        ru: 'Награды перечислены по этапам, подземельям и врагам вместе с шансами.',
        zh: '奖励按关卡、副本和敌人列出，并附概率。'
      },
      {
        vi: 'Kẻ địch có chỉ số thật theo từng cấp.',
        en: 'Enemies have their real stats for every level.',
        ja: '敵の各レベルでの実際のステータスを確認できます。',
        ru: 'У врагов настоящие характеристики на каждом уровне.',
        zh: '敌人显示各等级的真实属性。'
      }
    ],
    link: { href: '/items', label: { vi: 'Mở kho vật phẩm', en: 'Open the items', ja: 'アイテムを開く', ru: 'Открыть предметы', zh: '打开物品' } }
  },
  {
    id: 'translations',
    date: '2026-12-19',
    title: {
      vi: 'Dịch xong cốt truyện',
      en: 'The story is translated',
      ja: 'ストーリーの翻訳が完了しました',
      ru: 'Сюжет переведён',
      zh: '剧情翻译完成'
    },
    points: [
      {
        vi: '83 kịch bản cốt truyện đọc được bằng tiếng Việt và tiếng Anh.',
        en: '83 story scripts can be read in Vietnamese and English.',
        ja: 'ストーリーのシナリオ83本が、ベトナム語と英語で読めるようになりました。',
        ru: '83 сценария можно прочитать на вьетнамском и английском.',
        zh: '83 篇剧情剧本已有越南语和英语译文。'
      },
      {
        vi: 'Thêm 40 chương tiểu sử còn thiếu của các nhân vật.',
        en: 'The 40 missing chapters of the character stories are in.',
        ja: 'キャラクターストーリーで抜けていた40章を補いました。',
        ru: 'Добавлены 40 недостающих глав историй персонажей.',
        zh: '补齐了角色故事中缺失的 40 个章节。'
      }
    ],
    link: { href: '/characters', label: { vi: 'Xem nhân vật', en: 'See the characters', ja: 'キャラクターを見る', ru: 'Смотреть персонажей', zh: '查看角色' } }
  }
];

/** The newest entry of each list, for the home page. */
export function latestUpdates() {
  return [
    { kind: 'announcements' as const, entry: announcements[0] },
    { kind: 'devlog' as const, entry: devlog[0] }
  ].map(({ kind, entry }) => ({ kind, id: entry.id, date: entry.date, title: entry.title as Localized }));
}
