import "server-only";
import { AIError } from "./client";
export async function readInput(request: Request): Promise<unknown> {
  if (!request.headers.get("content-type")?.includes("application/json"))
    throw new Error("INVALID_INPUT");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("INVALID_INPUT");
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 16384) {
        await reader.cancel();
        throw new Error("INVALID_INPUT");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error("INVALID_INPUT");
  }
}
export function errorResponse(error: unknown) {
  if (error instanceof AIError)
    return Response.json(
      { code: error.code, message: "推荐暂时不可用，可以选择备用饮品或重试。" },
      {
        status:
          error.code === "AI_TIMEOUT"
            ? 504
            : error.code === "AI_INVALID_RESPONSE"
              ? 502
              : 503,
      },
    );
  return Response.json(
    { code: "INVALID_INPUT", message: "请检查选择后重试。" },
    { status: 400 },
  );
}
