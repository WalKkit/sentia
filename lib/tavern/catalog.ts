import {
  type GameGarnish,
  type GameGlass,
  type GameIce,
  gameGarnishes,
  gameGlasses,
  gameIce,
} from "../mixology/game-assets";
import { type DiyMaterial, initialDiyMaterials } from "./materials";
import screenshotMenu from "./screenshot-menu.json";

export const tables = ["01", "02", "03", "04", "05", "06"];
export const categories = ["清爽气泡", "酸甜果香", "醇厚经典"] as const;
export const feedbackTags = [
  "喜欢清爽",
  "喜欢气泡",
  "喜欢果香",
  "喜欢微苦",
  "太甜",
  "太酸",
  "酒感太强",
] as const;

export type MenuItem = {
  id: string;
  name: string;
  englishName: string;
  ingredients: string;
  method: string;
  image: string;
  category: (typeof categories)[number];
  flavor: string;
  tags: string[];
  price: number;
  available: boolean;
  alcoholMl: number | null;
  recipeNote?: string;
};

export const menuVersion = "screenshots-2026-12-12-v2";

export const initialMenu: MenuItem[] = screenshotMenu.map((item) => ({
  ...item,
  category: item.category as MenuItem["category"],
}));

export function replaceScreenshotMenu(saved: MenuItem[]): MenuItem[] {
  return initialMenu.map((item) => {
    const existing =
      saved.find((old) => old.id === item.id) ??
      saved.find(
        (old) =>
          old.englishName.toLowerCase() === item.englishName.toLowerCase(),
      );
    return existing
      ? {
          ...item,
          price: existing.price,
          available: existing.available,
          alcoholMl:
            existing.id === item.id ? existing.alcoholMl : item.alcoholMl,
        }
      : { ...item };
  });
}

export type Ingredient = {
  id: string;
  label: string;
  cost: number;
  ml: number;
  abv: number;
  available: boolean;
  color: string;
  tags: string[];
};

export type Build = {
  ingredients?: string[];
  base: string;
  mixer: string;
  glass: GameGlass;
  ice: GameIce;
  garnish: GameGarnish;
};

export const defaultBuild: Build = {
  base: "gin",
  mixer: "tonic",
  glass: "古典杯",
  ice: "大方冰",
  garnish: "青柠",
};

export type Pricing = {
  materials: DiyMaterial[];
  bases: Ingredient[];
  mixers: Ingredient[];
  garnishes: Record<GameGarnish, number | null>;
  glasses: Record<GameGlass, boolean>;
  ice: Record<GameIce, number | null>;
  markup: number;
  minimum: number;
};

export const initialPricing: Pricing = {
  materials: initialDiyMaterials,
  bases: [
    {
      id: "gin",
      label: "金酒",
      cost: 900,
      ml: 40,
      abv: 40,
      available: true,
      color: "#e7eac8",
      tags: ["草本"],
    },
    {
      id: "rum",
      label: "白朗姆",
      cost: 900,
      ml: 40,
      abv: 40,
      available: true,
      color: "#ede6be",
      tags: ["清爽清淡"],
    },
    {
      id: "whiskey",
      label: "波本威士忌",
      cost: 1300,
      ml: 40,
      abv: 40,
      available: true,
      color: "#b97542",
      tags: ["酒感明显", "木香"],
    },
    {
      id: "tequila",
      label: "龙舌兰",
      cost: 1100,
      ml: 40,
      abv: 40,
      available: true,
      color: "#efca8d",
      tags: ["草本"],
    },
  ],
  mixers: [
    {
      id: "tonic",
      label: "汤力水",
      cost: 450,
      ml: 120,
      abv: 0,
      available: true,
      color: "#e0eac7",
      tags: ["气泡", "偏苦", "清爽清淡"],
    },
    {
      id: "soda",
      label: "苏打水",
      cost: 300,
      ml: 120,
      abv: 0,
      available: true,
      color: "#f0efe0",
      tags: ["气泡", "清爽清淡"],
    },
    {
      id: "orange",
      label: "橙汁",
      cost: 500,
      ml: 120,
      abv: 0,
      available: true,
      color: "#f49c4a",
      tags: ["果香浓郁", "偏甜"],
    },
    {
      id: "grapefruit",
      label: "西柚汁",
      cost: 550,
      ml: 120,
      abv: 0,
      available: true,
      color: "#eda093",
      tags: ["果香浓郁", "偏酸", "偏苦"],
    },
  ],
  garnishes: {
    不放: 0,
    西柚片: 200,
    糖圈: 50,
    柠檬皮: 100,
    桃子片: 250,
    樱桃: 150,
    柠檬片: 150,
    橙皮: 100,
    双樱桃: 250,
    菠萝: 250,
    青柠: 150,
    薄荷: 120,
    双莓果串: 300,
    橄榄串: 250,
  },
  glasses: {
    古典杯: true,
    马天尼杯: true,
    碟形杯: true,
    玛格丽特杯: true,
    香槟杯: true,
    飓风杯: true,
  },
  ice: {
    不放: 0,
    三块冰: 50,
    大方冰: 100,
    球冰: 150,
    五块冰: 80,
    长条冰: 150,
    碎冰: 100,
  },
  markup: 3,
  minimum: 3800,
};

export const glassCapacity: Record<GameGlass, number> = {
  古典杯: 260,
  马天尼杯: 160,
  碟形杯: 180,
  玛格丽特杯: 230,
  香槟杯: 190,
  飓风杯: 370,
};

export const glassOptions = Object.keys(gameGlasses) as GameGlass[];
export const iceOptions = ["不放", ...Object.keys(gameIce)] as GameIce[];
export const garnishOptions = [
  "不放",
  ...Object.keys(gameGarnishes),
] as GameGarnish[];

export function quoteBuild(build: Build, pricing: Pricing) {
  const base = pricing.bases.find(
    (item) => item.id === build.base && item.available,
  );
  const mixer = pricing.mixers.find(
    (item) => item.id === build.mixer && item.available,
  );
  const iceCost = pricing.ice[build.ice];
  const garnishCost = pricing.garnishes[build.garnish];
  if (
    !base ||
    !mixer ||
    !pricing.glasses[build.glass] ||
    iceCost == null ||
    garnishCost == null
  ) {
    throw new Error("有材料已售罄，请重新选择。");
  }
  const ml = base.ml + mixer.ml;
  const iceSpace =
    build.ice === "不放"
      ? 0
      : build.ice === "大方冰" || build.ice === "球冰"
        ? 65
        : 45;
  if (ml + iceSpace > glassCapacity[build.glass]) {
    throw new Error("当前杯型放不下这份配方和冰块，请换杯或减少冰块。");
  }
  const cost = base.cost + mixer.cost + iceCost + garnishCost;
  return {
    build,
    base,
    mixer,
    ml,
    cost,
    price: Math.max(
      pricing.minimum,
      Math.ceil((cost * Math.round(pricing.markup * 100)) / 10_000) * 100,
    ),
    alcoholMl: (base.ml * base.abv + mixer.ml * mixer.abv) / 100,
    tags: [...new Set([...base.tags, ...mixer.tags])],
  };
}

export function money(cents: number) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    minimumFractionDigits: 0,
  }).format(cents / 100);
}
