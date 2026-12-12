import { findDrink } from "./drinks";
import { gameGarnishes, gameGlasses, gameIce } from "./game-assets";
import { countCharacters } from "./text";
import { type Artwork, bases, decorations, fruits, glasses } from "./types";
export type ArtworkFields = Pick<
  Artwork,
  | "drinkId"
  | "glass"
  | "base"
  | "fruit"
  | "decoration"
  | "gameGlass"
  | "ice"
  | "garnish"
  | "name"
  | "message"
>;
export function createArtwork(drinkId: string): Artwork {
  return {
    drinkId,
    gameGlass: (
      {
        高脚鸡尾酒杯: "碟形杯",
        矮杯: "古典杯",
        高杯: "飓风杯",
        圆肚高脚杯: "飓风杯",
      } as const
    )[findDrink(drinkId).glass],
    ice: "不放",
    garnish: "不放",
    glass: findDrink(drinkId).glass,
    base: "保留原饮品",
    fruit: "不放",
    decoration: "不放",
    name: "",
    message: "",
    nameInitialized: false,
    revision: 0,
    lastExportedRevision: null,
  };
}
export function updateArtwork(
  artwork: Artwork,
  patch: Partial<Omit<ArtworkFields, "drinkId">>,
): Artwork {
  const next = { ...artwork, ...patch };
  if (
    !glasses.includes(next.glass) ||
    !bases.includes(next.base) ||
    !fruits.includes(next.fruit) ||
    !decorations.includes(next.decoration) ||
    !Object.hasOwn(gameGlasses, next.gameGlass) ||
    (next.ice !== "不放" && !Object.hasOwn(gameIce, next.ice)) ||
    (next.garnish !== "不放" && !Object.hasOwn(gameGarnishes, next.garnish)) ||
    typeof next.name !== "string" ||
    typeof next.message !== "string" ||
    countCharacters(next.name) > 10 ||
    countCharacters(next.message) > 50
  )
    throw new Error("作品内容无效");
  return {
    ...next,
    nameInitialized: artwork.nameInitialized || Object.hasOwn(patch, "name"),
    revision: artwork.revision + 1,
  };
}
export function exportFields(a: Artwork): ArtworkFields {
  const {
    drinkId,
    glass,
    base,
    fruit,
    decoration,
    gameGlass,
    ice,
    garnish,
    name,
    message,
  } = a;
  return {
    drinkId,
    glass,
    base,
    fruit,
    decoration,
    gameGlass,
    ice,
    garnish,
    name,
    message,
  };
}
