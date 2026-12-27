/**
 * The data changelog: what each new game build brought into our resources, with
 * numbers verified from a content-hash diff, never typed by eye.
 * Newest first; every text in all five languages. The page at /changelog renders it.
 * To add an entry, put it at the top and keep the numbers as the diff reports them.
 */
export type Text = { vi: string; en: string; ja: string; ru: string; zh: string };

/** A file of a part, named as the resource folder names it. */
export type ChangeExample = { path: string; size: number };

/** One part of the resources; the page names it with `changelog.section.<key>`. */
export type ChangeSection = {
  key: 'textmaps' | 'game-tables' | 'assets' | 'deep-recovered' | 'raw-apk' | 'other';
  /** Files whose content is not on the site yet. */
  files: number;
  bytes: number;
  /** The largest new files of the part, for the reader who wants to see what it is. */
  examples?: ChangeExample[];
};

export type ChangeEntry = {
  /** Names the entry in its address: /changelog#resources-0-1-3. */
  id: string;
  /** Day the resources were checked, in Vietnam. */
  date: string;
  /** The game version the resources come from. */
  version: string;
  /** The game build the resources come from. */
  build?: string;
  title: Text;
  summary: Text;
  /** What the numbers mean, one point each. */
  notes?: Text[];
  sections: ChangeSection[];
  /** How the numbers were verified; shown under the table. */
  source: string;
};

export const dataChangelog: ChangeEntry[] = [
  {
    id: 'resources-0-1-3',
    date: '2026-12-28',
    version: '0.1.3',
    build: 'tb-20261222-165436-e1e7',
    title: {
      vi: 'Kho tài nguyên 0.1.3 đã được gộp',
      en: 'The 0.1.3 resource archive is merged',
      ja: '0.1.3 のリソース一式を統合しました',
      ru: 'Ресурсы версии 0.1.3 собраны в один архив',
      zh: '0.1.3 资源已合并'
    },
    summary: {
      vi: '19.310 tệp mới (khoảng 6,25 GB) từ bản 0.1.3; chỉ 24 tệp trùng với dữ liệu trang đang có. Bản đồ chữ có thêm tiếng Anh và tiếng Nhật, bản tiếng Trung có 16.821 ID trong khi trang đang dùng 10.396 khóa. Dữ liệu trên trang và trên R2 chưa được thay đổi.',
      en: '19,310 new files (about 6.25 GB) from build 0.1.3; only 24 files duplicate the data the site already has. The text maps add English and Japanese, and the Chinese map has 16,821 IDs where the site uses 10,396 keys. The site data and the R2 bucket are unchanged so far.',
      ja: '0.1.3 から新しいファイルが 19,310 件（約 6.25 GB）届きました。サイトのデータと重なるのは 24 件だけです。テキストマップには英語と日本語が加わり、中国語はサイトの 10,396 キーに対して 16,821 ID あります。サイトのデータと R2 はまだ変更していません。',
      ru: 'Из сборки 0.1.3 пришло 19 310 новых файлов (около 6,25 ГБ); только 24 совпадают с данными сайта. В текстовых картах появились английский и японский, а китайская карта содержит 16 821 ID, тогда как на сайте 10 396 ключей. Данные сайта и хранилище R2 пока не изменены.',
      zh: '来自 0.1.3 的新文件共 19,310 个（约 6.25 GB），只有 24 个与站点现有数据重复。文本表新增英文和日文，中文表有 16,821 个 ID，而站点使用 10,396 个键。站点数据与 R2 暂未改动。'
    },
    notes: [
      {
        vi: 'Bản đồ chữ: bản mới có 16.821 ID, trang đang dùng 10.396 khóa. So theo giá trị chuỗi: 7.243 trong 8.257 chuỗi tiếng Trung khác nhau của trang có nguyên văn trong bản mới, 1.014 không có; bản mới có 7.993 giá trị chưa có trên trang.',
        en: "Text maps: the new map has 16,821 IDs; the site uses 10,396 keys. Compared by string value: 7,243 of the site's 8,257 distinct Chinese strings appear verbatim in the new map, 1,014 do not; the new map has 7,993 values the site does not have.",
        ja: 'テキストマップ：新しいマップは 16,821 ID、サイトは 10,396 キーを使用しています。文字列の値で比較すると、サイトの重複を除いた中国語 8,257 件のうち 7,243 件が新しいマップにそのまま存在し、1,014 件は存在しません。新しいマップにはサイトにない値が 7,993 件あります。',
        ru: 'Текстовые карты: в новой карте 16 821 ID, сайт использует 10 396 ключей. При сравнении по значению строк: 7 243 из 8 257 различных китайских строк сайта дословно есть в новой карте, 1 014 - нет; в новой карте 7 993 значения, которых на сайте нет.',
        zh: '文本表：新表有 16,821 个 ID，站点使用 10,396 个键。按字符串值比较：站点 8,257 条不重复中文里，7,243 条在新表中原文存在，1,014 条不存在；新表有 7,993 个站点没有的值。'
      }
    ],
    sections: [
      {
        key: 'textmaps',
        files: 13,
        bytes: 7556260,
        examples: [
          { path: 'keyed/zh-Hans.json', size: 1705746 },
          { path: 'zh-Hans.csv', size: 1581473 },
          { path: 'unmapped_by_id/zh-Hans.json', size: 1562827 },
          { path: 'shared_missing/ja.json', size: 1335375 },
          { path: 'shared_missing/en.json', size: 1334022 }
        ]
      },
      {
        key: 'game-tables',
        files: 22,
        bytes: 166012532,
        examples: [
          { path: 'prior_objects_monobehaviours.jsonl', size: 121144234 },
          { path: 'reconstructed_database.json', size: 16518528 },
          { path: 'game_tables/data_assets_all_monobehaviours.jsonl', size: 6575370 },
          { path: 'skills.json', size: 6178634 },
          { path: 'story/story_dialogues.jsonl', size: 5704198 }
        ]
      },
      {
        key: 'assets',
        files: 14674,
        bytes: 2475484597,
        examples: [
          { path: 'prior_bundles_decrypted/backfill_012/scenes_scenes_map_022/mainattackmap_022.bundle', size: 159252174 },
          { path: 'prior_bundles_decrypted/backfill_012/scenes_scenes_map_023/mainattackmap_023.bundle', size: 119337794 },
          { path: 'prior_bundles_decrypted/hot_update_013/increment_20261204/commonart_assets_assets/remote/spineasset/tachiespine.bundle', size: 89345559 },
          { path: 'prior_bundles_decrypted/backfill_012/scenes_scenes_carddrawtestscene.bundle', size: 78542435 },
          { path: 'prior_bundles_decrypted/hot_update_013/increment_20261204/ui-sprite_assets_assets/remote/sprite/avg.bundle', size: 64706144 }
        ]
      },
      {
        key: 'deep-recovered',
        files: 2671,
        bytes: 2816094085,
        examples: [
          { path: 'prior_bundles_decrypted/backfill_012/scenes_scenes_map_022/mainattackmap_022.bundle', size: 159252174 },
          { path: 'prior_imports/backfill_012/bundles/scenes_scenes_map_022/mainattackmap_022.bundle', size: 159252174 },
          { path: 'prior_bundles_decrypted/backfill_012/scenes_scenes_map_023/mainattackmap_023.bundle', size: 119337794 },
          { path: 'prior_imports/backfill_012/bundles/scenes_scenes_map_023/mainattackmap_023.bundle', size: 119337794 },
          { path: 'prior_bundles_decrypted/hot_update_013/increment_20261204/commonart_assets_assets/remote/spineasset/tachiespine.bundle', size: 89345559 }
        ]
      },
      {
        key: 'raw-apk',
        files: 873,
        bytes: 524900179,
        examples: [
          { path: 'lib/arm64-v8a/libil2cpp.so', size: 178836264 },
          { path: 'assets/ebseed/shaders_assets_all.bundle', size: 32905398 },
          { path: 'assets/Assembly-CSharp.dll.bytes', size: 28557808 },
          { path: 'assets/ebseed/assembly_assets_all.bundle', size: 27898137 },
          { path: 'lib/arm64-v8a/libunity.so', size: 24701472 }
        ]
      },
      { key: 'other', files: 1057, bytes: 255827341 }
    ],
    source: 'SHA-256 diff, ZeroERA-Resources vs site data, 2026-12-28'
  }
];
