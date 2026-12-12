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

## Phase 05 · 2026-12-12

接入 QE 登录、注册与恢复入口，按账号分开游客记录、收藏、阅读位置、目标与学习历史。加入显式合并、版本冲突检查、管理员草稿、子目录 PWA 与离线刷新。检查通过的范围包括本地 PostgreSQL 隔离、模拟两端同步与账号切换、原站模拟登录收藏、离线刷新和生产构建。

本环境没有生产数据库迁移权限。[006 迁移与回调配置](SYNC.md) 待管理员启用，真实设备同步和邮件恢复尚未实测。Phase 06 接续训练与模拟考试。

## Phase 06 · 2026-12-12

原 QE 曲库接入站内导听。已核对的分段可用于盲听和 A/B 对照。加入文字谱例线索、本机图片/PDF、Essay Lab、自定义 Practice Mock、计时恢复、分开判分、统一错题、历史与导出。内容管理支持 clips、scores、templates 和评分要点。覆盖统计及资料缺口见 [CONTENT_PROGRESS.md](CONTENT_PROGRESS.md)。

生产 Supabase 的表可用性检查返回 PGRST205，尚未应用 006 迁移。成绩可在本机保存和导出。云端启用依赖 [SYNC.md](SYNC.md) 中的配置。未提交答卷和私有谱面仅保留在本机，尚无正式 QE 大纲或公开授权谱例。
