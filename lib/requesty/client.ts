import "server-only";
import { llmConfig } from "./env";
export class AIError extends Error {
  constructor(
    public code:
      | "AI_NOT_CONFIGURED"
      | "AI_UNAVAILABLE"
      | "AI_INVALID_RESPONSE"
      | "AI_TIMEOUT",
  ) {
    super(code);
  }
}
export async function complete(
  system: string,
  input: unknown,
  timeoutMs = 30_000,
): Promise<unknown> {
  const config = llmConfig();
  if (!config) throw new AIError("AI_NOT_CONFIGURED");
  const deepSeek = config.provider === "deepseek";
  const endpoint = deepSeek
    ? "https://api.deepseek.com/chat/completions"
    : "https://router.requesty.ai/v1/chat/completions";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: JSON.stringify(input) },
        ],
        ...(deepSeek && {
          response_format: { type: "json_object" },
          thinking: { type: "disabled" },
          max_tokens: 768,
        }),
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) throw new AIError("AI_UNAVAILABLE");
    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string") throw new AIError("AI_INVALID_RESPONSE");
    try {
      return JSON.parse(content);
    } catch {
      throw new AIError("AI_INVALID_RESPONSE");
    }
  } catch (error) {
    if (controller.signal.aborted) throw new AIError("AI_TIMEOUT");
    if (error instanceof AIError) throw error;
    throw new AIError("AI_UNAVAILABLE");
  } finally {
    clearTimeout(timer);
  }
}
