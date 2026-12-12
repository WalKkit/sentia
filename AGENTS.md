# Sentia 酒馆开发索引

## START · 开发前先读

- 当前产品是面向到店顾客和吧台的酒馆网站。顾客主流程为扫码、查看酒单、下单、等待出品、评分和回看订单。另有「和森夏聊」「自调一杯」与兴趣画像。
- 先读[项目宪章](.specify/memory/constitution.md)，再用下方的功能前缀找代码入口。编写 Next.js 代码前阅读 `node_modules/next/dist/docs/` 的对应指南。业务决策或影响顾客体验的技术选择先与用户对齐。
- 所有项目文档使用中文。查询外部技术资料时，依次查本地 skill、Context7 和网页。项目采用 Next.js 16.5 App Router、React 19、TypeScript、Tailwind CSS 4、shadcn/ui、lucide-react 与 Biome 2。

## SYNC · 每次更新都同步本文件

1. 开发前用功能前缀定位受影响的条目。修改界面、流程、接口、数据、配置或运行命令后，在本次改动里同步更新对应条目。
2. 每个条目记录**状态、当前行为、主要代码或素材路径**。新增功能分配固定前缀。功能替换、撤下或文件移动时直接修正当前条目，历史细节记入[历史记录](docs/agents-history.md)或相关功能文档。
3. 结束前核对文档路径和代码，更新 [CHECK · 验证记录](#check) 中受影响的验证结果。按实际使用「已接入」「待验证」「历史保留」等状态，写明具体限制和未完成的检查。

## GIT · 仓库、提交与同步

- **远程仓库** · `git@github.com:WalKkit/sentia.git`（HTTPS：`https://github.com/WalKkit/sentia.git`），私有仓库，默认分支 `main`。协作者需由仓库所有者在 Settings → Collaborators 邀请并接受后才能拉取。
- **开始工作前先拉取** · `git status` 确认工作区，再 `git pull --ff-only` 取远端提交。有本地未提交改动时先提交或 stash，避免冲突后再改代码。
- **改动完成后自动提交推送** · 按宪章跑完对应检查，`git add` 本次涉及的文件，用中文提交信息提交，再 `git push origin main`。一次改动一个提交，不混入无关文件。
- **被拒或冲突时** · 推送被拒说明远端有新提交，先 `git pull --rebase`，解决冲突并本地验证后重推；禁止 `git push --force` 到 `main`。
- **禁止提交** · `.env.local` 等密钥、`.sentia/` 本地订单与吧台密钥、`.next/`、`node_modules/`、构建产物和临时文件，均已由 `.gitignore` 排除，不要用 `-f` 绕过。
- **提交检查** · `scripts/pre-commit.mjs` 会格式化暂存文件并执行 `npm run tscheck`，失败会中止提交，先修好再提交。

## MENU · 酒单、图片与配方

- **已接入。** 默认酒单为 76 条截图配方，同名不同配方分别保留，已移除三叶草俱乐部。截图版酒名、配方及裁切图在详情中展示。吧台可调售价、在售状态和单杯纯酒精量。
- **页面和样式** · [guest.tsx](components/tavern/guest.tsx)、[ui.tsx](components/tavern/ui.tsx)、[tavern.css](app/tavern.css)。酒单首屏可见价格和加号，加载时显示「正在取酒单」，失败可重试。
- **已适配同事版视觉。** 酒单首屏使用 [暗红酒瓶横幅](public/tavern/sentia-welcome.webp) 和「森夏推荐」，紧接风味筛选和左图右文的白底酒款卡。卡片图片保留足够高度，取景偏向原图下方的杯身和杯底。卡片展示名称、风味、价格和加杯按钮，详情保留完整配方截图。手机底栏打开酒单、聊天、自调和记录，点单栏出现在导航上方。
- **我的口味。** 「醇厚经典」后显示「我的口味」。打开时用当前账号的聊天饮酒偏好和历史订单评价生成口味摘要，并展示最多三款在售酒及推荐理由。顾客可继续查看详情和加杯。资料为空时显示建立口味画像的方法。
- **目录和来源** · [catalog.ts](lib/tavern/catalog.ts)、[screenshot-menu.json](lib/tavern/screenshot-menu.json)、[酒单 WebP 图片](public/mixology/tavern-menu)、[截图、裁切与配方对应关系](docs/design-reference/tavern-menu/来源.json)。换菜单时通过 `menuVersion` 迁移已保存的经营配置。顾客酒单与推荐只用在售项。

## ORDER · 扫码与顾客点单

- **已接入。** `/table/01` 至 `/table/06` 从桌码带入桌号，`/` 和 `/library` 也进入顾客页面。顾客登录后点单。加杯有成功反馈和已选数量，同款 450 毫秒内连点只记一次。手机底部显示杯数、金额和「查看点单」。
- **入口** · [桌号页](app/table/%5Btable%5D/page.tsx)、[首页](app/page.tsx)、[酒库兼容入口](app/library/page.tsx)。购物车和提交状态见 [GuestTavern](components/tavern/guest.tsx)。
- **服务端** · [酒馆 API](app/api/tavern/route.ts) 的 `order` / `placeOrder` 校验桌号、售卖状态、价格、报价和自定义酒名，使用请求 ID 处理重试。订单保存下单时的酒名、价格和配方快照。付款沿用店内流程。

## AUTH · 顾客登录、注册与酒馆条款

- **已接入。** 未登录顾客从 [红黑欢迎页](public/tavern/sentia-entry.webp) 点「进入酒馆」后打开登录注册表单，有效会话直接进入酒单。登录和注册均须勾选「我已阅读并确认上述条款」。条款包含酒精饮品面向年满 18 周岁的顾客、吧台核实年龄及饮酒提醒。注册填写用户名、密码、性别与出生日期，性别可选「不便透露」。服务端按上海日期核对注册年龄。
- **入口与会话** · [登录注册页面](components/tavern/guest-entry.tsx)、[顾客页面](components/tavern/guest.tsx)、[账号会话](lib/tavern/customer-auth.ts)、[注册资料校验](lib/tavern/customer-profile.ts)。[酒馆 API](app/api/tavern/route.ts) 校验顾客会话后才返回酒单或处理点单、认领、评分、饮用记录、聊天与自调报价。会话持续七天，退出时作废。
- **本机演示。** 在 `.env.local` 配置演示密码摘要后，可用 `sentia` 登录。新账号与会话保存在本机数据目录，分别使用密码和会话摘要。顾客换浏览器但连接同一门店服务时，可登录查看账号记录。旧游客订单保留在原数据中，与新账号独立。

## BAR · 吧台、桌码与经营设置

- **已接入。** `/bar` 通过吧台密钥登录，展示桌码与订单，可确认接单、标记出品或取消。自调订单展示下单时的酒名、配比、估算酒精度与成本。可管理酒款与自调材料的可用性、参考成本、单杯纯酒精量和自调统一售价。
- **入口和接口** · [吧台路由](app/bar/page.tsx)、[吧台页面](components/tavern/bar.tsx) 与顾客共用 [页头](components/tavern/ui.tsx) 和 [暖金标志](public/tavern/sentia-mark.webp)。[酒馆 API](app/api/tavern/route.ts) 提供吧台视图及 `login`、`status`、`menu`、`pricing`、`diy-material` 等操作。订单状态转换见 [orders.ts](lib/tavern/orders.ts) 的 `moveOrder`，密钥和会话校验见 [store.ts](lib/tavern/store.ts)。

## RATING · 认领、评分与口味画像

- **已接入。** 点单人可分享单杯认领链接，桌友登录后认领。认领人可在出品后打 1–5 分、选风味标签并写短评。「我的口味」、森夏推荐和「我的画像」结合当前账号的近期评分、风味标签、短评和聊天饮酒偏好。修改评分后再打开「我的口味」会重新推荐。性别和出生日期仅保存在注册资料中。
- **前端与接口** · [历史订单](components/tavern/journal.tsx)、[酒馆 API](app/api/tavern/route.ts) 的 `claim`、`rating` 与 `recommend`。AI 推荐见 [ai.ts](lib/tavern/ai.ts) 的 `tavernPreference`，本地口味权重见 [orders.ts](lib/tavern/orders.ts) 的 `localPreference`。

## CHAT · 森夏聊天与推荐

- **已接入。** 森夏是善解人意的酒馆老板，用短句接话。顾客可自由输入，或用心情、口味、酒感快捷选项找酒。明确只想聊天或休息时接着聊。聊天推荐结合本次要求、已记录的饮酒偏好和评价，最多给三款在售酒，点卡片可看详情。聊天在站内页签间保留，刷新后重新开始。
- **宠物舞台已接入。** 聊天页使用 [红色酒吧场景](public/tavern/chat-background.webp)、磨砂面板和左右头像。森夏在桌面时位于面板右侧，画布高 174–234 像素。在手机时位于面板右上，画布高 100 像素。打开聊天后循环呼吸，发消息或选择快捷回复时张望，点角色会跃起冒爱心。离开聊天页签停止播放，返回时继续待机。浏览器用画布播放从绿幕原片提取并统一站姿尺度的透明 WebP 帧图。
- **界面与素材** · [chat.tsx](components/tavern/chat.tsx) 管理气泡、快捷选项、动作触发和回复状态；[chat-pet.tsx](components/tavern/chat-pet.tsx) 负责画布播放；[舞台样式](app/tavern.css)；[角色素材](public/mixology/zhizhi)。
- **规则与接口** · [chat.ts](lib/tavern/chat.ts) 定义开场及选项；[ai.ts](lib/tavern/ai.ts) 的 `hostPersona` 和 `chatWithHost` 定义人设、候选校验与本地兜底；[酒馆 API](app/api/tavern/route.ts) 的 `chat` 读取顾客的饮酒偏好和近期评价。
- **模型入口** · [env.ts](lib/requesty/env.ts) 读取服务端配置，[client.ts](lib/requesty/client.ts) 统一请求 DeepSeek，默认模型 `deepseek-flash`。不可用时使用本地回应。

## PROFILE · 顾客喜好和兴趣画像

- **已接入。** 聊天中明确说出的喜好与兴趣会自动记入顾客账号。森夏摘录与饮酒有关的长期偏好，保留顾客原句中的否定和限定词。临时点酒要求和快捷选择限本次对话，普通兴趣不参与酒单推荐。「我的画像」可查看、删除已记条目，并查看结合聊天偏好及近期评价的口味摘要。
- **入口和规则** · [聊天页](components/tavern/chat.tsx)、[我的画像](components/tavern/chat-profile.tsx)、[明确喜好提取](lib/tavern/interests.ts)。[酒馆 API](app/api/tavern/route.ts) 在 `chat` 保存新条目，通过 `view=profile` 读取，`forget-interest` 删除单项。`recommend` 使用同账号的近期饮酒偏好与订单评价，DeepSeek 不可用时采用本地口味规则。

## DIY · 自调材料、完成配方与统一售价

- **已接入。** 八类共 63 种材料，另有杯型、冰块、装饰。加料时森夏在紧凑提示区向右转身并接话，每种材料加进杯后即可拖动用量滑杆。杯中配比图随用量更新，并显示液体用量、杯中占用与冰融前估算酒精度。手机底栏可跳到杯中配比。
- **调配与起名。** 加料、换杯或换冰超出容量时自动缩减用量，滑杆按剩余杯容量限制可加量。点「请森夏调配」后，DeepSeek 以当前用量为起点生成最终用量、酒名、步骤、风味评分、具体点评和微调建议，90 分及以上会祝贺。模型不可用或配方未通过校验时，使用当前用量给出本地风味点评。完成后可自己起名或留空使用建议名。
- **点单与售价。** 点「确认点单」后在自调页停留，当前酒名会随配方保存并加入点单。顾客通过页头的「点单」打开清单，查看金额和提交吧台。统一售价默认 ¥38，吧台可调整。已设的正数最低售价会沿用为统一售价，历史订单保存提交时的价格。吧台按实际材料用量查看成本。
- **成杯照片。** 「确认点单」后立即调用火山引擎即梦文生图 3.1，并打开居中的制作弹窗。「制作中」旁播放摇杯动画，出图后同一弹窗展示成杯照片，点照片可放大。关闭弹窗后制作继续，可从自调页重新打开，也可重试失败的任务。照片按最终材料比例、杯型、冰块和装饰生成，保存到门店本地数据目录，可在「我的记录 → 我的自调」回看。[jimeng.ts](lib/tavern/jimeng.ts) 负责图片提示词和即梦请求，[diy-photos.ts](lib/tavern/diy-photos.ts) 保存酒名、任务和成图，[diy-photo.tsx](components/tavern/diy-photo.tsx) 与 [tavern.css](app/tavern.css) 实现制作弹窗、动画与大图。
- **状态** · 同一桌次切换页签保留选料、用量、出品选项、已完成配方和酒名，进行中的调配会继续。每份完成的配方会保存到「我的自调」。调整配方后须重新完成，提交订单后清除调配台中已使用的调配结果。
- **前端和素材** · [studio.tsx](components/tavern/studio.tsx)、[森夏角色播放器](components/tavern/chat-pet.tsx)、[调配台样式](app/tavern.css)、[顾客页挂载与点单](components/tavern/guest.tsx)、[杯型、冰块与装饰索引](lib/mixology/game-assets.ts)。
- **材料、模型与定价** · [materials.ts](lib/tavern/materials.ts) 定义类别、参考成本、原料浓度和用量范围，[ai.ts](lib/tavern/ai.ts) 的 `suggestRecipe` 生成配方，[diy.ts](lib/tavern/diy.ts) 处理容量适配、浓度和成本。[酒馆 API](app/api/tavern/route.ts) 的 `quote` 验算配方并按统一售价保存限时草稿，`placeOrder` 保存酒名和实际下单配方。[store.ts](lib/tavern/store.ts) 读取旧价并保留历史订单。现有材料的吧台经营设置随目录扩充保留，新材料使用演示成本和原料浓度，可在吧台调整。

## JOURNAL · 历史订单与我的自调

- **已接入。** My Drink 展示「历史订单」和「我的自调」。订单显示桌号、日期、金额和出品状态，单杯认领和评分在订单内操作。自调配方可回看酒名、照片、原料配比、出品选项和步骤。照片可以点按放大，旧订单里的自调作品也会显示。
- **入口和规则** · [我的记录](components/tavern/journal.tsx)、[酒馆 API](app/api/tavern/route.ts) 的顾客视图、`quote`、`start-diy-photo` 和自调照片接口、[配方快照](lib/tavern/orders.ts)。过往饮用量数据和旧的命名接口留存供兼容。

## DATA · 本地持久化与服务端配置

- **当前使用。** [store.ts](lib/tavern/store.ts) 把顾客账号、会话、订单、配置、报价、自调作品、成图任务和兴趣条目保存在忽略提交的 `.sentia/tavern.json`，成图文件保存在 `.sentia/diy-photos/`。单个 Next.js 进程供顾客和吧台共享。顾客订单、评分、作品与兴趣用账号 ID 关联，照片也须用作品所属账号访问。浏览器使用会话 Cookie。[transport.ts](lib/tavern/transport.ts) 是前端请求与响应类型入口。
- [环境变量模板](.env.example) 列出模型、吧台与演示账号配置。服务端密钥和演示密码摘要保存在 `.env.local`，禁止提交、传给浏览器或使用 `NEXT_PUBLIC_` 前缀。吧台未配置密钥时，本地生成 `.sentia/bar-key`。需要指定桌码地址时配置 `SENTIA_TABLE_ORIGIN`。
- **保留集成。** [Supabase 客户端](lib/supabase)与 [会话代理](proxy.ts) 使用 Publishable Key，遵守 RLS。新增公开表时须启用 RLS 并按业务授权。酒馆业务使用上述本地存储。Supabase 连通性可用 `npm run check:supabase` 验证。

## LEGACY · 历史保留

- 原「心情调酒室」的[页面组件](components/mixology)、[规则和素材索引](lib/mixology)、[规格](specs/001-mood-mixology)、[需求](docs/requirements.md)及[设计参考](docs/design-reference)仍在仓库，当前顾客路由指向酒馆版。旧 [推荐 API](app/api/recommendations/route.ts)和[命名 API](app/api/names/route.ts)保留。成年确认、装扮素材等共享文件仍为酒馆版所用。
- 原 `AGENTS.md` 的迭代记录见[历史归档](docs/agents-history.md)。现行门店操作、价格规则和局域网试用见[酒馆版操作手册](docs/tavern.md)。

## RUN · 本地启动与预览

- **本机开发** · 从本仓库根目录运行 `npm run dev -- --webpack --hostname 127.0.0.1 --port 3012`，或复用当前在 `3012` 运行的开发服务。顾客与吧台入口用同一个端口，路径分别为 `/table/01` 和 `/bar`。
- **同网试用** · 开发模式用 `npm run dev -- --hostname 0.0.0.0 --port 3000`。生产模式先 `npm run build`，再运行 `npm run start -- --hostname 0.0.0.0 --port 3000`。已运行的生产服务提供之前的 `.next` 构建，代码变更后要重新构建并重启，原地址才能展示新版。两个主工作区服务共用 `.sentia/`，实际点单由其中一个服务接收，顾客页和吧台都使用该服务。
- **交付验证** · 先确认用户打开的地址对应哪个端口、启动目录和模式，再到同一地址刷新并实测变更。临时预览使用独立的代码和本地数据，更新时在它的启动目录同步代码并刷新页面。

**本机运行快照（2026-12-12）**

| 地址 | 运行来源 | 已核对的页面状态 |
| --- | --- | --- |
| [localhost:3000](http://localhost:3000/table/01) | 主工作区的局域网生产入口 | 本轮未启动生产服务 |
| [127.0.0.1:3012](http://127.0.0.1:3012/table/01) | 主工作区开发入口，Webpack | 本轮未启动此端口 |
| [127.0.0.1:3101](http://127.0.0.1:3101/table/01) | `/private/tmp/sentia-style.EELJ95`，独立开发预览 | 同步酒单「我的口味」及聊天、评分推荐 |

<a id="check"></a>

## CHECK · 本地命令与验证记录

- 功能改动按宪章执行 `npm run lint`、`npm run tscheck`、`npm run test:unit` 和内置浏览器核心路径冒烟。酒馆业务单测见 [tavern.test.ts](tests/unit/tavern.test.ts) 与 [diy.test.ts](tests/unit/diy.test.ts)。
- 依赖安装时 `prepare` 注册[提交检查](scripts/pre-commit.mjs)。提交时自动修复暂存文件，再执行全项目类型检查。部分暂存的文件须先完整暂存。
- **功能验证（2026-12-12）** · 上一轮通过 lint、类型检查、46 项核心单测及生产构建。390 × 844 视口实测首屏价格与加号、手机底部查看点单、生成报价时切页再返回。实测 DeepSeek 能回应只想休息的顾客。此前已实测扫码点单、吧台出品、评分、推荐、半杯记录和 DIY 提交。
- **森夏宠物舞台（2026-12-12）** · lint、类型检查及 46 项核心单测通过。内置浏览器实测待机、消息触发张望、回复状态、点按冒爱心并回到待机，所见网页画面未出现透明横条。快捷找酒、打开详情和切换页签保留聊天通过。390 × 844 与 544 × 791 视口的输入框和发送按钮均在首屏。DSH 桌宠的原播放器待验证。
- **自调一杯（2026-12-12）** · lint、类型检查及 47 项核心单测通过。内置浏览器在 390 × 844 视口实测加伏特加时森夏张望并回应，兑水后估算浓度下降，乌龙茶显示 0%。核对滑杆、超杯容量拦截、切换页签保留用量、更新报价与提交，吧台显示 40 ml 伏特加、144.5 ml 饮用水和 8.7% 估算酒精度。隔离数据验证 41 种旧目录迁至 63 种时保留已有吧台配置和历史订单。本次浏览器起始报价走本地配比。
- **索引更新（2026-12-12）** · 核对功能入口、接口动作、模型默认值、菜单条数以及索引中的本地链接。此次变更范围为文档。
- **协作说明（2026-12-12）** · [README](README.md) 补充仓库地址、协作者授权、环境变量与本地入口。此次变更范围为文档，未改代码。
- **Git 同步（2026-12-12）** · 远程仓库由 `WalKkit/-` 改名为 `WalKkit/sentia`，本地 `origin` 已切换；新增 GIT 小节，规定开工先 `pull`、改完按检查结果提交并推送。此次变更范围为文档。
- **酒馆新版视觉（2026-12-12）** · lint、类型检查和 47 项核心单测通过。内置浏览器核对 390 × 844、544 × 791 和 1366 × 900 布局。隔离数据中实测成年确认、酒单筛选、详情、加杯、提交、吧台接单和出品，以及顾客记录更新。手机实测聊天快捷回复和自调选料。
- **自调即时调量与起名（2026-12-12）** · lint、类型检查和 48 项核心单测通过。内置浏览器在隔离数据中验证报价前调量、加料保留已调用量、换小杯自动缩量、滑杆限量、切页保留配比和自定义酒名提交。吧台显示「琥珀雨」、36 ml 伏特加、49 ml 饮用水和 16.9% 估算酒精度。390 × 844 视口验证底栏跳转、起名区及留空使用建议名下单。「请森夏调配」本次验证了本地起始配比，未调用线上模型。
- **本地启动说明（2026-12-12）** · 已核对三个端口的监听状态、启动模式和工作目录，页面状态采用同日内置浏览器实测结果。本次在 RUN 段补记启动与更新方式、端口和版本差异。
- **自调统一售价（2026-12-12）** · lint、类型检查和 48 项核心单测通过。内置浏览器用隔离数据验证原最低价 ¥42 转为统一价，森夏和手动完成的不同配方都能起名并各按 ¥42 下单，吧台保留各自的原料成本和历史订单售价。吧台改为 ¥45 后，顾客刷新可看到新价。旧最低价为零时使用默认 ¥38。本次森夏调配走本地配方。
- **顾客账号（2026-12-12）** · lint、类型检查和 49 项核心单测通过。内置浏览器用隔离数据验证登录前只展示入口、未满 18 岁的出生日期被拒、填写性别和出生日期后可注册、扫码桌号保留、吧台接单出品。评分与半杯饮用量保存后，在独立浏览器会话登录可找回记录及本地口味画像，演示账号看不到测试账号订单。接口实测拒绝未登录的酒单和点单请求。主工作区在 390 × 844 视口验证注册表单与提交按钮，3012 与 3101 均实测演示账号登录和退出。
- **同事版前端适配（2026-12-12）** · lint、类型检查和 49 项核心单测通过。内置浏览器核对 390 × 844 与 1366 × 900 的欢迎页和聊天页。在隔离数据中实测欢迎页跳转、注册、酒单筛选、配方详情、扫码点单、快捷推荐、推荐打开配方、切页保留聊天、自调反馈与用量滑杆、自定义酒名按 ¥38 提交、吧台确认出品和顾客评分。聊天推荐使用本地回应。另在 3101 原地址确认新版欢迎页可打开。
- **酒卡与森夏（2026-12-12）** · lint、类型检查和 49 项核心单测通过。内置浏览器核对桌面酒单的海风、老广场和特立尼达酸，以及 590 × 844 单列酒单中午后之死的杯口和杯底，配方详情可正常打开。实测桌面点按森夏触发跃动，390 × 844 聊天页角色、输入框与发送按钮均在首屏。快捷推荐与「请森夏调配」实测走本地配方和推荐，线上模型人设已更新，待独立验证。
- **历史订单、自调与兴趣画像（2026-12-12）** · lint、类型检查和 50 项核心单测通过。内置浏览器于 390 × 844 视口核对历史订单和旧订单自调、加料向右转身、未下单配方保存及刷新后找回。实测新自调下单后只保留一个档案，显示下单时的酒名。聊天使用本地回应，自动保存两条明确兴趣，测试经历未入画像。接口实测未登录拦截、账号隔离和单项删除。
- **酒馆条款、森夏与拼桌下线（2026-12-12）** · lint、类型检查和 50 项核心单测通过。内置浏览器于 390 × 844 视口核对登录注册条款、确认后登录、四项顾客导航、森夏聊天与自调文案、已有兴趣画像。隔离接口实测未确认条款与未满 18 岁注册均被拒绝，旧拼桌查询返回 404，旧拼桌操作被拒绝。
- **自调点评与照片（2026-12-13）** · lint、类型检查、50 项核心单测和 Webpack 生产构建通过。隔离浏览器实测单一调配按钮、DeepSeek 风味点评、模拟 94 分时的祝贺、确认加入后清单显示 ¥38、生成照片期间仍可提交。火山引擎控制台确认「即梦AI-图片生成」已开通，使用即梦文生图 3.1 和 API Key 实际生成 1344 × 1792 照片并落盘。浏览器刷新后在「我的自调」读到成图，接口核对仅原账号能读取。最终样图保留古典杯、橙皮和大方冰，未见文字和飞溅，背景局部仍有灰色亮部。
- **自调确认与大图（2026-12-13）** · lint、类型检查、50 项核心单测和 Webpack 生产构建通过。隔离浏览器实测填写「白夜西柚」后直接确认点单，自调页显示「调配中...」，「我的自调」在提交吧台前已显示新酒名。实测即梦成图、自调页大图及关闭，移出重加后保存新酒名并继续展示原图。在「我的自调」也可放大。页头手动打开点单清单时仅显示点单及金额，测试订单以新酒名提交吧台成功。
- **自调制作弹窗（2026-12-13）** · lint、类型检查、50 项核心单测和 Webpack 生产构建通过。隔离浏览器实测 1280 × 720 下确认点单即弹出居中的制作预览，「制作中」旁播放摇杯动画。即梦真实成图后在同一弹窗、同一大小的内容区显示照片，实测放大、关闭与从「查看成杯」重新打开。
- **我的口味（2026-12-13）** · lint、类型检查、52 项核心单测和 Webpack 生产构建通过。隔离浏览器实测筛选顺序、新账号空状态、自由聊天提取长期饮酒偏好，今晚的要求未记入画像。DeepSeek 根据草本、微苦偏好推荐三款在售酒。从推荐加杯并提交，经吧台出品后给内格罗尼打 2 分并保存气泡、果香标签和短评，再次打开「我的口味」核对摘要及推荐变化。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
