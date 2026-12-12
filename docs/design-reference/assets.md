# 素材来源与使用

## 2026-12-09 按参考图修正

- `public/mixology/chat/rabbit.png`：内置 image_gen 参照已确认图生成的透明水彩兔子头像。
- `public/mixology/chat/carrot.png`：同来源的透明水彩胡萝卜头像。
- `public/mixology/chat/pattern.png`：同来源的白底细棕线猫咪、小鱼、爪印、小花与粉色圆点背景。
- `public/mixology/game-assets/`：装扮页使用的 6 张酒杯、6 张冰块和 13 张装饰素材，分别位于 `glasses/`、`ice/`、`garnishes/`；原稿见 `docs/design-reference/selected-game-assets/`。素材边缘和叠加位置仍需视觉核对。
- `public/mixology/drinks/`：30 款纯白背景平涂插画，来自 `docs/cocktail-collection-flat/images/`；经典配方酒库和心情创意饮品共用。
- Supabase 私有 Storage 桶 `sentia-cocktail-library/classic/`：已保存 30 张 PNG、`cocktails.json` 与 `README.md`；应用界面使用项目内素材副本，不依赖 Storage 公开访问。
- 更新素材后可在项目根目录运行 `node scripts/upload-cocktail-library.mjs` 重新上传并核对数量。

杯体按原始宽高比放入 900×900 绘图区，裁切透明留白后，杯体最大占用 560×650。每种杯型的裁切范围、液体色区和杯身装饰位置在 `lib/mixology/render-artwork.ts` 的 `glassFrames` 定义，水果锚点随杯体位置更新。预览和导出共用同一渲染函数。基底在杯体图层内调整色彩，装扮阶段不显示纸签，作品预览保留纸签。

项目未嵌入中文字体文件，字体按设备安装情况从系统字体栈中选择；字体站点连接失败，因此不声称已将字体文件下载并打包。

## 字体选择（2026-12-10）

界面和 Canvas 作品卡优先使用系统手写字体 Wawati SC、Hannotate SC 与 Hannotate TC，其次使用圆润的 Hiragino Maru Gothic ProN，再回退到 Kaiti SC、KaiTi 和系统无衬线字体。当前字体通过系统字体名引用，没有把字体文件嵌入项目，因此不同系统实际命中的字形可能不同。

## Sentia 入口页（2026-12-10）

- `public/mixology/entry/cocktail-icon.png`：内置 image_gen 生成的透明水彩粉色鸡尾酒杯图，供入口页图标使用；与酒库素材保持同一手绘方向。
- 入口页参考用户提供的淡粉色启动画面，中央展示酒杯图，使用同一套系统手写字体显示 Sentia。
