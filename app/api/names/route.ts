import { findDrink } from "@/lib/mixology/drinks";
import { parseNameInput, parseNameResult } from "@/lib/mixology/names";
import { AIError, complete } from "@/lib/requesty/client";
import { errorResponse, readInput } from "@/lib/requesty/http";
import { namePrompt } from "@/lib/requesty/name-prompt";
export async function POST(request: Request) {
  try {
    const input = parseNameInput(await readInput(request));
    const drink = findDrink(input.drinkId);
    const result = await complete(namePrompt, {
      ...input,
      style: drink.style,
      drinkName: drink.name,
    });
    try {
      return Response.json({ name: parseNameResult(result), source: "ai" });
    } catch {
      throw new AIError("AI_INVALID_RESPONSE");
    }
  } catch (error) {
    return errorResponse(error);
  }
}
