/**
 * Another version of the opening of the main story, in Atlas: scripts of the
 * archive's game files that no table of this build names (01001001bb is the
 * scene before battle 1 of part 1). They carry no titles, so these are ours.
 */
const FILE = /^(0100([12])(\d{3}))(bb|ps|ab)$/;
const PARTS = ['bb', 'ps', 'ab'];

const TITLES = {
  '1-1': ['风暴之中', 'Giữa cơn bão', 'In the Storm'],
  '1-2': ['云梦宝船', 'Bảo Thuyền Yunmeng', 'The Yunmeng Treasure Ship'],
  '1-3': ['名为零的少年', 'Thiếu niên tên Zero', 'A Boy Named Zero'],
  '1-4': ['靠岸', 'Cập bờ', 'Landfall'],
  '1-5': ['碑阵的拒绝', 'Bị Trận Bia từ chối', 'Refused by the Stele Array'],
  '1-6': ['守碑人', 'Người Giữ Bia', 'The Stele Keeper'],
  '1-7': ['祭典', 'Lễ hội Atlas', 'The Festival of Atlas'],
  '1-8': ['放大装置', 'Thiết bị khuếch đại', 'The Amplifier'],
  '1-9': ['戏中人', 'Người trong vở kịch', 'The Man in the Play'],
  '1-10': ['众矢之的', 'Cái đích của mọi người', "Everyone's Target"],
  '2-1': ['两只陶罐', 'Hai chiếc vò gốm', 'Two Clay Jars'],
  '2-2': ['坚守', 'Trụ vững', 'Hold the Line'],
  '2-3': ['最后的对接', 'Ghép nối cuối cùng', 'The Final Docking'],
  '2-4': ['属于这个时代的方式', 'Cách của thời đại này', "This Age's Own Way"],
  '2-5': ['暴走', 'Mất kiểm soát', 'Out of Control'],
  '2-6': ['火力支援', 'Chi viện hỏa lực', 'Fire Support'],
  '2-7': ['风声', 'Tiếng gió', 'The Sound of Wind'],
  '2-8': ['算总账', 'Tính sổ', 'Settling the Bill'],
  '2-9': ['重要的事', 'Việc quan trọng', 'The Important Thing']
};

/** Where a file belongs, or null. Ids rise in reading order and stay clear of the five digits AvgConfig uses. */
export function atlasScript(fileName) {
  const [, digits, part, number, place] = FILE.exec(fileName) ?? [];
  return digits ? { id: Number(digits) * 10 + PARTS.indexOf(place), arc: `${part}-${Number(number)}` } : null;
}

export function atlasTitle(index) {
  const [zh, vi, en] = TITLES[index];
  return { key: null, zh, vi, en };
}
