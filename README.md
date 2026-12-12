# Sentia

面向到店顾客与吧台的酒馆网站，基于 Next.js 16 App Router、React 19、TypeScript、Biome、Tailwind CSS 4、shadcn/ui 和 Lucide。

## 拉取项目

仓库为私有，需先在 GitHub 上被加为协作者并接受邀请，之后才能克隆：

```sh
git clone git@github.com:WalKkit/sentia.git
cd sentia
```

没有配置 SSH 密钥时改用 HTTPS，克隆时登录 GitHub 账号或粘贴 Personal Access Token：

```sh
git clone https://github.com/WalKkit/sentia.git
```

仓库约 300 MB，其中大部分是酒单截图与角色素材，首次克隆会稍慢。需要 Node.js 20.9 或更新版本（当前开发环境为 25.4）。

## 开始开发

```sh
npm install
cp .env.example .env.local
npm run dev
```

`npm install` 会通过 `prepare` 注册提交检查钩子。`.env.local` 留空模板也能启动；要启用森夏的模型回复，填入 `DEEPSEEK_API_KEY`。未设置 `SENTIA_BAR_KEY` 时，吧台密钥自动生成在 `.sentia/bar-key`。

自调酒照片使用火山引擎即梦文生图 3.1。在智能视觉控制台开通相应能力后，将有智能视觉权限的 API Key Secret 填入 `.env.local` 的 `VOLCENGINE_JIMENG_API_KEY`。

打开 [顾客入口](http://localhost:3000/table/01) 后，确认酒馆条款并登录或注册账号即可点单。[吧台入口](http://localhost:3000/bar) 使用吧台密钥。开发前先阅读 `AGENTS.md`，并随项目进度更新它。

`.env.local` 与 `.sentia/` 已被 `.gitignore` 排除，不要提交密钥或本地订单数据。

## 检查与提交

```sh
npm run lint:fix
npm run tscheck
npm run build
```

每次提交自动格式化暂存文件、执行 lint 安全修复并检查类型。部分暂存文件需先完整暂存，以免混入未选中的改动。

## 规范驱动开发

Spec Kit 已初始化（Codex 集成、sh 脚本）。使用 `speckit-constitution`、`speckit-specify`、`speckit-plan`、`speckit-tasks` 和 `speckit-implement` 工作流推进开发。所有生成的项目文档使用中文；工具附带的上游指令保留原文。
