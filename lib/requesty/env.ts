import "server-only";
export function llmConfig() {
  const deepSeekKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (!deepSeekKey) return null;
  return {
    apiKey: deepSeekKey,
    model: process.env.DEEPSEEK_MODEL?.trim() || "deepseek-flash",
  };
}
