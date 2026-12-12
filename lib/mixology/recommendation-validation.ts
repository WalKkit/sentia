import { drinks } from "./drinks";
import {
  type Answers,
  contexts,
  type Drink,
  moods,
  strengths,
  tastes,
} from "./types";
export function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("INVALID_INPUT");
  return value as Record<string, unknown>;
}
export function parseAnswers(value: unknown): Answers {
  const a = record(value);
  const options = {
    mood: moods,
    context: contexts,
    taste: tastes,
    strength: strengths,
  };
  for (const [key, values] of Object.entries(options))
    if (!(values as readonly unknown[]).includes(a[key]))
      throw new Error("INVALID_INPUT");
  return {
    mood: a.mood,
    context: a.context,
    taste: a.taste,
    strength: a.strength,
  } as Answers;
}
export function parseRecommendationInput(value: unknown) {
  const input = record(value);
  const answers = parseAnswers(input.answers);
  const ids = input.excludedDrinkIds;
  if (
    !Array.isArray(ids) ||
    ids.length > drinks.length ||
    ids.some((id) => typeof id !== "string" || !drinks.some((d) => d.id === id))
  )
    throw new Error("INVALID_INPUT");
  return { answers, excludedDrinkIds: [...new Set(ids as string[])] };
}
export function validateRecommendations(
  value: unknown,
  pool: Drink[],
): { drinkId: string; reason: string }[] {
  const { items } = record(value);
  if (!Array.isArray(items) || items.length !== 3)
    throw new Error("AI_INVALID_RESPONSE");
  const result = items.map((item) => {
    const { drinkId, reason } = record(item);
    if (
      typeof drinkId !== "string" ||
      !pool.some((d) => d.id === drinkId) ||
      typeof reason !== "string" ||
      !reason.trim() ||
      reason.length > 100 ||
      /心理|治疗|治愈|改善情绪|缓解|忘掉|消愁|解忧|喝酒|饮酒|干杯|多喝|醉|上班|工作|学习|抑郁|焦虑/.test(
        reason,
      )
    )
      throw new Error("AI_INVALID_RESPONSE");
    return { drinkId, reason: reason.trim() };
  });
  if (
    new Set(result.map((x) => x.drinkId)).size !== 3 ||
    new Set(result.map((x) => pool.find((d) => d.id === x.drinkId)?.style))
      .size !== 3
  )
    throw new Error("AI_INVALID_RESPONSE");
  return result;
}
