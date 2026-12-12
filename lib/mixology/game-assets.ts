// 素材的可见区域；原始图片保持不变，显示时按需裁切透明留白。
type Asset = {
  file: string;
  crop: [number, number, number, number];
  size: [number, number];
};
export const gameGlasses = {
  古典杯: { file: "rocks", crop: [275, 299, 698, 770], size: [1254, 1254] },
  马天尼杯: { file: "martini", crop: [328, 320, 598, 751], size: [1254, 1254] },
  碟形杯: { file: "coupe", crop: [316, 329, 620, 703], size: [1254, 1254] },
  玛格丽特杯: {
    file: "margarita",
    crop: [364, 305, 525, 733],
    size: [1254, 1254],
  },
  香槟杯: { file: "flute", crop: [503, 323, 247, 724], size: [1254, 1254] },
  飓风杯: { file: "hurricane", crop: [464, 328, 323, 751], size: [1254, 1254] },
} satisfies Record<string, Asset>;
export const gameIce = {
  三块冰: {
    file: "three-cubes",
    crop: [400, 583, 454, 427],
    size: [1254, 1254],
  },
  大方冰: {
    file: "large-cube",
    crop: [313, 427, 626, 624],
    size: [1254, 1254],
  },
  球冰: { file: "ball", crop: [403, 522, 437, 490], size: [1254, 1254] },
  五块冰: {
    file: "five-cubes",
    crop: [316, 493, 611, 432],
    size: [1254, 1254],
  },
  长条冰: {
    file: "long-block",
    crop: [444, 509, 383, 495],
    size: [1254, 1254],
  },
  碎冰: { file: "crushed", crop: [316, 639, 622, 321], size: [1254, 1254] },
} satisfies Record<string, Asset>;
export const gameGarnishes = {
  西柚片: {
    file: "grapefruit",
    crop: [597, 224, 346, 282],
    size: [1254, 1254],
  },
  糖圈: { file: "sugar-rim", crop: [315, 405, 572, 100], size: [1254, 1254] },
  柠檬皮: {
    file: "lemon-peel",
    crop: [596, 117, 239, 153],
    size: [1254, 1254],
  },
  桃子片: { file: "peach", crop: [542, 68, 275, 257], size: [1059, 1486] },
  樱桃: { file: "cherry", crop: [393, 26, 204, 350], size: [1262, 1246] },
  柠檬片: { file: "lemon", crop: [522, 80, 356, 333], size: [1262, 1246] },
  橙皮: { file: "orange-peel", crop: [688, 63, 356, 224], size: [1340, 1174] },
  双樱桃: {
    file: "two-cherries",
    crop: [156, 212, 252, 319],
    size: [1243, 1266],
  },
  菠萝: { file: "pineapple", crop: [634, 61, 314, 311], size: [1153, 1364] },
  青柠: { file: "lime", crop: [701, 33, 433, 321], size: [1369, 1149] },
  薄荷: { file: "mint", crop: [247, 58, 315, 264], size: [1266, 1243] },
  双莓果串: {
    file: "two-berries",
    crop: [579, 110, 421, 206],
    size: [1153, 1364],
  },
  橄榄串: { file: "olive", crop: [557, 79, 326, 477], size: [1236, 1273] },
} satisfies Record<string, Asset>;
export type GameGlass = keyof typeof gameGlasses;
export type GameIce = keyof typeof gameIce | "不放";
export type GameGarnish = keyof typeof gameGarnishes | "不放";
