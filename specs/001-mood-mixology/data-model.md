# 数据模型

## 问答与饮品

- Answers：mood、context、taste、strength，均为规格中的单选枚举；允许未答完时缺少后续字段，推荐请求必须完整。
- Drink：id、中文名称、tasteTags、strength、alcoholFreeAdaptation、style、初始杯型及液体颜色透明度、图片资源标识。资源来自本地已审核素材，不接受模型图片地址。
- 饮品库为版本控制中的静态内容。每种口味与强度组合至少有三款不同风格的候选；一种饮品可有多个合理口味标签。无酒精改编单独记录，不改变原饮品强度。
- RecommendationBatch：id、answersSnapshot、items（drinkId 与 reason）、source（ai/fallback）、createdAt。AI 成功恰好三个唯一 ID；备用允许少于三个且没有 AI 理由。旧推荐保留其原答案快照。

## 当前作品与进度

- Artwork：drinkId、glass、base、fruit、decoration、name、message、nameInitialized、revision、lastExportedRevision。
- 名字和文字分别最多 10 与 50 个用户可见字符；以字素簇计数，中文、组合表情均按可见字符计算。空字符串有效，nameInitialized 区分尚未生成与用户清空。
- Progress：schemaVersion、adultConfirmed、stage、answers、batches、artwork、lastModifiedAt。单个本地记录，仅保存最近一次创作；不存密钥、模型响应原文、图片二进制。
- stage：adult、questions、recommendations、decorate、text、preview。当前问题由已答字段推导；请求中的 loading 状态不持久化。
- 恢复时检查版本、枚举、饮品 ID 和时间；损坏或不兼容时提示无法恢复并开始新体验。浏览器存储不可用时允许当前页继续并提示不能保留进度。
- 过期条件为当前时间减 lastModifiedAt 大于 7 × 24 小时，等于七天仍有效。答案、推荐、装扮和文字修改更新时刻；仅查看、切页及恢复不续期。

## 状态转换

1. 成年确认 → 心情 → 状态 → 口感 → 强度 → 推荐；后续可回改任一答案，其他答案保留。
2. 更改答案：保留已有作品及历史推荐；新推荐绑定新答案快照。
3. 首次选酒：初始化外观与名字状态；已有作品换酒：先确认一次，取消无变化，确认重置外观且保留名字与文字。
4. 装扮 → 文字 → 预览，可往返；修改作品内容递增 revision，旧导出不再代表当前版本已保存。
5. 保存：生成图片失败不更新 lastExportedRevision。浏览器不能可靠证明图片进入相册；下载交付或展示图片后使用准确提示，不声称已保存至相册。
6. 再做一杯：当前版本未导出时提醒并允许返回保存；确认后清除旧答案、推荐与作品，保留本次成年确认，从心情题开始。
7. 异步响应绑定请求序号与答案快照；修改答案、选中备用饮品、重做后忽略旧响应，不能覆盖新作品。命名响应同样不能覆盖用户已编辑或清空的名字。

## 作品卡

由 Artwork 和已审核素材派生，不另建历史实体。固定构图只接收外观、name 与 message，不能接收完整 Progress，从输入边界排除答案、推荐理由及品牌信息。
