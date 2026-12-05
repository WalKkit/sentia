# 开发起点

本文件是后续开发的文档起点；必须随开发进度实时更新技术栈、目录、命令和约定。

## 技术栈
- Next.js 16.5 App Router、React 19、TypeScript。
- Tailwind CSS 4、shadcn/ui（base-nova）、lucide-react。
- Biome 2：格式化、lint 和安全修复；npm 管理依赖。

## 项目速览
- `app/`：根布局、全局样式与简单占位首页。
- `components/ui/`：shadcn 组件；`lib/utils.ts`：样式工具。
- `.githooks/pre-commit`、`scripts/pre-commit.mjs`：提交检查。
- `npm run dev` 启动；`npm run build` 构建；`npm run tscheck` 类型检查。
- `npm run lint` 检查；`npm run lint:fix` 格式化并安全修复。
- 安装依赖时 `prepare` 注册 Git 钩子。提交自动修复暂存文件并重新暂存，再执行全项目类型检查；部分暂存文件须先完整暂存。

## 注意事项
- 所有项目文档使用中文，无需关注 npm audit。
- 外部文档优先查本地 skill；不足时查 Context7；两者无结果才搜索网络。
- 已使用的 Context7 ID：shadcn/ui `/shadcn-ui/ui`；Biome `/biomejs/biome`。
- 编写 Next.js 代码前，阅读 `node_modules/next/dist/docs/` 对应指南，关注版本变更与弃用说明。
- 业务决策或影响效果的技术决策必须先与用户对齐；用易懂的语言比较方案及业务影响，不能只列术语。
- 当前首页仅用于验证组件与图标，无业务功能。
- `.specify/`：Spec Kit 配置、规范模板与脚本；`.agents/skills/speckit-*`：上游工作流指令。生成的规格、计划、任务和项目文档必须使用中文。
- Spec Kit 已按 Codex 集成与 sh 脚本初始化；uv 工具当前安装于 `/tmp/sentia-uv`，临时目录清理后需重新安装。
