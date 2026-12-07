import { loadEnvFile } from "node:process";

loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error("缺少 Supabase URL 或 Publishable Key");
for (const path of ["/auth/v1/settings"]) {
  const response = await fetch(new URL(path, url), {
    headers: { apikey: key },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok)
    throw new Error(`${path} 连接失败：HTTP ${response.status}`);
  await response.json();
  console.log(`${path} 连接成功：HTTP ${response.status}`);
}
