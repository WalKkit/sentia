import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

const projectRoot = process.cwd();
const envPath = resolve(projectRoot, ".env.local");
if (!existsSync(envPath)) {
  throw new Error("请先在项目根目录配置 .env.local。");
}

const env = {};
for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
  const match = line.match(/^\s*(?:export\s+)?([\w.-]+)\s*=\s*(.*?)\s*$/);
  if (!match) continue;
  let value = match[2];
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  env[match[1]] = value;
}

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = env.SECRET_KEY;
if (!url || !secretKey || secretKey.length < 20) {
  throw new Error("请在 .env.local 中填写 Supabase URL 和服务端 SECRET_KEY。");
}
if (!url.includes("rjriayztlbmtiwdkarso.supabase.co")) {
  throw new Error("Supabase URL 与项目配置的 Sentia 项目不匹配，已停止上传。");
}

const supabase = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const bucket = "sentia-cocktail-library";
const collectionPath = resolve(projectRoot, "docs/cocktail-collection-flat");
const catalog = JSON.parse(
  readFileSync(resolve(collectionPath, "cocktails.json"), "utf8"),
);
const imageNames = readdirSync(resolve(collectionPath, "images"))
  .filter((name) => name.endsWith(".png"))
  .sort();

if (
  catalog.length !== 30 ||
  imageNames.length !== 30 ||
  catalog.some((cocktail) => !imageNames.includes(`${cocktail.id}.png`))
) {
  throw new Error("鸡尾酒配方与 30 张 PNG 未完整匹配，已停止上传。");
}

const { data: buckets, error: listError } =
  await supabase.storage.listBuckets();
if (listError) throw listError;
const existingBucket = buckets.find((item) => item.name === bucket);
if (existingBucket?.public) {
  throw new Error("素材桶当前为公开状态；为保护素材，已停止上传。");
}
if (!existingBucket) {
  const { error } = await supabase.storage.createBucket(bucket, {
    public: false,
  });
  if (error) throw error;
}

const files = [
  ...imageNames.map((name) => ({
    localPath: resolve(collectionPath, "images", name),
    storagePath: `classic/images/${name}`,
    contentType: "image/png",
  })),
  {
    localPath: resolve(collectionPath, "cocktails.json"),
    storagePath: "classic/cocktails.json",
    contentType: "application/json",
  },
  {
    localPath: resolve(collectionPath, "README.md"),
    storagePath: "classic/README.md",
    contentType: "text/markdown",
  },
];

for (let index = 0; index < files.length; index += 1) {
  const file = files[index];
  const { error } = await supabase.storage
    .from(bucket)
    .upload(file.storagePath, readFileSync(file.localPath), {
      contentType: file.contentType,
      cacheControl: "3600",
      upsert: true,
    });
  if (error) throw new Error(`${basename(file.localPath)}: ${error.message}`);
  console.log(`已上传 ${index + 1}/${files.length}`);
}

const { data: uploadedImages, error: verifyError } = await supabase.storage
  .from(bucket)
  .list("classic/images", { limit: 100 });
if (verifyError) throw verifyError;
if (uploadedImages.length !== 30) {
  throw new Error(`云端图片数量校验失败：找到 ${uploadedImages.length} 张。`);
}

console.log(
  `完成：30 张插画、配方清单和说明已上传到 Supabase 私有桶 ${bucket}/classic/。`,
);
