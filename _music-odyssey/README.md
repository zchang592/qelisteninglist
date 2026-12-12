# Music Odyssey

*A Journey Through Western Music History*

面向作曲博士 QE 复习的西方音乐史学习网站。六个展厅与 39 章导航按照 Burkholder、Grout、Palisca 的 *A History of Western Music*（第 10 版，2019）编排。39 章均已发布首批专题与训练，具体覆盖和复核状态见 [内容进度](CONTENT_PROGRESS.md)。

## 本地运行

需要 Node.js 22.12+ 和 npm。

```sh
npm ci
npm run dev
```

访问 Vite 显示的 `/qelisteninglist/music-odyssey/` 地址。用 `npm run build` 做类型检查并生成本地 `dist/`。用 `npm run preview` 预览本地构建。

## GitHub Pages

使用 `zchang592/qelisteninglist` 的现有 GitHub Pages 设置，发布来源为 `main` 的根目录。Music Odyssey 地址为 <https://zchang592.github.io/qelisteninglist/music-odyssey/>。章节使用 `#/chapters/14` 形式的哈希路由。

从本目录运行 `npm ci` 和 `npm run build:pages`，将生成的文件更新到仓库根目录下的 `music-odyssey/`。该命令会清理旧构建文件，再写入新产物。提交源码和构建产物并推送 `main`，由现有 Pages 机制发布。以下划线开头的源码目录由 Pages 的 Jekyll 构建排除。

## 目录

| 位置 | 内容 |
| --- | --- |
| `src/pages/`、`src/components/` | 页面和可复用组件 |
| `src/styles/` | 基础设计变量、时期主题及响应式布局 |
| `src/data/` | 可导入的 JSON 章节、人物、作品、概念、关系与练习示例 |
| `src/lib/listening.ts` | QE 曲库、聆听室、盲听的链接和曲目 ID 适配 |
| `src/lib/study.tsx` | 本机阅读、收藏、练习、复习安排与备份 |
| `public/art/`、`public/licenses/` | WebP 插图与字体许可 |

## 视觉素材

`public/art/` 中的歌剧院与六个历史时期插图由 OpenAI ImageGen 为本项目生成，依据时期风格创作。随项目部署的 WebP 已裁切压缩。图像是示意插图，手抄谱也仅用于表现视觉风格。站点标志及图标为项目绘制的 SVG。Inter 由 Fontsource 分发，使用 SIL Open Font License 1.1，许可位于 [public/licenses](public/licenses/)。

聆听由 [QE Listening List](https://zchang592.github.io/qelisteninglist/) 提供，两个站点可互相跳转。Music Odyssey 的部署产物不含教材或音频文件。

## 学习与内容管理

[Training Arena](https://zchang592.github.io/qelisteninglist/music-odyssey/#/training) 和每日复习共用本机记录，可在 My Progress 导出和恢复。浏览器内内容整理请使用 [Content Studio](https://zchang592.github.io/qelisteninglist/music-odyssey/#/studio)，参考 [导入规范](CONTENT_SCHEMA.md) 与 [资料整理提示词](CONTENT_IMPORT_PROMPT.md)。

[第 1 章样本包](public/ahwm10-ch01-v1.json) 可单独导入。网站使用 [合并后的正式包](src/data/catalog.json)，按教材核心程度提供复习建议。教师尚未确认考试范围。

## 账号与离线

[My Progress](https://zchang592.github.io/qelisteninglist/music-odyssey/#/progress) 提供登录、同步状态、备份及安装说明。游客继续在本机学习。云端启用与限制见 [同步说明](SYNC.md)。

## Phase 06 训练

[站内导听](https://zchang592.github.io/qelisteninglist/music-odyssey/#/listening) 使用原 QE 的目录、录音和作品说明。其余入口在 Training Arena，包含盲听、乐谱辨认、写作与自定义考试。具体覆盖见 [资源进度](CONTENT_PROGRESS.md)。PDF.js 按需渲染本机谱例，采用 [Apache 2.0](public/licenses/pdfjs.txt)。

考试草稿在当前浏览器按账号与训练类型自动保存。考试模式交卷前隐藏答案，计时按设备时间恢复。录音失败时选择跳过可排除该题。开放题交卷后填写自评或教师分数，最终确认才写入统一历史。成绩、答题文本和订正会随学习数据备份，启用数据库后参与同步。原 QE 站点独立盲听的分数仍由原站保管。
