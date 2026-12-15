/**
 * Vietnamese and English renderings of the designers' Chinese `Comment`
 * column. The site shows these in a few places where the game itself has
 * no localized string: drop packs and drop pools, item-compose recipes,
 * source items that only have a comment for a name, and the placeholder
 * resource-dungeon stage indices.
 *
 * The comments follow a small set of patterns, so they are translated by
 * rule rather than listed one by one: new rows that follow the same
 * patterns are translated too. A comment no rule covers returns null and
 * the page falls back to the Chinese text, as it does for any missing
 * translation (tests/dev-comments.test.mjs keeps the current data covered).
 *
 * Bookkeeping notes in brackets (spreadsheet revisions, import tags,
 * dates) are translated where they tell the reader something (placeholder,
 * rarity colour, shop price, what an item is for) and dropped otherwise.
 */

const TIER = {
  初级: { vi: 'sơ cấp', en: 'Basic' },
  中级: { vi: 'trung cấp', en: 'Intermediate' },
  高级: { vi: 'cao cấp', en: 'Advanced' }
};

const COLOUR = {
  绿: { vi: 'xanh lục', en: 'green' },
  蓝: { vi: 'xanh lam', en: 'blue' },
  紫: { vi: 'tím', en: 'purple' },
  橙: { vi: 'cam', en: 'orange' }
};

const STAR = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5 };

const FIRST_CLEAR_REWARD = {
  掉落包: { vi: 'Gói rơi', en: 'Drop Pack' },
  抽卡券: { vi: 'Vé quay thẻ', en: 'Recruitment Ticket' },
  角色经验书: { vi: 'Sách EXP nhân vật', en: 'Character EXP Book' },
  汐痕经验书: { vi: 'Sách EXP Vết Triều', en: 'Tidemark EXP Book' },
  钻石: { vi: 'Kim cương', en: 'Diamonds' }
};

const STAGE_KIND = {
  金币: { vi: 'Màn Vàng', en: 'Gold Stage' },
  经验: { vi: 'Màn Kinh nghiệm', en: 'EXP Stage' },
  突破材料: { vi: 'Màn Nguyên liệu đột phá', en: 'Breakthrough Material Stage' }
};

// Comment-only names (no TextMap key). Item names that do have a key are
// resolved from the item database before these are consulted.
const FIXED = {
  电解液: { vi: 'Dung dịch điện phân', en: 'Electrolyte' },
  能源: { vi: 'Năng lượng', en: 'Energy' },
  金属: { vi: 'Kim loại', en: 'Metal' },
  日常活跃度: { vi: 'Độ hoạt động ngày', en: 'Daily Activity' },
  周常活跃度: { vi: 'Độ hoạt động tuần', en: 'Weekly Activity' },
  初级希望之种: { vi: 'Hạt Giống Hy Vọng Sơ Cấp', en: 'Basic Seed of Hope' },
  中级希望之种: { vi: 'Hạt Giống Hy Vọng Trung Cấp', en: 'Intermediate Seed of Hope' },
  高级希望之种: { vi: 'Hạt Giống Hy Vọng Cao Cấp', en: 'Advanced Seed of Hope' },
  萌芽希望之种: { vi: 'Hạt Giống Hy Vọng Đâm Mầm', en: 'Sprouting Seed of Hope' },
  '纪念道具「人类的幼稚结束了」': {
    vi: 'Vật phẩm kỷ niệm 「Sự ấu trĩ của nhân loại đã kết thúc」',
    en: 'Keepsake "The Childhood of Humanity Is Over"'
  },
  '？？': { vi: '??', en: '??' }
};

const NOTE_RULES = [
  [/^占位$/, () => ({ vi: 'tạm', en: 'placeholder' })],
  [/^占位：场景\/怪借主线，数值占位$/, () => ({ vi: 'tạm: mượn bối cảnh và quái của chính tuyến, chỉ số tạm', en: 'placeholder: scene and enemies borrowed from the main story, placeholder numbers' })],
  [/^占位：西西弗斯走廊 \+ 污染 boss 占位，刷怪 \w+，数值占位$/, () => ({ vi: 'tạm: hành lang Sisyphus + boss Ô Nhiễm tạm, chỉ số tạm', en: 'placeholder: Sisyphus corridor + placeholder Pollution boss, placeholder numbers' })],
  [/^([绿蓝紫橙])$/, (m) => ({ vi: COLOUR[m[1]].vi, en: COLOUR[m[1]].en })],
  [/^汐痕经验道具，([绿蓝紫橙])，经验 (\d+)；原名(.+?)，.*$/, (m, ctx) => {
    const old = FIXED[m[3]];
    return {
      vi: `vật phẩm EXP Vết Triều, ${COLOUR[m[1]].vi}, ${m[2]} EXP; tên cũ: ${old?.vi ?? m[3]}`,
      en: `Tidemark EXP item, ${COLOUR[m[1]].en}, ${m[2]} EXP; formerly ${old?.en ?? m[3]}`
    };
  }],
  [/^兑换商店，(.+?) (\d+)$/, (m, ctx) => {
    const currency = ctx.itemNameByZh?.(m[1]) ?? FIXED[m[1]] ?? CURRENCY[m[1]];
    if (!currency) return null;
    return { vi: `Cửa hàng đổi, ${m[2]} ${currency.vi}`, en: `Exchange shop, ${m[2]} ${currency.en}` };
  }],
  [/^显示用：(日常|周常)任务奖励里按物品显示活跃度；.*?(每天|每周一) (\d\d:\d\d) 清零.*$/, (m) => ({
    vi: `chỉ để hiển thị: điểm hoạt động trong phần thưởng nhiệm vụ ${m[1] === '日常' ? 'ngày' : 'tuần'}; không vào túi đồ, đặt lại lúc ${m[3]} ${m[2] === '每天' ? 'mỗi ngày' : 'mỗi thứ Hai'}`,
    en: `display only: activity points shown in ${m[1] === '日常' ? 'daily' : 'weekly'} task rewards; not kept in the bag, reset at ${m[3]} ${m[2] === '每天' ? 'every day' : 'every Monday'}`
  })],
  [/^彩蛋头像 (\d+) 的解锁凭证：.*?邮件发放给上一次测试的玩家.*$/, (m) => ({
    vi: `vật phẩm mở khóa ảnh đại diện ẩn ${m[1]}; gửi qua thư cho người chơi đợt thử nghiệm trước; không thể dùng hay bán`,
    en: `unlocks hidden avatar ${m[1]}; mailed to players of the previous test; cannot be used or sold`
  })],
  [/^\d+-\d+ 起只剩剧情关 ([\d\-、 ]+?) 在用$/, (m) => {
    const stages = m[1].split('、').map((s) => s.trim()).join(', ');
    return { vi: `nay chỉ còn màn cốt truyện ${stages} dùng`, en: `now used only by story stages ${stages}` };
  }],
  [/^\d+-\d+ 已无关卡引用，保留$/, () => ({ vi: 'không còn màn nào dùng, giữ lại', en: 'no longer used by any stage, kept' })],
  // Spreadsheet bookkeeping: drop.
  [/^经济表/, () => ({ vi: '', en: '' })],
  [/^\d+-\d+ 按经济表/, () => ({ vi: '', en: '' })]
];

const CURRENCY = {
  幻海水晶: { vi: 'Thủy Tinh Ảo Hải', en: 'Phantom-Sea Crystal' },
  深海化石: { vi: 'Hóa Thạch Biển Sâu', en: 'Deep-Sea Fossil' }
};

function translateNote(note, ctx) {
  const text = note.trim();
  for (const [re, fn] of NOTE_RULES) {
    const m = text.match(re);
    if (m) return fn(m, ctx);
  }
  return null;
}

function heroName(zh, ctx) {
  if (FIXED[zh]) return FIXED[zh];
  return ctx.heroNameByZh?.(zh) ?? null;
}

const HEAD_RULES = [
  [/^掉落包(\d+)$/, (m) => ({ vi: `Gói rơi ${m[1]}`, en: `Drop Pack ${m[1]}` })],
  [/^首通掉落池$/, () => ({ vi: 'Nhóm rơi lần đầu hoàn thành', en: 'First-clear Drop Pool' })],
  [/^(.+)特殊掉落包$/, (m, ctx) => {
    const name = heroName(m[1], ctx);
    return name ? { vi: `Gói rơi đặc biệt: ${name.vi}`, en: `${name.en} Special Drop Pack` } : null;
  }],
  [/^野外派遣阿特拉斯(初级|中级|高级)怪物(\d+)掉落池(\d*)$/, (m) => ({
    vi: `Phái đi ngoài thành · Atlas · Quái ${TIER[m[1]].vi} ${m[2]} · Nhóm rơi${m[3] ? ` ${m[3]}` : ''}`,
    en: `Field Dispatch · Atlas · ${TIER[m[1]].en} Monster ${m[2]} · Drop Pool${m[3] ? ` ${m[3]}` : ''}`
  })],
  [/^野外派遣阿特拉斯boss(\d+)掉落池(\d*)(?:LV(\d+))?$/i, (m) => ({
    vi: `Phái đi ngoài thành · Atlas · Boss ${m[1]} · Nhóm rơi${m[2] ? ` ${m[2]}` : ''}${m[3] ? ` · Cấp ${m[3]}` : ''}`,
    en: `Field Dispatch · Atlas · Boss ${m[1]} · Drop Pool${m[2] ? ` ${m[2]}` : ''}${m[3] ? ` · Lv. ${m[3]}` : ''}`
  })],
  [/^关卡(\d+)掉落池(\d*)$/, (m) => ({
    vi: `Màn ${m[1]} · Nhóm rơi${m[2] ? ` ${m[2]}` : ''}`,
    en: `Stage ${m[1]} · Drop Pool${m[2] ? ` ${m[2]}` : ''}`
  })],
  [/^(\d+)星钻石掉落池$/, (m) => ({ vi: `Nhóm rơi Kim cương ${m[1]}★`, en: `${m[1]}★ Diamond Drop Pool` })],
  [/^(金币|经验|突破材料)关卡(\d+)掉落池$/, (m) => ({
    vi: `${STAGE_KIND[m[1]].vi} ${m[2]} · Nhóm rơi`,
    en: `${STAGE_KIND[m[1]].en} ${m[2]} · Drop Pool`
  })],
  [/^主线(\d+-\d+)首通-?(掉落包|抽卡券|角色经验书|汐痕经验书|钻石)$/, (m) => ({
    vi: `Chính tuyến ${m[1]} · Lần đầu hoàn thành · ${FIRST_CLEAR_REWARD[m[2]].vi}`,
    en: `Main Story ${m[1]} · First Clear · ${FIRST_CLEAR_REWARD[m[2]].en}`
  })],
  [/^资源本(\d+)(每次掉落|首通掉落)(\d*)$/, (m) => ({
    vi: `Phó bản tài nguyên ${m[1]} · ${m[2] === '每次掉落' ? 'Rơi mỗi lượt' : 'Rơi lần đầu hoàn thành'}${m[3] ? ` ${m[3]}` : ''}`,
    en: `Resource Dungeon ${m[1]} · ${m[2] === '每次掉落' ? 'Per-run Drop' : 'First-clear Drop'}${m[3] ? ` ${m[3]}` : ''}`
  })],
  [/^资源本(\d+-\d+)$/, (m) => ({ vi: `Phó bản tài nguyên ${m[1]}`, en: `Resource Dungeon ${m[1]}` })],
  [/^(合成|分解) (.+?) (\d+) [=→] (\d+) × (?:低级 )?(\d+)$/, (m, ctx) => {
    const target = ctx.itemNameById?.(m[3]);
    const source = ctx.itemNameById?.(m[5]);
    if (!target || !source) return null;
    return m[1] === '合成'
      ? { vi: `Ghép ${target.vi} = ${m[4]} × ${source.vi}`, en: `Combine ${target.en} = ${m[4]} × ${source.en}` }
      : { vi: `Tách ${target.vi} → ${m[4]} × ${source.vi}`, en: `Split ${target.en} → ${m[4]} × ${source.en}` };
  }],
  [/^([一二三四五])星(伙伴|汐痕)自选箱$/, (m) => ({
    vi: `Rương tự chọn ${m[2] === '伙伴' ? 'đồng đội' : 'Vết Triều'} ${STAR[m[1]]}★`,
    en: `${STAR[m[1]]}★ ${m[2] === '伙伴' ? 'Partner' : 'Tidemark'} Selection Box`
  })],
  [/^(.+)$/, (m, ctx) => FIXED[m[1]] ?? ctx.itemNameByZh?.(m[1]) ?? null]
];

function translateHead(head, ctx) {
  for (const [re, fn] of HEAD_RULES) {
    const m = head.match(re);
    if (m) {
      const out = fn(m, ctx);
      if (out) return out;
    }
  }
  return null;
}

/**
 * @param {string|null|undefined} zh the Comment text
 * @param {{ heroNameByZh?: (zh: string) => {vi: string, en: string} | null,
 *           itemNameById?: (id: string) => {vi: string, en: string} | null,
 *           itemNameByZh?: (zh: string) => {vi: string, en: string} | null }} ctx
 * @returns {{vi: string, en: string} | null}
 */
export function translateDevComment(zh, ctx = {}) {
  if (typeof zh !== 'string' || !zh.trim()) return null;
  const text = zh.trim();
  const notes = [];
  // Split off trailing bracketed notes, full- or half-width, possibly several.
  let head = text;
  for (;;) {
    const m = head.match(/^(.*?)\s*[（(]([^（()）]*)[）)]\s*$/);
    if (!m || !m[1]) break;
    notes.unshift(m[2]);
    head = m[1];
  }
  const main = translateHead(head.trim(), ctx);
  if (!main) return null;
  const vi = [main.vi];
  const en = [main.en];
  for (const note of notes) {
    const t = translateNote(note, ctx);
    if (!t) return null;
    if (t.vi) vi.push(`(${t.vi})`);
    if (t.en) en.push(`(${t.en})`);
  }
  return { vi: vi.join(' '), en: en.join(' ') };
}
