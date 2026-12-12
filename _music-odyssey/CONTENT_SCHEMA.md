# Music Odyssey · 1.0

[机器规范](public/schema.json) 从 [Zod 定义](src/data/model.ts) 生成。修改后运行 `npm run content -- --schema`。当前仅接受 1.0，升级时先保留旧备份并显式迁移版本。

- 包含 `schema_version`、稳定的 `package_id` 与任意实体数组。缺少的数组按空数组处理。以实体组和 ID 定位完整记录，更新时保持 ID，组内禁止重复。相同记录可重复导入，变更需选择采用或保留。未提供的记录保留。
- `sources` 使用 course、textbook、listening、supplement 或 demo，私有来源与演示来源禁止进入发布包。其余记录的 refs 至少一项，sourceId 指向来源。chapter、section、printPage 与 locator 是字符串，pdfPage 和 slide 为从 1 起的整数，分卷用 locator 写文件名。未核实位置省略。
- 时期和章节结构固定在 src/data/eras.json 与 chapters.json。章节扩充用 1–39 数字 id 和 context。知识节点用稳定英文 id、type、title、note、chapterIds、eraIds、difficulty（1–3）。priority 为复习建议。date 的 kind 标明日期用途，precision 为 exact、circa、range 或 unknown。范围带 end，未知省略 year。争议用 disputed。仅无争议的精确年份进入排序。
- relationships 的 from/to 引用知识节点，basis 为 historical 或 study。questions 的 knowledgeIds 必须可解析，answer 为参考答案，开放式自评，Identification 可用 aliases 声明可自动判断的答案。推理 clues 由难到易。listening_links 的 catalog 和 catalogId 联合定位，qe 与 nawm8 独立，需核对作品、版本与选段后才能标 confirmed。
- 在 [Content Studio](https://zchang592.github.io/qelisteninglist/music-odyssey/#/studio) 拖放 [最小包](public/minimal.json) 或 [多实体包](public/example.json)。检查变更并合并。编辑后审核、勾选记录及其依赖，再预览或导出。备份可重新导入合并。备份和预览仅存本机。图谱与训练读取预览快照，修改后重新预览。学习记录在 My Progress 独立备份。

从 _music-odyssey 目录导入已明确选中的发布包。命令支持多个文件。更新已有记录时核对差异后追加 `--replace`。

```sh
npm ci
npm run content -- /tmp/batch.json
npm run content -- /tmp/batch.json --publish
npm run build:pages
git add src/data/catalog.json ../music-odyssey
git commit -m "Publish reviewed study entries"
git push origin HEAD:main
```

发布文件仅包含原创整理及可公开来源定位。请保留教材、原始笔记、个人备份和未审核内容在仓库外。

人物按资料中承担的角色区分。Composer 可作为作品的 composerId，Performer 通过有来源的关系关联演出或录音。两者均可记录出生和逝世年份。NAWM 同一编号下的子选段分别使用稳定 ID，保留 catalogId 的整数部分，完整编号及字母写入 excerpt。

## 训练扩展

1.0 新增可选数组。参见 [训练样本包](public/practice-example.json)，可在已含第十版专题的工作区试读。保留来源、稳定 ID、审核状态和版本。增量导入仍走同一校验、冲突预览和导出流程。

- clips 的 linkId 指向 QE 映射，part 从 1 开始，对应原始录音列表。start/end 单位为秒。未给截点时采用录音边界。nawmLinkId 需人工核对具体选段，不能仅按作品关联。公开前核对版本、出处、难度和听辨提示。
- scores 必须提供知识点、来源、位置、题干、线索、参考答案和难度。无 asset 即文字题。公开文件只允许 scores/ 下已去除答案提示的 PNG、WebP、JPG 或 PDF，需填写 license 和 credit。不得将私有上传、整本教材或未授权谱例加入 public。用 clipId 衔接同一作品的听辨。
- questions 可附 rubric。Essay、Comparison、Why、How、Short answer 等使用自评，参考要点在答后展示。
- templates 使用 sections 指定题型、题数、每题分值，rules 指定分钟、播放次数、片段秒数、返回和暂停。可用 chapterIds、eraIds 限定范围。全部模板为自主训练，正式考试范围待确认。
