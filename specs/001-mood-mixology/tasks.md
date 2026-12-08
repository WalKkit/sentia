# 实施任务：森夏心情调酒室

**输入**：[plan.md](plan.md)、[spec.md](spec.md)、[research.md](research.md)、[data-model.md](data-model.md)、[接口契约](contracts/api.md)、[quickstart.md](quickstart.md)。

**前置约定**：沿用项目现状，不重新初始化应用；Requesty 模板已经存在，不覆盖用户填写的值。开发前阅读项目宪章、适用 skill 与本地 Next.js 文档，涉及新库接口时按 AGENTS.md 查询文档。

**测试**：项目宪章明确要求核心单元测试与浏览器冒烟，因此包含测试任务；不增加集成测试编排、覆盖率指标或无障碍专项。

## 格式与路径约定

任务格式为 `- [ ] T编号 [P] [US编号] 描述与路径`。所有路径相对仓库根目录；本文中的模型引用相对当前功能目录。[P] 仅表示其前置阶段完成后可与所列其他任务并行，不授权自动启动代理。全部未勾选表示待实施。

## 阶段一：准备

**目标**：复用现有工程，准备最少验证工具。

- [ ] T001 在 `package.json`、`scripts/test-unit.mjs`、`tsconfig.test.json` 配置计划要求的 `test:unit`：编译纯逻辑后使用 Node 内置测试运行器，临时产物加入 `.gitignore`；保留现有 lint、类型检查与依赖锁定，不新增测试框架。
- [ ] T002 在 `specs/001-mood-mixology/validation.md` 建立验收记录，列出 SC-001 至 SC-007、命令与浏览器证据位置，初始状态全部记为未执行；记录当前 Requesty 配置是否齐备而不输出值。

## 阶段二：共同基础

**目标**：提供共享类型、素材及服务端连接；完成本阶段后进入故事开发。

- [ ] T003 在 `lib/mixology/types.ts` 定义共享实体与枚举，逐字段落实 [data-model.md](data-model.md) 的 Answers.mood、Answers.context、Answers.taste、Answers.strength、Drink.id、Drink.tasteTags、Drink.strength、Drink.alcoholFreeAdaptation、Drink.style、RecommendationBatch.id、RecommendationBatch.answersSnapshot、RecommendationBatch.items、RecommendationBatch.source、RecommendationBatch.createdAt、Artwork.drinkId、Artwork.glass、Artwork.base、Artwork.fruit、Artwork.decoration、Artwork.name、Artwork.message、Artwork.nameInitialized、Artwork.revision、Artwork.lastExportedRevision、Progress.schemaVersion、Progress.adultConfirmed、Progress.stage、Progress.answers、Progress.batches、Progress.artwork、Progress.lastModifiedAt；运行时约束在后续任务落实，不能只依赖类型。
- [ ] T004 [P] 准备 `public/mixology/` 中圆润中文字体、兔子和胡萝卜头像、背景元素、四种杯型及各装饰的分层素材，创建 `public/mixology/manifest.json` 与 `docs/design-reference/assets.md` 记录文件、授权或生成来源、杯型裁切及锚点；对照已确认图片，禁止用通用图标代替核心清透饮品。
- [ ] T005 [P] 在 `lib/requesty/env.ts`、`lib/requesty/client.ts` 实现计划中的服务端专用 Requesty 请求、固定地址、配置读取、响应解析、30 秒超时与脱敏错误；只复用 `.env.example` 的空模板，不读取或覆盖密钥内容、不新增 AI SDK、不自动重试。
- [ ] T006 在 `app/globals.css`、`app/layout.tsx` 接入 T004 字体和公共视觉变量，统一细小圆润字体、奶油粉和豆沙粉色调，确保素材与字体同源可供导出使用。

**检查点**：基础文件可被故事使用，业务功能仍未宣告完成。

## 阶段三：US1 — 获得符合偏好的饮品推荐（P1）

**目标**：从成年入口到四题、正常推荐、换组及备用选择。

**独立验收**：无需装扮即可完成问答，看到三款符合偏好的推荐；无酒精、候选耗尽、失败与超时路径可正确选择饮品。

### 核心测试

- [ ] T007 [P] [US1] 在 `tests/unit/recommendations.test.ts` 先编写筛选、24 组偏好覆盖、唯一 ID、非法结果、备用强度及耗尽分支测试，包含 `contracts/api.md` 推荐输入输出校验；确认失败后实施，不启动真实网络集成测试。
- [ ] T008 [P] [US1] 在 `tests/unit/recommendation-session.test.ts` 编写答案快照、10 秒备用、30 秒终止、重试及旧响应丢弃的纯逻辑测试，确保选备用或修改答案后旧响应无效。

### 实现

- [ ] T009 [US1] 在 `lib/mixology/drinks.ts`、`lib/mixology/questions.ts` 填充已审核饮品库与固定四题，关联 T004 素材；依据 [data-model.md](data-model.md) 的 Drink.id、Drink.tasteTags、Drink.strength、Drink.alcoholFreeAdaptation、Drink.style 与 Answers.mood、Answers.context、Answers.taste、Answers.strength 落实内容约束和完整组合覆盖，状态与心情不改变强度。
- [ ] T010 [US1] 在 `lib/mixology/recommendations.ts`、`lib/mixology/recommendation-validation.ts` 实现筛选、已见排除、耗尽、备用排序与输入输出校验；落实 [data-model.md](data-model.md) 的 RecommendationBatch.items、RecommendationBatch.source、RecommendationBatch.answersSnapshot 及 Answers 四个枚举字段，逐一拒绝非法 ID、重复、数量不符及不符合偏好的结果。
- [ ] T011 [US1] 在 `app/api/recommendations/route.ts`、`lib/requesty/recommendation-prompt.ts` 接入 T005/T010，按 `contracts/api.md` 返回成功、耗尽及稳定错误码；限制请求大小，模型只能从合格 ID 中选择，校验理由禁止心理分析、情绪治疗承诺、劝酒及工作学习时饮酒暗示，失败回退而非直接透传。
- [ ] T012 [US1] 在 `lib/mixology/recommendation-session.ts` 实现请求序号、计时、取消与重试、批次保留；落实 [data-model.md](data-model.md) 的 RecommendationBatch.id、RecommendationBatch.createdAt、RecommendationBatch.answersSnapshot、RecommendationBatch.source，迟到响应不得改变用户新选择。
- [ ] T013 [US1] 在 `components/mixology/conversation.tsx`、`components/mixology/recommendations.tsx` 实现开场成年门槛、指定文案、心情优先四题、两列选项、对话内三款推荐、已有推荐回看与备用提示；按 `spec.md` FR-001 至 FR-006 和 FR-015 展示，不增加自由聊天。
- [ ] T014 [US1] 在 `components/mixology/experience.tsx`、`app/page.tsx` 组装 T012/T013，支持修改答案时保留其他答案及批次；落实 [data-model.md](data-model.md) 的 Progress.adultConfirmed、Progress.answers、Progress.batches、Progress.stage，选中饮品后交付明确的当前饮品状态供 US2 使用。
- [ ] T015 [US1] 运行本故事核心单测并在内置浏览器实操成年门槛、四题、三款推荐、换组、回看、耗尽及备用；填写 `specs/001-mood-mixology/validation.md`，区分真实 Requesty 成功与备用成功，失败必须修复后再勾选。

## 阶段四：US2 — 创作并保存个人作品卡（P1）

**目标**：从选中饮品开始装扮、命名、写文字、预览和保存。

**独立验收**：可使用固定已选饮品作为初始状态，遍历装扮和文字边界，保存并实际打开图片核对，不依赖 US1 在线推荐成功。

### 核心测试

- [ ] T016 [P] [US2] 在 `tests/unit/artwork.test.ts` 编写装扮枚举、名字与文字字素计数、主动清空、版本更新和导出字段白名单测试。
- [ ] T017 [P] [US2] 在 `tests/unit/names.test.ts` 编写 `contracts/api.md` 命名请求及结果校验、失败备用、首次初始化、换名及迟到结果不覆盖编辑的纯逻辑测试。

### 实现

- [ ] T018 [US2] 在 `lib/mixology/artwork.ts`、`lib/mixology/text.ts` 实现作品初始化、装扮与文本修改、字素簇计数；落实 [data-model.md](data-model.md) 的 Artwork.drinkId、Artwork.glass、Artwork.base、Artwork.fruit、Artwork.decoration、Artwork.name、Artwork.message、Artwork.nameInitialized、Artwork.revision，保留合法空值。
- [ ] T019 [US2] 在 `lib/mixology/render-artwork.ts` 依据 T004 锚点与裁切实现分层清透饮品和固定纸签构图，字体素材加载完成后再绘制；只接收 [data-model.md](data-model.md) 定义的 Artwork 外观字段及 Artwork.name、Artwork.message，不接收 Progress，空文字保留纸签。
- [ ] T020 [US2] 在 `lib/mixology/names.ts`、`lib/requesty/name-prompt.ts`、`app/api/names/route.ts` 实现命名输入输出校验、Requesty 调用及本地备用名；按 `contracts/api.md` 限制 previousNames，依据 [data-model.md](data-model.md) 的 Artwork.name、Artwork.nameInitialized 控制首次生成及清空保护，不上传心情文字。
- [ ] T021 [US2] 在 `components/mixology/decorate.tsx`、`components/mixology/text-editor.tsx` 实现四类单选、立即更新与简短动画、下一步文字编辑、换名和清空；落实 [data-model.md](data-model.md) 的 Artwork.glass、Artwork.base、Artwork.fruit、Artwork.decoration、Artwork.name、Artwork.message，按参考图呈现大幅饮品与底部操作区。
- [ ] T022 [US2] 在 `lib/mixology/export-card.ts`、`components/mixology/preview.tsx` 复用 T019 生成预览与 PNG，提供直接下载与长按图片回退、失败重试；按 [data-model.md](data-model.md) 的 Artwork.revision、Artwork.lastExportedRevision 更新导出状态，失败不标成功，不声称已进入相册。
- [ ] T023 [US2] 在 `components/mixology/experience.tsx` 接通选酒、装扮、文字、预览与返回编辑；依据 [data-model.md](data-model.md) 的 Progress.artwork、Progress.stage 保留作品，确保命名迟到响应不覆盖已修改或清空的名字。
- [ ] T024 [US2] 运行本故事核心单测并在内置浏览器验收所有选项、四杯型锚点、文字边界、命名失败、空卡片、导出失败和手机保存回退；实际打开 PNG 对照预览，结果记入 `specs/001-mood-mixology/validation.md`。

## 阶段五：US3 — 返回修改与继续创作（P2）

**目标**：完善换酒、重做与七天恢复，防止无意覆盖。

**独立验收**：从包含答案、批次、装扮和文字的完整进度出发，验证取消与确认替换、重做提醒、刷新恢复与过期。

### 核心测试

- [ ] T025 [P] [US3] 在 `tests/unit/transitions.test.ts` 编写修改答案不替换作品、取消替换、换酒保留文字、重做清空答案与旧响应失效、当前版本导出判定测试。
- [ ] T026 [P] [US3] 在 `tests/unit/progress.test.ts` 编写恢复校验、七天整与超过七天、仅查看不续期、数据损坏、版本不兼容及存储不可用测试。

### 实现

- [ ] T027 [US3] 在 `lib/mixology/transitions.ts` 实现替换与重做状态转换；依据 [data-model.md](data-model.md) 的 Progress.adultConfirmed、Progress.answers、Progress.batches、Progress.artwork、Progress.stage 及 Artwork.name、Artwork.message、Artwork.revision、Artwork.lastExportedRevision，区分浏览、取消和确认行为，换酒仅重置外观。
- [ ] T028 [US3] 在 `lib/mixology/progress.ts` 实现单条本地持久化、恢复、过期与损坏回退，逐字段校验 [data-model.md](data-model.md) 的 Progress.schemaVersion、Progress.adultConfirmed、Progress.stage、Progress.answers、Progress.batches、Progress.artwork、Progress.lastModifiedAt，引用实体的枚举及饮品 ID 同样校验；仅修改刷新保留时刻，不持久化请求状态或秘密。
- [ ] T029 [US3] 在 `components/mixology/confirm-replace.tsx`、`components/mixology/experience.tsx` 接入 T027/T028，实现换酒一次提醒、未导出当前版本重做提醒与返回保存、恢复与不可保留提示；显示规格要求的本设备保留提示，加载完本地进度前不得用初始状态覆盖旧记录。
- [ ] T030 [US3] 运行本故事核心单测并在内置浏览器执行刷新恢复、改答浏览、取消与确认换酒、保存后修改再重做、七天边界及存储故障；结果记入 `specs/001-mood-mixology/validation.md`。

## 阶段六：整体收尾与验收

- [ ] T031 对照 `docs/design-reference/README.md` 与参考图复核手机竖屏及电脑的完整体验，在 `app/globals.css` 和 `components/mixology/` 修正视觉偏差、文字裁切和操作问题，验证约 3–5 分钟核心体验并在 `specs/001-mood-mixology/validation.md` 记录。
- [ ] T032 执行 `npm run lint`、`npm run tscheck`、`npm run test:unit`，依 `specs/001-mood-mixology/quickstart.md` 完整浏览器冒烟并核对全部 SC；在 `specs/001-mood-mixology/validation.md` 留证。配置齐备时实际验证 Requesty 推荐与命名；未齐备则明确标记未完成，不以备用验收替代真实链路。
- [ ] T033 更新 `AGENTS.md`、`specs/001-mood-mixology/quickstart.md`、`specs/001-mood-mixology/plan.md` 的实际目录、命令和交付状态，核对 `docs/design-reference/assets.md` 素材来源；仅完成且有证据的任务勾选，未完成门槛明确记录。

## 依赖与执行顺序

```text
阶段一 T001–T002
  → T003 → (T004 与 T005 可并行) → T006
  → US1：T007/T008 → T009 → T010 → T011 → T012 → T013 → T014 → T015
  → US2：T016/T017 → T018 → T019 → T020 → T021 → T022 → T023 → T024
  → US3：T025/T026 → T027 → T028 → T029 → T030
  → T031 → T032 → T033
```

默认按以上顺序执行。每个故事测试先建立失败基线，随后实现并在检查点验证通过。类型、同一 experience 文件与验收记录均不得并行修改。US2 可用固定已选饮品独立验证，US3 可用完整进度样本独立验证，但最终集成按 US1 → US2 → US3 顺序。

### 每个故事的并行示例

- US1：基础完成后，T007 的推荐规则测试与 T008 的请求会话测试可并行，文件不同。
- US2：进入该阶段后，T016 的作品规则测试与 T017 的命名规则测试可并行。
- US3：进入该阶段后，T025 的状态转换测试与 T026 的持久化测试可并行。
- 共同基础：T003 完成后，T004 素材准备与 T005 服务端连接可并行；T006 必须等素材完成。

## 实施策略

先交付 US1 作为可独立演示的推荐增量，再交付 US2 形成从问答到保存的核心创作闭环，最后完成 US3 与整体验收。完整首版 MVP 包含三个故事，P2 不表示可以省略七天恢复、换酒和重做规则。各检查点只代表该增量完成，不提前宣告整个功能交付。

## 覆盖与格式检查

| 需求 | 主要任务 |
| --- | --- |
| FR-001–FR-006 | T009–T015 |
| FR-007–FR-011 | T018–T024 |
| FR-012–FR-014 | T027–T030 |
| FR-015 | T004、T006、T013、T021、T031 |
| SC-001–SC-007 | T015、T024、T030–T032 |

共 33 项：准备 2 项、基础 4 项、US1 9 项、US2 9 项、US3 6 项、收尾 3 项。8 项标记 [P]。数据模型中约束字段均有明确实体字段引用；契约中的额外约束由 T011、T020 实现。文件生成时只进行任务完整性与格式审查，未执行实现测试。
