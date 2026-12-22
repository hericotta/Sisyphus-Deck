/** Achievements, tasks and the player level. */

export function buildTasks({ tableData, mediaSrc, rewardsOf, textOrNull }) {
  console.log('Building game systems...');
  function taskEntry(row, extra = {}) {
    const title = textOrNull(row.TaskTitle);
    if (!title) return null;
    return {
      id: row.ID,
      title,
      description: textOrNull(row.TaskDes),
      detail: textOrNull(row.TaskDetail),
      goal: row.FinishEvent?.Num ?? null,
      rewards: rewardsOf(row.RewardList),
      ...extra
    };
  }
  // Achievements that are open in game (the beta lists 69: 51 with text plus
  // these 18) but have no title or description in this textmap. Their goal is
  // taken from the table's own condition note; only 1071's title is known,
  // from the beta achievement screen.
  const ACHIEVEMENT_FALLBACK = {
    1071: { title: ["出发了！", "Lên Đường!", "Setting Off!"], goal: ["完成主线序章「肇始之地」", "Hoàn thành Chương Mở Đầu「Vùng Đất Khởi Nguyên」 cốt truyện chính", "Complete the Main Story Prologue \"Land of Beginnings\""] },
    1058: { title: null, goal: ["完成主线第三章", "Hoàn thành Chương 3 cốt truyện chính", "Complete Main Story Chapter 3"] },
    1067: { title: null, goal: ["累计赚取100,000贝里", "Tích lũy kiếm được 100.000 Cree", "Earn a total of 100,000 Cree"] },
    1068: { title: null, goal: ["累计赚取300,000贝里", "Tích lũy kiếm được 300.000 Cree", "Earn a total of 300,000 Cree"] },
    1069: { title: null, goal: ["累计赚取500,000贝里", "Tích lũy kiếm được 500.000 Cree", "Earn a total of 500,000 Cree"] },
    1070: { title: null, goal: ["累计赚取1,000,000贝里", "Tích lũy kiếm được 1.000.000 Cree", "Earn a total of 1,000,000 Cree"] },
    1053: { title: null, goal: ["满星完成“深渊秘境”第一部分", "Hoàn thành phần 1 của「Bí Cảnh Vực Thẳm」 với số sao tối đa", "Complete Part 1 of \"Abyssal Secret Realm\" with full stars"] },
    1054: { title: null, goal: ["通关所有金币副本", "Vượt qua tất cả phó bản Cree", "Clear every Cree Dungeon"] },
    1055: { title: null, goal: ["通关所有升级材料副本", "Vượt qua tất cả phó bản nguyên liệu nâng cấp", "Clear every Upgrade Material Dungeon"] },
    1056: { title: null, goal: ["通关所有天赋材料副本", "Vượt qua tất cả phó bản nguyên liệu Thiên Phú", "Clear every Talent Material Dungeon"] },
    1059: { title: null, goal: ["完成所有“新航导向”任务", "Hoàn thành tất cả nhiệm vụ Tân thủ", "Complete every Beginner mission"] },
    1060: { title: null, goal: ["累计5天完成所有日常任务", "Hoàn thành tất cả nhiệm vụ hằng ngày trong tổng cộng 5 ngày", "Complete all daily missions on 5 days in total"] },
    1061: { title: null, goal: ["完成10个成就", "Hoàn thành 10 thành tựu", "Complete 10 achievements"] },
    1062: { title: null, goal: ["完成30个成就", "Hoàn thành 30 thành tựu", "Complete 30 achievements"] },
    1063: { title: null, goal: ["完成50个成就", "Hoàn thành 50 thành tựu", "Complete 50 achievements"] },
    3064: { title: null, goal: ["在舱内实况探班并获取好感1次", "Ghé thăm Trực Tiếp Khoang Tàu và nhận Độ Thân Thiết 1 lần", "Visit Cabin Live and gain Affinity 1 time"] },
    3065: { title: null, goal: ["在舱内实况探班并获取好感10次", "Ghé thăm Trực Tiếp Khoang Tàu và nhận Độ Thân Thiết 10 lần", "Visit Cabin Live and gain Affinity 10 times"] },
    3066: { title: null, goal: ["在舱内实况探班并获取好感50次", "Ghé thăm Trực Tiếp Khoang Tàu và nhận Độ Thân Thiết 50 lần", "Visit Cabin Live and gain Affinity 50 times"] },
  };
  function achievementFallback(row) {
    const entry = ACHIEVEMENT_FALLBACK[row.ID];
    if (!entry) return null;
    const plain = (zh, vi, en) => ({ key: null, zh, vi, en, translations: {} });
    const goal = plain(...entry.goal);
    return {
      id: row.ID,
      title: entry.title ? plain(...entry.title) : goal,
      description: entry.title ? goal : null,
      detail: null,
      goal: row.FinishEvent?.Num ?? null,
      rewards: rewardsOf(row.RewardList)
    };
  }
  const achievementTypes = (tableData.AchievementType || [])
    .slice()
    .sort((a, b) => (a.Sort ?? a.ID) - (b.Sort ?? b.ID))
    .map((type) => ({
      id: type.ID,
      name: textOrNull(type.Name),
      // The voyage log and the armament file have an emblem of their own on R2.
      iconSrc: mediaSrc('icons', `achievement_icon_${{ 1: 'voyage', 4: 'armament' }[type.ID] ?? 'trophy'}`),
      entries: (tableData.TaskAchievement || [])
        .filter((row) => row.Type === type.ID && row.Open !== 0)
        .sort((a, b) => (a.Sort ?? a.ID) - (b.Sort ?? b.ID))
        .map((row) => taskEntry(row) ?? achievementFallback(row))
        .filter(Boolean)
    }))
    .filter((type) => type.entries.length);
  const tasks = {
    main: (tableData.TaskMain || []).map((row) => taskEntry(row)).filter(Boolean),
    daily: (tableData.TaskDaily || []).map((row) => taskEntry(row)).filter(Boolean),
    weekly: (tableData.TaskWeekly || []).map((row) => taskEntry(row)).filter(Boolean),
    novice: (tableData.TaskNovice || [])
      .map((row) => taskEntry(row, { day: row.UnlockDate ?? null }))
      .filter(Boolean)
  };

  return { achievementTypes, tasks };
}

export function buildPlayerLevel({ tableData, textOrNull }) {
  // ---- Player (Navigator) level (PlayerLevel) ----
  // MaxWood / MaxMonster belong to the removed base-building mode and are left out.
  const playerLevelRows = (tableData.PlayerLevel || []).slice().sort((a, b) => a.ID - b.ID);
  const playerLevel = {
    stamina: textOrNull('Resource.1008'),
    levels: playerLevelRows.map((row) => ({ level: row.ID, exp: row.UpgradeExperience > 0 ? row.UpgradeExperience : null, maxStamina: row.MaxStamina ?? null, staminaReward: row.AwardStamina ?? null })),
    totalExp: playerLevelRows.reduce((sum, row) => sum + (row.UpgradeExperience > 0 ? row.UpgradeExperience : 0), 0)
  };

  return playerLevel;
}
