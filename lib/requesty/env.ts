import "server-only";
export function llmConfig() {
  const deepSeekKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (deepSeekKey) {
    return {
      provider: "deepseek" as const,
      apiKey: deepSeekKey,
      model: process.env.DEEPSEEK_MODEL?.trim() || "deepseek-flash",
    };
  }
  const apiKey = process.env.REQUESTY_API_KEY?.trim();
  const model = process.env.REQUESTY_MODEL?.trim();
  return apiKey && model
    ? { provider: "requesty" as const, apiKey, model }
    : null;
}
