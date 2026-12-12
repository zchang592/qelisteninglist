# Project Status

## Phase 01

- 首页已接通六时期时间轴、继续阅读与学习入口。
- Explore 含六个时期与 39 章，支持快速筛选及搜索。六个展厅有独立主题，章节共用十个学习区域的模板。
- Training Arena 含科技树关联预览、时间轴排序示例、线索揭示、记忆卡与已有盲听入口。
- Daily Study 按设备日期推荐章节。My Progress 保存本机阅读位置和章节收藏，其余区域展示空状态。
- Listening Archive、聆听室和盲听测试由 QE Listening List 提供，两个站点通过导航入口互相跳转。
- 类型检查与生产构建已通过。已在本地浏览器验证时期导航、章节筛选、收藏、移动菜单与训练入口。
- 复用 `zchang592/qelisteninglist` 的 `main` 根目录发布设置，从 `_music-odyssey/` 构建到 `music-odyssey/`。正式地址为 <https://zchang592.github.io/qelisteninglist/music-odyssey/>。

## Phase 01 Refine

统一本地 Inter 字体、标题层级及触屏控件，沿用六个展厅的画作、构图和色彩。

## Phase 02

训练使用统一的演示知识记录，支持图谱探索、分类年代题、推理与分级回忆。Daily Study 提供时长选择和混合练习，My Progress 可查看风险、到期、历史并导出或恢复 v2 备份。记录限当前浏览器，演示题单独统计。

## Phase 03

Content Studio 位于 `#/studio`。本地导入、冲突预览、编辑、审核、备份、试读和发布包导出共用 1.0 模型。静态站以仓库 catalog.json 为正式内容。导入说明见 [CONTENT_SCHEMA.md](CONTENT_SCHEMA.md)，整理指令见 [CONTENT_IMPORT_PROMPT.md](CONTENT_IMPORT_PROMPT.md)。

## Phase 04 · 2026-12-12

已核对第 10 版目录和两份 PDF 的页序，39 章各发布首批专题。累计 147 个知识点、56 条关系、45 道独立题，含衍生练习共 388 项。阅读、检索、图谱、记忆卡、每日复习和训练读取同一正式数据集。录音清单与教材选例分别记录，听辨仍跳转原站。

[逐章记录](CONTENT_PROGRESS.md) 包含页码、题量、人工复核状态与缺口。尚未拿到正式考试范围。全书逐节扩充与人工审核待继续。

## 后续阶段

- Phase 05 计划接入现有 Supabase 账号、跨设备同步与 PWA。
- Phase 06 计划深入整合曲库、乐谱辨认与模拟考试。
