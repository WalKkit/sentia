import { spawnSync } from "node:child_process";
import { readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const output = ".test-build";
function tests(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory()
      ? tests(path)
      : entry.name.endsWith(".test.js")
        ? [path]
        : [];
  });
}
function run(args) {
  const result = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  return result.status ?? 1;
}
rmSync(output, { recursive: true, force: true });
try {
  process.exitCode = run([
    "node_modules/typescript/bin/tsc",
    "-p",
    "tsconfig.test.json",
  ]);
  if (process.exitCode === 0) {
    const files = tests(join(output, "tests/unit"));
    if (!files.length) throw new Error("未找到核心单元测试，不能报告通过。");
    process.exitCode = run(["--test", ...files]);
  }
} finally {
  rmSync(output, { recursive: true, force: true });
}
