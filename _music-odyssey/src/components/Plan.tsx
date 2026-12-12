import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { chapters, eras, knowledge, library, node } from '../data';
import { sections, type Knowledge } from '../data/model';
import { progressKey, risk, shuffle, passed } from '../lib/practice';
import { useStudy } from '../lib/study';
import {
  bank,
  blank,
  decode,
  chronology,
  eligible,
  listeningBank,
  scoreBank,
  writingBank,
  targets,
  type Mode,
  type Paper,
  type Problem,
  type Target,
  type Rules,
  type Kind,
} from '../lib/labs';
import { PrivateScore } from './Media';

export const titles = {
  listening: 'Blind Listening',
  score: 'Score Identification',
  essay: 'Essay Lab',
  mock: 'Practice Mock',
};
export function Num({
  label,
  value,
  set,
  max = 100,
  min = 1,
}: {
  label: string;
  value: number;
  set: (n: number) => void;
  max?: number;
  min?: number;
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        required
        min={min}
        max={max}
        value={Number.isNaN(value) ? '' : value}
        onChange={(e) => set(e.target.valueAsNumber)}
      />
    </label>
  );
}
function Choice({
  label,
  value,
  set,
  choices,
  all,
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  choices: string[];
  all?: string;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {all && <option value="">{all}</option>}
        {choices.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
    </label>
  );
}
const defaultRules = { minutes: 10, plays: 3, seconds: 30, pause: true, back: true };
type Spec = { kind: Kind; count: number; weight: number };
export function Plan({ mode, start }: { mode: Mode; start: (paper: Paper) => void }) {
  const mock = mode === 'mock',
    listen = mode === 'listening',
    essay = mode === 'essay';
  const study = useStudy();
  const { stats } = study;
  const [params] = useSearchParams();
  const [era, period] = useState(''),
    [chapter, read] = useState(''),
    [level, difficulty] = useState('');
  const [filter, filterBy] = useState(params.get('review') ? '高风险' : ''),
    [category, select] = useState('');
  const [count, quantity] = useState(1),
    [offset, shift] = useState(0);
  const [target, identify] = useState<Target>('作品'),
    [source, catalog] = useState('');
  const [template, choose] = useState(library.templates[0]?.id ?? '');
  const base = library.templates.find((t) => t.id === template);
  const [spec, configure] = useState<Spec[]>(base?.sections ?? [{ kind: 'Recall', count: 3, weight: 10 }]);
  const [rules, set] = useState<Rules>(mock && base ? base.rules : defaultRules);
  const [practice, tutor] = useState(!mock);
  const [notice, show] = useState('');
  const [retry, reset] = useState(params.get('retry') ?? '');
  const scopes = mock ? base : undefined;
  function inScope(n: Knowledge) {
    return (
      (!era || n.eraIds.includes(era)) &&
      (!chapter || n.chapterIds.includes(+chapter)) &&
      (!scopes?.chapterIds?.length || n.chapterIds.some((i) => scopes.chapterIds!.includes(i))) &&
      (!scopes?.eraIds?.length || n.eraIds.some((id) => scopes.eraIds!.includes(id)))
    );
  }
  const requested = category === 'Essay Planning' ? 'Essay' : category;
  const full = mock
    ? bank(rules.seconds, target, offset, !!source)
    : listen
      ? listeningBank(target, offset, rules.seconds, !!source)
      : essay
        ? writingBank()
        : scoreBank();
  const scope = knowledge.filter((n) => inScope(n) && (!level || n.difficulty === +level));
  function available(q: Problem) {
    const ids = q.ids.map(node);
    if (!ids.some(inScope) || !eligible(q)) return false;
    if (level && q.level !== +level) return false;
    if (!mock && requested && q.category !== requested) return false;
    if (filter === '错题') {
      const prev = stats.items.get('study/' + q.id);
      return !!prev && !passed(prev.grade);
    }
    if (filter === '高风险') return ids.some((n) => risk(stats.nodes.get(progressKey(n))) === '高风险');
    if (filter === '已学') return ids.some((n) => stats.nodes.has(progressKey(n)));
    if (filter === '未学') return ids.every((n) => !stats.nodes.has(progressKey(n)));
    return true;
  }
  const pool = full.filter(available);
  function begin() {
    const list: Problem[] = [];
    const shortages: string[] = [];
    const previous = retry
      ? Object.values(study.reports)
          .flatMap((raw) => decode(raw)?.questions ?? [])
          .filter((q) => q.id === retry)
      : [];
    const rounds = retry
      ? [
          ...previous,
          ...full,
          ...bank(rules.seconds),
          ...targets.flatMap((t) => listeningBank(t, 0, rules.seconds, false)),
        ]
          .filter((q) => q.id === retry && eligible(q))
          .slice(0, 1)
      : [];
    if (retry) list.push(...rounds);
    else if (mock) {
      for (const s of spec) {
        const candidates =
          s.kind === 'Chronology'
            ? chronology(scope).filter(available)
            : pool.filter((q) => q.kind === s.kind);
        const selected = shuffle(candidates).slice(0, s.count);
        if (selected.length < s.count) shortages.push(s.kind + ' ' + selected.length + '/' + s.count);
        list.push(...selected.map((q) => ({ ...q, max: s.weight })));
      }
    } else list.push(...shuffle(pool).slice(0, count));
    if (!list.length) {
      show('没有符合条件的题目，请更换范围、片段起点或题型。');
      return;
    }
    if (
      shortages.length &&
      !confirm('题量不足 · ' + shortages.join('，') + '。按实际可用的 ' + list.length + ' 题开始？')
    )
      return;
    const now = Date.now();
    start({
      id: crypto.randomUUID(),
      version: 1,
      catalog: library.package_id,
      mode,
      practice,
      demo: false,
      rules,
      started: now,
      until: now + rules.minutes * 60000,
      index: 0,
      questions: list,
      answers: list.map(blank),
      plan: category === 'Essay Planning',
    });
  }
  function change(kind: Kind, patch: Partial<Spec>) {
    configure(spec.map((s) => (s.kind === kind ? { ...s, ...patch } : s)));
  }
  return (
    <>
      {mode === 'score' && <PrivateScore />}
      <form
        className="od-panel"
        onSubmit={(e) => {
          e.preventDefault();
          begin();
        }}
      >
        <div className="lab-top">
          <h2>{mock ? '自定义练习' : '练习范围'}</h2>
          <small>{mock ? '个人练习模板 · 未获正式考试大纲' : '可用 ' + pool.length + ' 题'}</small>
        </div>
        {retry && (
          <p>
            重练历史题目{' '}
            <button type="button" className="plain" onClick={() => reset('')}>
              解除限定
            </button>
          </p>
        )}
        {mock && (
          <div className="controls">
            <label>
              模板
              <select
                value={template}
                onChange={(e) => {
                  const t = library.templates.find((t) => t.id === e.target.value)!;
                  choose(t.id);
                  configure(t.sections);
                  set(t.rules);
                  difficulty(String(t.level ?? ''));
                }}
              >
                {library.templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              反馈
              <select
                value={practice ? 'practice' : 'mock'}
                onChange={(e) => tutor(e.target.value === 'practice')}
              >
                <option value="mock">Mock Exam · 交卷后揭晓</option>
                <option value="practice">Practice · 逐题核对</option>
              </select>
            </label>
          </div>
        )}
        <div className="controls">
          <label>
            时期
            <select
              value={era}
              onChange={(e) => {
                period(e.target.value);
                read('');
              }}
            >
              <option value="">跨时期</option>
              {eras.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.titleZh}
                </option>
              ))}
            </select>
          </label>
          <label>
            章节
            <select value={chapter} onChange={(e) => read(e.target.value)}>
              <option value="">全部章节</option>
              {chapters
                .filter((c) => !era || c.eraId === era)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} · {c.title}
                  </option>
                ))}
            </select>
          </label>
          <Choice label="难度" value={level} set={difficulty} choices={['1', '2', '3']} all="全部" />
          <Choice
            label="复习"
            value={filter}
            set={filterBy}
            choices={['已学', '未学', '错题', '高风险']}
            all="随机"
          />
          {essay && (
            <Choice
              label="写作类型"
              value={category}
              set={select}
              choices={[
                'Definition',
                'Recall',
                'Short answer',
                'Why',
                'How',
                'Comparison',
                'Essay Planning',
                'Essay',
              ]}
              all="全部题型"
            />
          )}
          {!mock && <Num label="最多题量" value={count} max={40} set={quantity} />}
          <Num
            label="时限（分钟）"
            value={rules.minutes}
            max={240}
            set={(minutes) => set({ ...rules, minutes })}
          />
        </div>
        {mock && (
          <>
            <div className="specs">
              {sections.map((kind) => {
                const s = spec.find((s) => s.kind === kind);
                return (
                  <div key={kind}>
                    <label>
                      <input
                        type="checkbox"
                        checked={!!s}
                        onChange={() =>
                          configure(
                            s ? spec.filter((e) => e !== s) : [...spec, { kind, count: 1, weight: 10 }],
                          )
                        }
                      />{' '}
                      {kind}
                    </label>
                    {s && (
                      <>
                        <Num label="题数" value={s.count} max={40} set={(count) => change(kind, { count })} />
                        <Num label="每题分值" value={s.weight} set={(weight) => change(kind, { weight })} />
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="controls">
              <label>
                <input
                  type="checkbox"
                  checked={rules.back}
                  onChange={() => set({ ...rules, back: !rules.back })}
                />
                允许返回
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={rules.pause}
                  onChange={() => set({ ...rules, pause: !rules.pause })}
                />
                允许暂停
              </label>
            </div>
          </>
        )}
        {(listen || (mock && spec.some((s) => s.kind === 'Listening'))) && (
          <>
            <div className="controls">
              <Choice
                label="听辨目标"
                value={target}
                set={(v) => identify(v as Target)}
                choices={[...targets]}
              />
              <Choice
                label="曲库"
                value={source}
                set={catalog}
                all="已核对的 QE 录音"
                choices={['NAWM 同选段']}
              />
              <Num label="从分段第几秒开始" value={offset} min={0} max={9999} set={shift} />
              <Num
                label="最长秒数"
                value={rules.seconds}
                min={5}
                max={300}
                set={(seconds) => set({ ...rules, seconds })}
              />
              <Num
                label="每段播放次数"
                value={rules.plays}
                max={10}
                set={(plays) => set({ ...rules, plays })}
              />
            </div>
            <small>片段不跨录音边界。NAWM 按选段匹配，录音版本以 QE 为准。曲目提示概括全曲。</small>
          </>
        )}
        <div className="controls">
          <button className="button" disabled={mock && !spec.length}>
            {mock ? '开始自定义练习' : '开始训练'} →
          </button>
          <span role="status">{notice}</span>
        </div>
      </form>
    </>
  );
}
