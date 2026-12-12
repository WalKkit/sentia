export const materialGroups = [
  { id: "base", label: "基酒", hint: "决定主要酒香，也可以不加", limit: 1 },
  {
    id: "flavor",
    label: "风味酒",
    hint: "增加果香、咖啡香或微苦层次",
    limit: 2,
  },
  { id: "acid", label: "酸味材料", hint: "为配方调节酸度", limit: 1 },
  { id: "sweet", label: "糖浆与甜味", hint: "调节甜度，带入香气", limit: 2 },
  { id: "fruit", label: "果汁与果泥", hint: "搭配主要果味与颜色", limit: 2 },
  {
    id: "sparkling",
    label: "气泡与软饮",
    hint: "增加气泡，调整浓淡",
    limit: 1,
  },
  {
    id: "creamy",
    label: "奶、茶与咖啡",
    hint: "尝试奶香、茶香或咖啡风格",
    limit: 2,
  },
  { id: "fresh", label: "新鲜食材与香料", hint: "加入少量新鲜香气", limit: 3 },
] as const;

export type MaterialGroup = (typeof materialGroups)[number]["id"];
export type MaterialUnit = "ml" | "g" | "片" | "叶";
export type DiyMaterial = {
  id: string;
  label: string;
  group: MaterialGroup;
  unit: MaterialUnit;
  referenceAmount: number;
  referenceCost: number;
  min: number;
  max: number;
  suggested: number;
  abv: number;
  available: boolean;
  tags: string[];
};
export type RecipeAmount = { id: string; amount: number };
export type RecipeLine = RecipeAmount & {
  label: string;
  unit: MaterialUnit;
  cost: number;
};

// 成本按参考份量记为分，均为可由吧台修改的演示数据。
const rows: [
  string,
  string,
  MaterialGroup,
  number,
  number,
  number,
  number,
  number,
  string[],
][] = [
  ["gin", "金酒", "base", 40, 900, 40, 15, 60, ["草本"]],
  ["rum", "白朗姆", "base", 40, 900, 40, 15, 60, ["清爽清淡"]],
  ["vodka", "伏特加", "base", 40, 800, 40, 15, 60, ["酒感明显"]],
  ["tequila", "龙舌兰", "base", 40, 1100, 40, 15, 60, ["草本"]],
  ["whiskey", "波本威士忌", "base", 40, 1300, 40, 15, 60, ["酒感明显", "木香"]],
  ["brandy", "白兰地", "base", 40, 1200, 40, 15, 60, ["果香浓郁"]],
  [
    "orange-liqueur",
    "橙味利口酒",
    "flavor",
    20,
    500,
    40,
    5,
    30,
    ["果香浓郁", "偏甜"],
  ],
  [
    "coffee-liqueur",
    "咖啡利口酒",
    "flavor",
    20,
    450,
    20,
    5,
    30,
    ["咖啡香", "偏甜"],
  ],
  [
    "peach-liqueur",
    "蜜桃利口酒",
    "flavor",
    20,
    400,
    20,
    5,
    30,
    ["果香浓郁", "偏甜"],
  ],
  ["vermouth", "甜味美思", "flavor", 20, 350, 16, 5, 35, ["草本", "偏甜"]],
  ["campari", "金巴利", "flavor", 20, 450, 25, 5, 30, ["偏苦"]],
  ["aperol", "阿佩罗", "flavor", 20, 400, 11, 5, 35, ["偏苦", "果香浓郁"]],
  ["lemon-juice", "柠檬汁", "acid", 20, 180, 0, 5, 30, ["偏酸"]],
  ["lime-juice", "青柠汁", "acid", 20, 200, 0, 5, 30, ["偏酸"]],
  ["simple-syrup", "原味糖浆", "sweet", 15, 80, 0, 2.5, 25, ["偏甜"]],
  ["honey-syrup", "蜂蜜糖浆", "sweet", 15, 150, 0, 2.5, 25, ["偏甜"]],
  ["grenadine", "石榴糖浆", "sweet", 15, 120, 0, 2.5, 25, ["偏甜", "果香浓郁"]],
  ["vanilla-syrup", "香草糖浆", "sweet", 15, 130, 0, 2.5, 25, ["偏甜", "香草"]],
  ["osmanthus-honey", "桂花蜜", "sweet", 15, 180, 0, 2.5, 25, ["偏甜", "花香"]],
  [
    "passion-syrup",
    "百香果糖浆",
    "sweet",
    15,
    150,
    0,
    2.5,
    25,
    ["偏甜", "果香浓郁"],
  ],
  ["orange", "橙汁", "fruit", 120, 500, 0, 20, 150, ["果香浓郁", "偏甜"]],
  [
    "grapefruit",
    "西柚汁",
    "fruit",
    120,
    550,
    0,
    20,
    150,
    ["果香浓郁", "偏酸", "偏苦"],
  ],
  [
    "pineapple-juice",
    "菠萝汁",
    "fruit",
    100,
    450,
    0,
    20,
    150,
    ["果香浓郁", "偏甜"],
  ],
  [
    "cranberry-juice",
    "蔓越莓汁",
    "fruit",
    100,
    450,
    0,
    20,
    150,
    ["果香浓郁", "偏酸"],
  ],
  ["apple-juice", "苹果汁", "fruit", 100, 400, 0, 20, 150, ["果香浓郁"]],
  [
    "strawberry-puree",
    "草莓果泥",
    "fruit",
    30,
    350,
    0,
    10,
    50,
    ["果香浓郁", "偏甜"],
  ],
  ["soda", "苏打水", "sparkling", 120, 300, 0, 30, 160, ["气泡", "清爽清淡"]],
  [
    "tonic",
    "汤力水",
    "sparkling",
    120,
    450,
    0,
    30,
    160,
    ["气泡", "偏苦", "清爽清淡"],
  ],
  [
    "ginger-beer",
    "姜汁啤酒",
    "sparkling",
    120,
    500,
    0,
    30,
    160,
    ["气泡", "姜香"],
  ],
  ["cola", "可乐", "sparkling", 120, 300, 0, 30, 160, ["气泡", "偏甜"]],
  ["milk", "牛奶", "creamy", 100, 300, 0, 20, 150, ["奶香"]],
  ["cream", "淡奶油", "creamy", 30, 350, 0, 10, 50, ["奶香"]],
  ["coconut-milk", "椰奶", "creamy", 80, 400, 0, 20, 120, ["椰香", "奶香"]],
  ["cold-brew", "冷萃咖啡", "creamy", 60, 400, 0, 20, 100, ["咖啡香", "偏苦"]],
  ["black-tea", "红茶", "creamy", 100, 200, 0, 30, 150, ["茶香"]],
  ["jasmine-tea", "茉莉茶", "creamy", 100, 250, 0, 30, 150, ["茶香", "花香"]],
];

export const initialDiyMaterials: DiyMaterial[] = rows
  .map<DiyMaterial>(
    ([
      id,
      label,
      group,
      referenceAmount,
      referenceCost,
      abv,
      min,
      max,
      tags,
    ]) => ({
      id,
      label,
      group,
      unit: "ml",
      referenceAmount,
      referenceCost,
      abv,
      min,
      max,
      available: true,
      tags,
      suggested:
        group === "base"
          ? 40
          : group === "flavor"
            ? 15
            : group === "acid"
              ? 15
              : group === "sweet"
                ? 10
                : Math.min(referenceAmount, 90),
    }),
  )
  .concat([
    {
      id: "mint-leaves",
      label: "薄荷叶",
      group: "fresh",
      unit: "叶",
      referenceAmount: 6,
      referenceCost: 120,
      min: 2,
      max: 8,
      suggested: 4,
      abv: 0,
      available: true,
      tags: ["草本", "清爽清淡"],
    },
    {
      id: "basil-leaves",
      label: "罗勒叶",
      group: "fresh",
      unit: "叶",
      referenceAmount: 4,
      referenceCost: 150,
      min: 1,
      max: 6,
      suggested: 3,
      abv: 0,
      available: true,
      tags: ["草本"],
    },
    {
      id: "cucumber",
      label: "黄瓜片",
      group: "fresh",
      unit: "片",
      referenceAmount: 3,
      referenceCost: 100,
      min: 1,
      max: 4,
      suggested: 2,
      abv: 0,
      available: true,
      tags: ["清爽清淡"],
    },
    {
      id: "ginger",
      label: "生姜",
      group: "fresh",
      unit: "g",
      referenceAmount: 5,
      referenceCost: 80,
      min: 1,
      max: 8,
      suggested: 3,
      abv: 0,
      available: true,
      tags: ["姜香"],
    },
    {
      id: "chili",
      label: "辣椒片",
      group: "fresh",
      unit: "片",
      referenceAmount: 2,
      referenceCost: 60,
      min: 1,
      max: 2,
      suggested: 1,
      abv: 0,
      available: true,
      tags: ["微辣"],
    },
  ]);

export const diyVersion = "ingredients-v1";
