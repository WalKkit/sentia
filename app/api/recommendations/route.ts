import {
  parseRecommendationInput,
  validateRecommendations,
} from "@/lib/mixology/recommendation-validation";
import { candidates } from "@/lib/mixology/recommendations";
import { AIError, complete } from "@/lib/requesty/client";
import { errorResponse, readInput } from "@/lib/requesty/http";
import { recommendationPrompt } from "@/lib/requesty/recommendation-prompt";
export async function POST(request: Request) {
  try {
    const { answers, excludedDrinkIds } = parseRecommendationInput(
      await readInput(request),
    );
    const pool = candidates(answers, excludedDrinkIds);
    if (pool.length < 3)
      return Response.json({
        source: "exhausted",
        items: [],
        message: "暂时没有足够的新选择，可以查看已有推荐或修改偏好。",
      });
    const result = await complete(recommendationPrompt, {
      answers,
      candidates: pool.map(({ id, name, style, tasteTags, strength }) => ({
        id,
        name,
        style,
        tasteTags,
        strength,
      })),
    });
    try {
      return Response.json({
        source: "ai",
        items: validateRecommendations(result, pool),
        answersSnapshot: answers,
      });
    } catch {
      throw new AIError("AI_INVALID_RESPONSE");
    }
  } catch (error) {
    return errorResponse(error);
  }
}
