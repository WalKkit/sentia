import "server-only";
import type { DiyCreation } from "./orders";

const model = "jimeng_t2i_v31";
const glassShape: Record<DiyCreation["serving"]["glass"], string> = {
  古典杯: "厚底矮直筒威士忌杯，杯底平坦，杯身无杯脚（rocks tumbler）",
  马天尼杯: "倒三角锥形杯肚、细长杯脚的马天尼杯",
  碟形杯: "圆弧浅碟杯肚、细长杯脚的碟形杯",
  玛格丽特杯: "宽口双层弧形杯肚、细长杯脚的玛格丽特杯",
  香槟杯: "细长直立杯肚、有杯脚的笛形香槟杯",
  飓风杯: "高身曲线杯肚、短脚的飓风杯",
};

type JimengResponse = {
  code?: number;
  request_id?: string;
  ResponseMetadata?: { Error?: { Code?: string }; RequestId?: string };
  data?: {
    task_id?: string;
    status?: string;
    binary_data_base64?: string[];
  };
};

export class JimengError extends Error {
  constructor(
    message: string,
    readonly retryable = false,
  ) {
    super(message);
  }
}

async function request(
  action: "submit_task_v2" | "get_result_v2",
  input: Record<string, unknown>,
) {
  const apiKey = process.env.VOLCENGINE_JIMENG_API_KEY?.trim();
  if (!apiKey) throw new JimengError("即梦密钥未配置");

  let response: Response;
  try {
    response = await fetch(
      `https://openapi.cv.volces.com/api/common/v3/${action}`,
      {
        method: "POST",
        body: JSON.stringify({ req_key: model, ...input }),
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${apiKey}`,
        },
        signal: AbortSignal.timeout(10_000),
        cache: "no-store",
        redirect: "error",
      },
    );
  } catch {
    throw new JimengError("即梦请求超时或网络不可达", true);
  }
  const result: JimengResponse | null = await response.json().catch(() => null);
  if (!response.ok || result?.code !== 10000) {
    const code = result?.code ?? result?.ResponseMetadata?.Error?.Code;
    const id = result?.request_id ?? result?.ResponseMetadata?.RequestId;
    throw new JimengError(
      `即梦请求失败（HTTP ${response.status}，状态 ${code ?? "未知"}，请求 ${id ?? "未知"}）`,
      response.status === 429 || (!result && response.status >= 500),
    );
  }
  return result.data;
}

export async function submitDrinkPhoto({
  recipe,
  serving: { glass, ice, garnish },
}: DiyCreation) {
  const liquids: { label: string; amount: number }[] = [];
  const solids: string[] = [];
  for (const line of recipe.split(" + ")) {
    const part = /^(.*?) (\d+(?:\.\d+)?) (ml|g|片|叶)$/.exec(line);
    if (!part) continue;
    const [, label, amount, unit] = part;
    if (unit === "ml") liquids.push({ label, amount: Number(amount) });
    else solids.push(label);
  }
  liquids.sort((a, b) => b.amount - a.amount);
  const [main, ...mixers] = liquids;
  const composition = [
    main && `酒液以${main.label}为主`,
    mixers.length > 0 && `混合${mixers.map(({ label }) => label).join("、")}`,
    solids.length > 0 && `杯中加入${solids.join("、")}`,
  ]
    .filter(Boolean)
    .join("，");
  const prompt = [
    "商业美食摄影，纯黑色干净背景，写实单杯饮品静物照。画面只有完整成杯，杯口和杯底均清晰，留出黑色空白。",
    `使用${glassShape[glass]}。${composition}，呈现配方自然的颜色和透明度。`,
    `${ice === "不放" ? "杯中无冰" : `杯中静置${ice}`}，${garnish === "不放" ? "杯口干净" : `仅以${garnish}点缀`}。液面平静，杯体比例自然。`,
    "柔和漫射光只照亮杯身和饮品，只有极轻的杯底接触阴影。干燥的杯底接触面和无缝背景在画面中融为平整均匀的纯黑色。整个画面清晰无字、无水印、无道具。",
  ].join("\n");
  const data = await request("submit_task_v2", {
    prompt,
    width: 1344,
    height: 1792,
    use_pre_llm: false,
  });
  if (!data?.task_id) throw new JimengError("即梦未返回任务编号");
  return data.task_id;
}

export function imageMime(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return "image/jpeg";
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  )
    return "image/png";
}

export async function checkDrinkPhoto(taskId: string) {
  const data = await request("get_result_v2", {
    task_id: taskId,
    req_json: JSON.stringify({ return_url: false }),
  });
  if (data?.status === "in_queue" || data?.status === "generating") return;
  const photo = data?.binary_data_base64?.[0];
  if (data?.status !== "done" || !photo)
    throw new JimengError(
      `即梦未返回成图（${data?.status ?? "未知任务状态"}）`,
    );
  const bytes = Buffer.from(photo, "base64");
  if (!imageMime(bytes)) throw new JimengError("即梦返回的图片格式无效");
  return bytes;
}
