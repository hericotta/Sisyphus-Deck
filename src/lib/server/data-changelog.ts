/**
 * The data changelog: what each new game build brought into our resources, with
 * numbers verified from a content-hash diff, never typed by eye.
 * Newest first; every text in all five languages. The page at /changelog renders it.
 * To add an entry, put it at the top and keep the numbers as the diff reports them.
 */
export type Text = { vi: string; en: string; ja: string; ru: string; zh: string };

/** One part of the resources; the page names it with `changelog.section.<key>`. */
export type ChangeSection = {
  key: 'textmaps' | 'game-tables' | 'assets' | 'deep-recovered' | 'raw-apk' | 'other';
  /** Files whose content is not on the site yet. */
  files: number;
  bytes: number;
};

export type ChangeEntry = {
  /** Names the entry in its address: /changelog#resources-0-1-3. */
  id: string;
  /** Day the resources were checked, in Vietnam. */
  date: string;
  title: Text;
  summary: Text;
  sections: ChangeSection[];
  /** How the numbers were verified; shown under the table. */
  source: string;
};

export const dataChangelog: ChangeEntry[] = [
  {
    id: 'resources-0-1-3',
    date: '2026-12-28',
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
    sections: [
      { key: 'textmaps', files: 13, bytes: 7556260 },
      { key: 'game-tables', files: 22, bytes: 166012532 },
      { key: 'assets', files: 14674, bytes: 2475484597 },
      { key: 'deep-recovered', files: 2671, bytes: 2816094085 },
      { key: 'raw-apk', files: 873, bytes: 524900179 },
      { key: 'other', files: 1057, bytes: 255827341 }
    ],
    source: 'SHA-256 diff, ZeroERA-Resources vs site data, 2026-12-28'
  }
];
