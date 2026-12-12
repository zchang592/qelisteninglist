# Music Odyssey 开发原则

## 产品与范围

- 服务作曲博士 QE 复习。英语标题、人物、作品和术语优先，说明可用中文。保留为未来语言切换与 PWA 扩展的空间。
- 阅读 [PROJECT_STATUS.md](PROJECT_STATUS.md) 确认当前阶段。资料缺失时使用简短空状态，避免把示例或缺失数据表达为学习成果。
- 维护清楚的触屏与键盘路径，优先检查小屏导航、章节筛选和练习操作。持续尊重 `prefers-reduced-motion`。

## 设计与代码

- React、TypeScript、Vite、HashRouter。GitHub Pages 同时依赖 Vite 的 `/qelisteninglist/music-odyssey/` 基路径和哈希路由。
- 全站基础色、字距、间距、控件写在 `src/styles/base.css`。六个时期的颜色及展厅构图集中在 `src/styles/themes.css`，封面描述集中在 `src/lib/art.ts`。
- 延续展览式构图、编辑排版与留白。全站统一 Inter 与系统中文无衬线字体，标题 500–600 字重。使用现代极简排版，以图像构图与色彩区分展厅。
- 选用公共领域、开放授权或原创素材，发布前压缩并在 README 记录出处及许可。教材、音频或乐谱的全文与资源须有明确授权。
- 内容存放在 `src/data/*.json`。保留已分配的 ID，用章节 ID 和记录 ID 建立关联。扩充内容时优先更新数据文件和必要的数据校验。
- 练习读取通用知识记录。新增机制时将规则与页面渲染分开。网站运行无需 AI API。

## QE 整合与验证

- 两个站点共用 `zchang592/qelisteninglist` 仓库及 `main` 根目录的 Pages 发布设置。Music Odyssey 源码在 `_music-odyssey/`，构建产物在 `music-odyssey/`。通过 `npm run build:pages` 更新产物。
- 保留曲目库、聆听室、盲听和 Music Odyssey 的互相跳转入口。按需读取 QE 配置，避免克隆或修改音频分支。
- 音频与账号入口集中在适配层演进。保持既有 `qeWorkId`，用独立的 `nawmNumber` 保存教材选集编号。禁止把凭据或整套音频复制到仓库。
- 云任务使用当前 checkout，只有用户要求时才创建 Git worktree。发布前运行 `npm run build:pages` 并核对基路径、哈希路由与外链。

## 教材数据维护

- 更新正式内容时同步维护 [CONTENT_PROGRESS.md](CONTENT_PROGRESS.md)。逐条保留教材页码、PDF 页序、版本及独立曲库来源。按章节区分已发布专题和人工复核进度。
- 通过 `npm run content -- 路径.json` 预检，正式包合并时追加 `--publish`。原始教材、全文提取结果、私人笔记与录音保留在私有环境。

## 账号与离线

保持原 QE 登录存储规则和服务器管理员校验。新表须启用 RLS。用户切换时隔离所有队列、草稿与成绩，迁移及模拟检查见 [SYNC.md](SYNC.md)。离线缓存只允许本应用公开资源。构建须运行 scripts/worker.mjs 更新清单。

## 训练扩展

保持录音来源为原 QE 清单，记录选段和固定版本。只使用确认映射计分。考试快照保留题面、来源、规则和完整的评分状态。不得默认将未判项目计为零分，勿把练习模板称作正式 QE 试卷。维护范围见 CONTENT_PROGRESS.md。
