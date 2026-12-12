import { updateArtwork } from "./artwork";
import { findDrink } from "./drinks";
import { record } from "./recommendation-validation";
import { countCharacters } from "./text";
import { type Answers, type Artwork, moods } from "./types";
export function parseNameInput(value: unknown) {
  const input = record(value);
  if (
    !(moods as readonly unknown[]).includes(input.mood) ||
    typeof input.drinkId !== "string" ||
    !Array.isArray(input.previousNames) ||
    input.previousNames.length > 5 ||
    input.previousNames.some(
      (x) => typeof x !== "string" || countCharacters(x) > 10,
    )
  )
    throw new Error("INVALID_INPUT");
  findDrink(input.drinkId);
  return {
    mood: input.mood as Answers["mood"],
    drinkId: input.drinkId,
    previousNames: input.previousNames as string[],
  };
}
export function parseNameResult(value: unknown): string {
  const { name } = record(value);
  if (
    typeof name !== "string" ||
    !name.trim() ||
    countCharacters(name.trim()) > 10
  )
    throw new Error("AI_INVALID_RESPONSE");
  return name.trim();
}
export function fallbackName(previousNames: string[]) {
  return (
    ["小春日", "微风来信", "橙色晚霞", "月光气泡", "薄荷小岛", "莓好时光"].find(
      (x) => !previousNames.includes(x),
    ) ?? "小春日"
  );
}
export function applyGeneratedName(
  artwork: Artwork,
  expectedRevision: number,
  name: string,
): Artwork {
  return artwork.revision === expectedRevision
    ? updateArtwork(artwork, { name: parseNameResult({ name }) })
    : artwork;
}
