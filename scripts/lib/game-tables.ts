/**
 * The game tables as the build reads them: the fields the scripts use, with the type each one has
 * in data/source and in the later build (data/archive-overlay/game-tables.json). A field that some
 * rows leave out is optional.
 */

/** What every row has. `Comment` is the designers' note. */
export interface Row { ID: number; Comment?: string }

/** Something given or paid: `Type` says which table the ID is in (REWARD_TABLE in items.ts). */
export interface Reward { Type: number; ID: number; Num: number }
/** One of the rewards of a drop pool. */
export interface WeightedReward extends Reward { Weight: number }

/** What has to happen before something opens or counts as done. */
interface Condition { EventType: number; Num: number; Cond1?: number; Cond2?: number[] }
interface Attribute { Type: number; Val: number }
interface Stats {
  AttrTypeHp: number; AttrTypeAtt: number; AttrTypeDef: number; AttrTypeCriMil: number; AttrTypeCriDmgMil: number; AttrTypeCriResMil: number;
  AttrTypeBlockMil: number; AttrTypeHitMil: number; AttrTypeEvaMil: number;
}

export interface GameTables {
  AchievementType: (Row & { Name: string; Sort: number })[];
  AvgConfig: (Row & { FileName: string; SummaryKey: string; TitleKey: string })[];
  BirthdayReply: (Row & { Review: number; Text: string })[];
  BoardBg: (Row & {
    Bg: string; BgmName: string; Des: string; Name: string; Sort: number; Spine?: string; UnlockParam: number; UnlockType: number;
    Video?: string;
  })[];
  Box: (Row & { Icon: string; RareLevel: number; RewardList: Reward[]; StringDesID: string; StringID: string; Type: number })[];
  Buff: (Row & { Cond?: string; DataName: string; Des: string; Effect?: string; Icon?: string; Name: string; RereLevel?: number })[];
  Building: (Row & { BuildingIconBg?: string; ConstName: string; DesStOrnamentStoreID?: string; StOrnamentStoreID?: string })[];
  /** MinLevel: the affinity level the line needs, 0 for none. */
  CabinLine: (Row & { Cabin: number; HeroId: number; MinLevel: number; Period: number; Review: number; Text: string; TextKey: string; Weight: number })[];
  CrewLine: (Row & { HeroId: number; Text: string; TopicId: number })[];
  CrewReply: (Row & { Hero1: number; Hero2?: number; Reply1: string; Reply2?: string; Text: string; TopicId: number })[];
  CrewTopic: (Row & { Heroes: number[]; Kind: number; Review: number; Slot: number; Title: string })[];
  Drop: (Row & { DropPoolIds?: number[] })[];
  DropPool: (Row & { DropRate: number; RewardPools?: WeightedReward[] })[];
  Equip: (Row & {
    BaseExp: number; CoinCost: number; DeductList: Reward[]; Group: number; Icon: string; MainAttrs: number[]; MaxLevel: number;
    Position: number; Rare: number; Star: number; StringID: string; Suit: number;
  })[];
  EquipAttr: (Row & { AttrType: number; MainBase: number; MainGrow: number; MainGrowMil: number; Rare: number })[];
  /** `RequireExp` leads from `Level` to the next. */
  EquipExp: (Row & { Level: number; Rare: number; RequireExp: number })[];
  EquipMaterial: (Row & { Exp: number; Sort: number })[];
  /** By rarity; the numbers of a roll are permille. */
  EquipQuality: (Row & { MainRandMax: number; MainRandMin: number; SubFloat: string; SubInitWeights: string; SubRatio: number })[];
  EquipRecommend: (Row & {
    MainBottom: number[]; MainHeadwear: number[]; MainLegwear: number[]; MainNeck: number[]; MainShoes: number[]; MainTop: number[];
    SubAttrs: number[]; SuitPieces: number[]; Suits: number[];
  })[];
  EquipSubAttr: (Row & { SubMax: number; SubMin: number; Weight: number })[];
  EquipSuit: (Row & { Attr2: Attribute[]; Attr4: Attribute[]; Icon: string; Name: string })[];
  FarmlandLevel: (Row & { LandNum: number })[];
  /** Unit.Occupation, the rarity, and what the whole team gets: AttrType 1 max HP, 2 base ATK, 3 energy regeneration, in 1/10000. */
  FormationBonus: (Row & { Occupation: number; RareLevel: number; AttrType?: number; Value?: number })[];
  Function: (Row & { ConstName: string; Name: string; Sort: number; URL?: string; Closed?: number; UnlockList?: Condition[] })[];
  Furniture: (Row & {
    Category: number; Desc: string; Icon: string; Name: string; Place: number; Res: string; SizeX: number; SizeY: number;
    ThemeID: number;
  })[];
  FurnitureCategory: (Row & { Name: string; Sort: number })[];
  FurnitureTheme: (Row & { Desc: string; Name: string })[];
  Gacha: (Row & {
    Gacha3StarHeroDes: string; Gacha3StarHeroOddDes: string; Gacha4StarHeroDes: string; Gacha4StarHeroOddDes: string;
    Gacha5StarHeroDes: string; Gacha5StarHeroOddDes: string; GachaBgDes: string; GachaCostDiamond: number; GachaCostItem: number;
    GachaDescription: string; GachaTabDes: string; GachaType: number; GachaUniCost: number; Rare3Pool: number; Rare4Pool: number;
    Rare5Pool: number; Rare5UpOdds?: number; Rare5UpPoolList?: number[]; DiscountNum?: number; Free5StarTime?: number;
    Free5StarList?: number[]; FirstTimeFixedHero?: number;
  })[];
  GachaOddsHero: (Row & { WeightList: { Rare: number; Weight: number }[] })[];
  GachaOddsSubCard: (Row & { WeightList: { Rare: number; Weight: number }[] })[];
  GachaPool: (Row & { CardPoolList: { CardWeight: number; CardIDList?: number[]; RewardType?: number }[] })[];
  GachaType: (Row & { GachaType: number; Rare4CertainNum: number; Rare5CertainNum: number })[];
  GatherObjects: (Row & {
    Icon: string; Limit: number; MaxRegenerateTime?: number; MinRegenerateTime?: number; RewardList?: Reward[]; StaminaCost: number;
    StringDesID?: string; StringID?: string; Type: number; Speed?: number; DisappearTime?: number; MaxEatNum?: number;
    CoinCost?: number; CropMiddleTime?: number; Exp?: number; FertilizerConsume?: number; LifeSkillType?: number;
  })[];
  Goods: (Row & {
    Icon?: string; ItemType: number; RareLevel?: number; RestoreNum?: number; StringDesID: string; StringID: string; ConstName?: string;
  })[];
  HeadIcon: (Row & { Cond1?: number; Des: string; EventType: number; Icon: string; Name: string; Num?: number })[];
  Hero: (Row & {
    Baseinfo: string; Birthday?: string; CV: string; Cexprience: string; Cstory: string; DataName: string; Description: string;
    DisassembleItem: number; DisassembleItemNum: number; GiftPreference: number[]; Name: string; NameEng: string; Power: number;
    RareLevel: number; SameItemIDs: number; UnitID: number;
  })[];
  HeroBreak: (Row & Stats & { BreakLevel: number; DeductList?: Reward[]; Dialog: string; HeroID: number; HeroLevelUpLimit: number })[];
  HeroLevel: (Row & Stats & { HeroID: number; Level: number; RequireExp: number; RequireGold: number })[];
  HeroStar: (Row & {
    DeductList?: Reward[]; HeroID: number; SkillID1: string; SkillID2: string; SkillID3: string; StarLevel: number;
  })[];
  HeroState: (Row & {
    Cabin: number; Cond: number; Doing?: string; DoingKey: string; FromHour: number; HeroId: number; Place?: string; PlaceKey?: string;
    Review?: number; Source: number; ToHour: number; Weight: number;
  })[];
  HeroTalentLayout: (Row & { Bg: string })[];
  HeroTalentLevel: (Row & {
    Level: number; LevelGroup: number; SkillRateMil?: number; DeductList?: Reward[]; UnlockList?: Condition[]; SkillRate2Mil?: number;
  })[];
  HeroTalentNode: (Row & {
    HeroID: number; LevelGroup: number; MaxLevel: number; NodeType: number; SkillSlot?: number; Slot: number; AttrList?: Attribute[];
    UnlockList?: Condition[]; BuffName?: string; Des?: string; Icon?: string; Name?: string;
  })[];
  HobbyDialogue: (Row & { Class: number; Fid: number; Next: number[]; Origin: number; Text: string[] })[];
  HobbyLevel: (Row & Partial<Stats> & {
    Dialogue?: number; HeroID: number; Level: number; RequireExp?: number; RewardList?: Reward[]; Story?: string; Archive?: string;
    ArchiveTitle?: string;
  })[];
  HobbyPush: (Row & { DayStartId: number; FromHour: number; HeroId: number; Review: number; ToHour: number })[];
  ItemCompose: (Row & { Category: number; DeductList: Reward[]; ItemID: number; Mode: number; RewardList: Reward[]; Sort: number })[];
  LetterTemplate: (Row & { Day: number; HeroId: number; Review: number; Text: string; TextKey: string; Type: number })[];
  LoginReward: (Row & { DeductList?: Reward[]; RegularRewardList: Reward[]; Type: number; ExtraRewardList?: Reward[] })[];
  MiniGameReward: (Row & {
    ActKey: string; CondType: number; DescKey?: string; Group: number; Sort: number; Need?: number; Rewards?: Reward[];
    CostCoin?: number; Limit?: number; LimitCycle?: number;
  })[];
  MomentPost: (Row & {
    HeroId: number; OffsetMinutes: number; Review?: number; Sort: number; Text: string; UnlockLevel: number; Image?: string;
    Kind?: number; Private?: number; ChapterId?: number;
  })[];
  Monster: (Row & {
    Career: number; DataName: string; Description: string; GrowthCurve: number; MosterHeadIcon?: string; Name: string; Rating: number;
    Skills?: number[]; UnitID: number;
  })[];
  MonsterGrowth: (Row & Stats & { CurveID: number; Level: number })[];
  MonsterLevel: (Row & Stats & { DropCoin: number; DropGoods1: number; Level: number; MonsterID: number })[];
  MonsterSkill: (Row & { Des: string; Icon: string; Name: string })[];
  NPCVoice: (Row & { FileName: string; VoiceDes: string; VoiceName: string })[];
  PlayEvent: (Row & { Enabled: number; Param?: number })[];
  PlayEventLine: (Row & { Event: number; Review: number; Text: string; TextKey: string; Cond?: number; HeroId?: number })[];
  PlayerInit: (Row & { Reward: Reward })[];
  PlayerLevel: (Row & { AwardStamina: number; MaxMonster: number; MaxStamina: number; MaxWood: number; UpgradeExperience: number })[];
  ProgressBox: (Row & { Activity: number; RewardList: Reward[]; Type: number })[];
  Recharge: (Row & { China: number; Other: number })[];
  RechargeDiamond: (Row & {
    FirstExtraNum: number; Num: number; Online: number; Order: number; OtherExtraNum: number; PayID: number; Res: number;
  })[];
  RechargeLimit: (Row & { AgeMax?: number; AgeMin?: number; MonthMax?: number; SingleMax?: number })[];
  Recipe: (Row & {
    Building: number; CoinCost: number; DesStringID: string; Exp: number; Icon: string; LifeSkillType: number; RareLevel: number;
    RewardList: Reward[]; StringID: string; Timecost: number; UnlockList: Condition[]; DeductList?: Reward[];
  })[];
  RelationTier: (Row & { Level: number; Name: string; Review: number; Heart?: string; HeroId?: number; MomentPost?: number })[];
  Res: (Row & { ConstName: string; DesStringID: string; Icon: string; RareLevel: number; StringID: string })[];
  ResDungeon: (Row & {
    Background: string; BannerIcon: string; Des: string; Name: string; Sort: number; StageList: number[]; SubTitle: string;
    UnlockList?: Condition[];
  })[];
  ScratchPrize: (Row & { Level: number; MultPct: number; Tier: number; Weight: number })[];
  ScratchTicket: (Row & { BonusID: number; BonusNum: number; BonusType: number; DailyLimit: number; NameKey: string; Price: number })[];
  SdCommander: (Row & {
    Desc: string; DescKey: string; DurMs: number; Icon: string; Kind: string; Mode: number; Name: string; NameKey: string; P1: number;
    P2: number; Pool: number; Side: number; Target: number; Tier: number; Type: number; CdSec: number; UnlockSec: number;
  })[];
  SdEvent: (Row & {
    DescKey: string; DurMs: number; Kind: string; Mode: number; NameKey: string; P1: number; P2: number; Type: number; WarnMs: number; Weight: number;
  })[];
  SdModeRule: (Row & { Key: string; Mode: number; Value: number })[];
  SdModeUnit: (Row & { Field: string; Mode: number; UnitId: number; Value: number })[];
  SdPreset: (Row & { NameKey: string; Side: number; Units: string; Weight: number })[];
  SdReward: (Row & { DescKey: string; Level: number; Need: number; Rewards: Reward[]; Type: number })[];
  SdRule: (Row & { Key: string; Value: number })[];
  SdUnit: (Row & {
    CdMs: number; Cost: number; DescKey: string; HeroId: number; Hp: number; InPool: number; Kind: string; MonsterId: number;
    Order: number; P1: number; P2: number; P3: number; P8: number; Side: number; SkillCdMs: number; Tier: number;
  })[];
  ShipCabin: (Row & {
    Bg: string; Deck: number; En: string; Key: string; Kind: number; Name: string; NameKey: string; Open: number; Order: number;
    Theater: number; BgNight?: string;
  })[];
  Shop: (Row & { ConstName: string; RefreshCycle: number; Reward: Reward })[];
  ShopRefreshPool: (Row & {
    Deduct: Reward; Reward: Reward; ShopID: number; Weight: number; Param?: number[]; PurchaseLimit?: number;
  })[];
  ShopSlot: (Row & { Pool: number[]; ShopID: number; UnlockLevel: number })[];
  Skill: (Row & {
    CD?: string; DataName: string; Description?: string; Icon?: string; Icon2?: string; IsUltimate: number; Name?: string;
    Type?: string; InitCD?: string; Cost?: string;
  })[];
  /** SourceType 5: it comes with the Tidemark whose ID is in Source. Series is a key of the text map. */
  Skin: (Row & { HeroID: number; Series?: string; SkinDes: string; SkinName: string; Source: string; SourceType: number })[];
  Stage: (Row & {
    Avg1?: string; BaseCond?: string; Chapter: number; CommentLevel: number; ConsumeAmount: number; ConsumeType: number;
    DropCoin: number; DropID: number; ItemPreview?: string; LimitTime: number; MobStage: number; MonsterPreview?: string[];
    PlayerEXP: number; StageDescription: string; StageHard: number; StageIcon: string; StageIndex: string; StageName: string;
    StagePrefab: string; StageType: number; Avg2?: string; UnlockList?: Condition[]; RepeatDropID?: number;
    FirstClearHeroes?: number[];
  })[];
  StageChapter: (Row & {
    ChaperIcon: string; StageChapterDes: string; StageChapterName: string; StageChapterNumber: string; StagePrefab: string;
    UnlockStage?: number;
  })[];
  SubCard: (Row & {
    Baseinfo: string; Cexprience: string; DataName: string; Description: string; DisassembleItem: number; DisassembleItemNum: number;
    EquipBuff: string[]; EquipDesc: string[]; HeroID: number; Name: string; RareLevel: number; UnlockTalentPools: number[];
  })[];
  SubCardBreak: (Row & Partial<Stats> & {
    BreakLevel: number; DeductList?: Reward[]; HeroLevelUpLimit: number; StarDes: string; SubCardID: number;
  })[];
  SubCardExp: (Row & { RequireExp: number })[];
  SubCardLevel: (Row & Stats & { DeductList: Reward[]; Level: number; SubCardID: number })[];
  SubCardMaterial: (Row & { Exp: number; Sort: number })[];
  SubCardTalent: (Row & { Des: string; Icon: string; Name: string; Type: number })[];
  SubCardTalentLevel: (Row & { AttrList: Attribute[]; DeductList: Reward[]; Level: number; SubCardTalentID: number })[];
  SubCardTalentPool: (Row & { TalentPools: { ID: number; Weight: number }[]; UnlockList?: Condition[] })[];
  TaskAchievement: (Row & {
    FinishEvent: Condition; Open: number; RewardList: Reward[]; Sort: number; TaskDes: string; TaskTitle: string; Type: number;
    URL?: string;
  })[];
  TaskDaily: (Row & {
    FinishEvent: Condition; RewardList: Reward[]; TaskDes: string; TaskTitle: string; URL?: string; Cond?: string;
  })[];
  TaskMain: (Row & {
    FinishEvent: Condition; RewardList: Reward[]; TaskDes: string; TaskDetail: string; TaskTitle: string; URL: string; Cond?: string;
  })[];
  TaskNovice: (Row & {
    FinishEvent: Condition; RewardList: Reward[]; TaskDes: string; TaskTitle: string; URL: string; UnlockDate: number; Cond?: string;
  })[];
  TaskWeekly: (Row & {
    FinishEvent: Condition; RewardList: Reward[]; TaskDes: string; TaskTitle: string; URL: string; Cond?: string;
  })[];
  TheaterScene: (Row & { Cabin: number; DescKey: string; NameKey: string })[];
  TouchLine: (Row & { ProfileKey: string; Review: number; Text: string; Voice?: string; Weight: number; Zone: number })[];
  Tower: (Row & {
    Background: string; Banner: string; BuffPool: number[]; Des: string; Detail: string; EndTime: number; Name: string;
    StageList: number[]; StartTime: number; Type: number;
  })[];
  TowerStage: (Row & {
    BuffSlot: number; Goal1Num: number; Goal1Type: number; Goal2Num: number; Goal2Type: number; Goal3Num: number; Goal3Type: number;
    Index: number; TowerID: number;
  })[];
  UnionBuildingLv: (Row & { DeductList?: Reward[] })[];
  UnionDonate: (Row & { Cost: number; RewardList: Reward[] })[];
  UnionGoods: (Row & { Des: string; Icon: string; Name: string; RareLevel: number })[];
  Unit: (Row & {
    BattleRole: number; DamageType: number; DataName: string; Occupation?: number; Position: number; SearchRadius: number; Type: number;
    AttackSkill?: number; MagicResist?: number; MoveSpeed?: number; PhysResist?: number; Skill1?: number; Skill2?: number;
  })[];
  Voice: (Row & { FileName?: string; HeroID: number; VoiceDes?: string; VoiceName: string; FinishEvent?: Condition })[];
  // Read by the name of a field only (life.ts).
  ArmorStoreLevel: Row[];
  HallLevel: (Row & { CoinPerMin: number; RaidAmount: number })[];
  OrnamentStoreLevel: Row[];
  SawmillLevel: (Row & { MaxWood: number })[];
}

export type TableName = keyof GameTables;
