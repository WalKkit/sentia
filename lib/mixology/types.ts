import type { GameGarnish, GameGlass, GameIce } from "./game-assets";

export const moods = [
  "忧郁",
  "开心",
  "激动",
  "想庆祝",
  "难过",
  "愤怒",
] as const;
export const contexts = [
  "刚下班／刚放学",
  "工作／学习中",
  "休息放空",
  "宅家独处",
  "和朋友相聚",
  "出门玩耍",
] as const;
export const tastes = [
  "偏甜",
  "偏酸",
  "偏苦",
  "酸甜平衡",
  "清爽清淡",
  "果香浓郁",
] as const;
export const strengths = ["无酒精", "轻一点", "适中", "浓郁一点"] as const;
export const glasses = ["高脚鸡尾酒杯", "矮杯", "高杯", "圆肚高脚杯"] as const;
export const bases = [
  "保留原饮品",
  "牛奶",
  "橙汁",
  "莓果汁",
  "气泡水",
] as const;
export const fruits = ["柠檬片", "橙片", "草莓", "樱桃", "不放"] as const;
export const decorations = ["蝴蝶结", "爱心", "星星", "小花", "不放"] as const;
export type Answers = {
  mood: (typeof moods)[number];
  context: (typeof contexts)[number];
  taste: (typeof tastes)[number];
  strength: (typeof strengths)[number];
};
export type Drink = {
  id: string;
  name: string;
  tasteTags: Answers["taste"][];
  strength: Answers["strength"];
  alcoholFreeAdaptation: boolean;
  style: string;
  glass: (typeof glasses)[number];
  color: string;
  opacity: number;
  image: string;
};
export type RecommendationBatch = {
  id: string;
  answersSnapshot: Answers;
  items: { drinkId: string; reason?: string }[];
  source: "ai" | "fallback";
  createdAt: number;
};
export type Artwork = {
  drinkId: string;
  gameGlass: GameGlass;
  ice: GameIce;
  garnish: GameGarnish;
  glass: (typeof glasses)[number];
  base: (typeof bases)[number];
  fruit: (typeof fruits)[number];
  decoration: (typeof decorations)[number];
  name: string;
  message: string;
  nameInitialized: boolean;
  revision: number;
  lastExportedRevision: number | null;
};
export const stages = [
  "adult",
  "questions",
  "recommendations",
  "decorate",
  "text",
  "preview",
] as const;
export type Progress = {
  schemaVersion: 1;
  adultConfirmed: boolean;
  stage: (typeof stages)[number];
  answers: Partial<Answers>;
  batches: RecommendationBatch[];
  artwork: Artwork | null;
  lastModifiedAt: number;
};
