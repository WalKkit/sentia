# Sentia

基于 Next.js App Router、TypeScript、Biome、Tailwind CSS、shadcn/ui 和 Lucide 的空白应用。

## 开始开发

```sh
npm install
npm run dev
```

打开 http://localhost:3000。开发前先阅读 `AGENTS.md`，并随项目进度更新它。

## 检查与提交

```sh
npm run lint:fix
npm run tscheck
npm run build
```

每次提交自动格式化暂存文件、执行 lint 安全修复并检查类型。部分暂存文件需先完整暂存，以免混入未选中的改动。

## 规范驱动开发

Spec Kit 已初始化（Codex 集成、sh 脚本）。使用 `speckit-constitution`、`speckit-specify`、`speckit-plan`、`speckit-tasks` 和 `speckit-implement` 工作流推进开发。所有生成的项目文档使用中文；工具附带的上游指令保留原文。
