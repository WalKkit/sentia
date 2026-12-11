# 开发起点

本文件是后续开发的文档起点；必须随开发进度实时更新技术栈、目录、命令和约定。

开发前必须阅读并遵守[项目宪章](.specify/memory/constitution.md)，其中规定了 MVP 开发范围、质量门槛与文档要求。

## 技术栈
- Next.js 16.5 App Router、React 19、TypeScript。
- Tailwind CSS 4、shadcn/ui（base-nova）、lucide-react。
- Biome 2：格式化、lint 和安全修复；npm 管理依赖。

## 项目速览
- `docs/cocktail-collection-flat/`：30 款纯白背景平涂鸡尾酒插画、单杯配方与做法源素材；`public/mixology/drinks/` 保存酒库插画，`public/mixology/recipe-cards/` 保存 30 款 Sentia 手绘风配方卡（含配料用量与口感）；`lib/mixology/classic-cocktails.ts` 将配方数据接入酒库。
- `specs/001-mood-mixology/`：基于已有需求与最新界面定义生成的中文功能规格及质量清单；当前可进入规划，尚未实现业务功能。`.specify/feature.json` 指向此功能目录。
- `docs/design-reference/`：2026-12-08 用户确认的森夏对话页与装扮页视觉参考及样式说明；后续设计沿用，仍为静态稿。
- `docs/requirements.md`：用户已确认的「心情调酒室」第一版需求，包含四题问答、推荐、虚拟装扮、作品卡与七天进度保留规则；当前仅完成需求定义，尚未实现业务功能。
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

## Supabase
- 默认 Free 组织中的 `sentia` 项目：`rjriayztlbmtiwdkarso`，新加坡区域（`ap-southeast-1`）。
- URL：`https://rjriayztlbmtiwdkarso.supabase.co`。
- 使用固定版本 `@supabase/supabase-js` 2.120.0、`@supabase/ssr` 0.12.7；提交依赖锁文件。
- `lib/supabase/client.ts`：浏览器客户端；`server.ts`：按请求创建的服务端客户端；`env.ts`：公共配置检查。
- `lib/supabase/proxy.ts` 与根目录 `proxy.ts` 负责刷新会话 Cookie；服务端客户端使用 Publishable Key，遵守当前用户的 RLS 权限。
- `.env.local` 保存 `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`，已被 Git 忽略；`.env.example` 为可提交模板。
- `SECRET_KEY` 留空，手动从项目 Settings > API Keys 复制 Secret key 填入 `.env.local`。禁止使用 `NEXT_PUBLIC_` 前缀，禁止提交或传入浏览器；当前普通客户端不依赖此密钥。
- `npm run check:supabase` 读取 `.env.local`，验证 Auth 配置接口（需要 Node.js 20.12+ 和网络）。初始化时另通过 MCP 执行 `select 1` 验证数据库；此命令检查 API 连通性，不替代业务表的 RLS 测试。
- 初始化不创建业务表；后续新增公开表必须启用 RLS 并按业务授权。
- 已使用 Context7 ID：`/supabase/ssr`；实现依据 Supabase skill 与官方 Next.js SSR 指南。
- 2026-12-07 验证：云端 `select 1` 返回 1，本地 Publishable Key 请求 Auth 配置接口返回 HTTP 200；lint 与类型检查通过。生产构建受执行环境端口绑定权限限制（Turbopack `Operation not permitted`），未完成。
- 2026-12-07 再次核验：按用户确认复用现有项目，状态为 `ACTIVE_HEALTHY`；数据库查询 `select 1 as connection_ok` 返回 1，`npm run check:supabase` 返回 HTTP 200，lint 与类型检查通过。确认 `.env.local` 被 Git 忽略且包含 `SECRET_KEY` 模板；前后端客户端无需重复初始化。本次未重新执行生产构建。
- 若受限执行环境出现 `ENOTFOUND`，需在允许网络访问的环境重新执行连接检查；不能仅凭云端 SQL 成功认定本地连接可用。

## Requesty 与当前实现计划
- `specs/001-mood-mixology/plan.md`、`research.md`、`data-model.md`、`contracts/api.md`、`quickstart.md`：已完成规划，尚未实现业务功能。
- 用户确认 AI 从固定饮品库选三款并写理由、生成名字；10 秒提供备用、30 秒结束请求。作品卡 PNG，手机支持长按保存回退。
- `.env.example` 与 `.env.local` 已留 `REQUESTY_API_KEY`、`REQUESTY_MODEL` 空模板，由用户填写；仅服务端读取，禁止 NEXT_PUBLIC_ 前缀。计划使用 Requesty Chat Completions HTTP 接口，不增加 AI SDK。
- Context7 已核实 `/websites/requesty_ai` 和 `/vercel/next.js`；模型未填写，真实 AI 调用尚未验证。后续新增 `test:unit`，当前该命令尚不存在。

- `specs/001-mood-mixology/tasks.md`：已生成 33 项按依赖排序的实施任务，覆盖三个用户故事；尚未开始实施，可进入任务分析或实现。

## 鸡尾酒配方卡（2026-12-11）
- 已按用户确认的 Sentia 奶油纸底、玫瑰粉字与手绘饮品插画版式生成 30 张竖版配方卡，包含单杯配料用量、口感说明及“返回酒库 / 选择这款”页脚；样稿莫吉托计入第 1 张。
- 图片保存在 `public/mixology/recipe-cards/`，本次完成剩余 29 张并与莫吉托样稿合并核对为 30 张；仅生成素材，尚未接入酒库详情页。
