import { execFileSync } from "node:child_process";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const files = git("diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z")
  .split("\0")
  .filter(Boolean);
if (files.length) {
  const unstaged = new Set(git("diff", "--name-only", "-z").split("\0"));
  if (files.some((file) => unstaged.has(file))) {
    console.error(
      "提交已停止：请先完整暂存文件，避免自动修复覆盖部分暂存内容。",
    );
    process.exit(1);
  }
  execFileSync(
    "npx",
    [
      "--no-install",
      "biome",
      "check",
      "--write",
      "--no-errors-on-unmatched",
      ...files,
    ],
    { stdio: "inherit" },
  );
  execFileSync("git", ["add", "--", ...files], { stdio: "inherit" });
}
execFileSync("npm", ["run", "tscheck"], { stdio: "inherit" });
