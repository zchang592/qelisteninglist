import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { PageIntro, NotFound, useTitle } from '../components/Elements';
import { Plan, titles } from '../components/Plan';
import { Player, ScoreView } from '../components/Media';
import { download, useStudy } from '../lib/study';
import { useAccount } from '../lib/account';
import {
  attempts,
  decode,
  grade,
  reportText,
  totals,
  words,
  type Mode,
  type Paper,
  type Problem,
  type Response,
} from '../lib/labs';
import { eras, node } from '../data';

const fmt = (ms: number) =>
  Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');
const criteria = ['史实准确', '要点覆盖', '论证与作品证据', '术语及英文表达', '历史语境'];
const title = (p: Paper) => new Date(p.started).toLocaleString() + ' · ' + titles[p.mode];
function Reference({ q }: { q: Problem }) {
  return (
    <div className="answer">
      <p className="eyebrow">Reference · 参考</p>
      <h3>{q.answer}</h3>
      <p>{q.why}</p>
      {q.rubric.map((s) => (
        <p key={s}>{s}</p>
      ))}
      {q.ids.map((id, i) => {
        const n = q.evidence[i] ?? node(id);
        return (
          n && (
            <details key={id}>
              <summary>{n.title}</summary>
              <p>{n.note}</p>
              <Link className="text-link" to={'/training/memory?node=' + id}>
                专项复习 →
              </Link>
            </details>
          )
        );
      })}
      {q.audio.map((a) => (
        <p key={a.clip}>
          <Link className="text-link" to={'/listening?qe=' + a.qe + '&part=' + a.part}>
            QE {a.qe} · 分段 {a.part} · {a.start}–{Math.round(a.end)} s ↗
          </Link>{' '}
          · {a.version.slice(0, 8)}
        </p>
      ))}
      <details>
        <summary>出处</summary>
        {q.sources.map((s) => (
          <p key={s}>{s}</p>
        ))}
      </details>
    </div>
  );
}
function copy(q: Problem, a: Response) {
  return [
    '请按史实、论证、证据、术语及表达逐项批改我的回答。',
    q.prompt,
    a.text,
    '参考要点',
    q.answer,
    q.why,
    ...q.rubric,
    ...q.sources,
  ].join('\n\n');
}
function AnswerReview({
  q,
  a,
  update,
}: {
  q: Problem;
  a: Response;
  update?: (patch: Partial<Response>) => void;
}) {
  const [msg, report] = useState('');
  const value = grade(q, a);
  return (
    <>
      <p className="preserve">{a.text || '未填写'}</p>
      <Reference q={q} />
      <p>
        {a.skip
          ? '已跳过 · 不计分'
          : value === undefined
            ? '待自评或教师批改'
            : (q.aliases ? '客观得分 ' : '确认得分 ') + value + ' / ' + q.max}
      </p>
      {!a.skip && update && (
        <>
          {!q.aliases && (
            <div className="controls">
              {criteria.map((c) => (
                <label key={c}>
                  <input
                    type="checkbox"
                    checked={a.ratings?.includes(c) ?? false}
                    onChange={(e) =>
                      update({
                        ratings: e.target.checked
                          ? [...(a.ratings ?? []), c]
                          : a.ratings?.filter((r) => r !== c),
                      })
                    }
                  />
                  {c}
                </label>
              ))}
              <label>
                自评或教师评分（满分 {q.max}）
                <input
                  type="number"
                  min={0}
                  max={q.max}
                  value={a.score ?? ''}
                  onChange={(e) =>
                    update({
                      score: e.target.value && e.target.validity.valid ? e.target.valueAsNumber : undefined,
                    })
                  }
                />
              </label>
            </div>
          )}
          <label>
            失分原因与订正
            <textarea
              className="writer brief"
              value={a.comment ?? ''}
              onChange={(e) => update({ comment: e.target.value })}
            />
          </label>
          <button
            className="plain text-link"
            onClick={() =>
              navigator.clipboard
                .writeText(copy(q, a))
                .then(() => report('已复制，可自行粘贴到 ChatGPT。'))
                .catch(() => report('请使用导出功能。'))
            }
          >
            复制题目、回答与参考要点
          </button>{' '}
          {msg}
        </>
      )}
      {!update && (
        <p>
          {a.ratings?.join(' · ')} {a.comment}
        </p>
      )}
    </>
  );
}
function breakdown(p: Paper) {
  const groups = new Map<string, { earned: number; max: number; ids: Set<string> }>();
  p.questions.forEach((q, i) => {
    const v = grade(q, p.answers[i]);
    if (v === undefined) return;
    for (const key of new Set([
      eras.find((e) => e.id === q.era)?.titleZh ?? q.era,
      'Ch. ' + q.chapter,
      q.kind,
      q.category,
      ...q.ids.map((id) => node(id)?.title ?? id),
    ])) {
      const r = groups.get(key) ?? { earned: 0, max: 0, ids: new Set<string>() };
      r.earned += v;
      r.max += q.max;
      q.ids.forEach((id) => r.ids.add(id));
      groups.set(key, r);
    }
  });
  return [...groups].sort((a, b) => a[1].earned / a[1].max - b[1].earned / b[1].max);
}
function Review({
  p,
  update,
  finish,
}: {
  p: Paper;
  update?: (i: number, patch: Partial<Response>) => void;
  finish?: () => void;
}) {
  const { max, earned, pending, graded } = totals(p);
  const [missed, filter] = useState(false);
  const name = 'odyssey-' + p.id.slice(0, 8);
  return (
    <>
      <section className="od-panel">
        <p className="eyebrow">
          {title(p)} · {p.catalog}
        </p>
        <h2>
          {p.final ? '最终确认' : '已判分'} · {earned} / {graded}
        </h2>
        <p>
          待评价 {pending} 项 · 有效满分 {max} · 已填写 {p.answers.filter((a) => a.text.trim()).length} /{' '}
          {p.questions.length} · 跳过 {p.answers.filter((a) => a.skip).length}
        </p>
        <small>
          确认后，作答文本和订正随本账号学习记录保存。开放题只采用手动评分。确认后按得分率更新复习状态，低于
          65% 进入错题与待巩固。
        </small>
        <div className="controls">
          {finish && (
            <button className="button" disabled={!!pending} onClick={finish}>
              确认并记录成绩
            </button>
          )}
          <button className="plain text-link" onClick={() => download(name, reportText(p))}>
            导出 Markdown
          </button>
          <button className="plain text-link" onClick={() => download(name, p)}>
            JSON
          </button>
          <button className="plain text-link" onClick={() => download(name + '-review', reportText(p, true))}>
            错题报告
          </button>
          <button
            className="plain text-link"
            onClick={() =>
              download(name + '-review', {
                id: p.id,
                catalog: p.catalog,
                missed: p.questions.flatMap((q, i) =>
                  (grade(q, p.answers[i]) ?? q.max) < q.max ? [{ question: q, response: p.answers[i] }] : [],
                ),
              })
            }
          >
            错题 JSON
          </button>
        </div>
        <details>
          <summary>薄弱时期、章节、题型与知识点</summary>
          {breakdown(p).map(([k, r]) => (
            <p key={k}>
              {k} · {r.earned} / {r.max}{' '}
              {r.earned < r.max && (
                <Link className="text-link" to={'/training/memory?node=' + [...r.ids][0]}>
                  回忆训练 →
                </Link>
              )}
            </p>
          ))}
        </details>
        <div className="controls">
          <label>
            <input type="checkbox" checked={missed} onChange={() => filter(!missed)} />
            只看失分项
          </label>
          <Link className="text-link" to="/labs/mock?review=1">
            高风险快速复习 →
          </Link>
          <Link className="text-link" to="/daily">
            Daily Study →
          </Link>
        </div>
      </section>
      {p.questions.map((q, i) => {
        const a = p.answers[i];
        if (missed && (grade(q, a) ?? q.max) >= q.max) return null;
        return (
          <section className="od-panel" key={q.id}>
            <h3>
              {i + 1} · {q.prompt}
            </h3>
            <AnswerReview q={q} a={a} update={update && ((patch) => update(i, patch))} />
            {p.final && grade(q, a) !== undefined && grade(q, a)! < q.max && (
              <Link className="text-link" to={'/labs/' + p.mode + '?retry=' + encodeURIComponent(q.id)}>
                重练 →
              </Link>
            )}
          </section>
        );
      })}
    </>
  );
}
function Taking({ p, save, exit }: { p: Paper; save: (next: Paper) => void; exit: () => void }) {
  const [now, tick] = useState(Date.now);
  const [failed, fail] = useState(false);
  const q = p.questions[p.index],
    a = p.answers[p.index];
  const left = Math.max(0, p.until - (p.paused ?? now));
  const latest = useRef(p);
  latest.current = p;
  const last = useRef(now);
  function change(patch: Partial<Paper>, answer?: Partial<Response>) {
    const old = latest.current;
    if (old.ended) return;
    const time = Date.now();
    if(!old.paused && time>=old.until){
      patch={ended:old.until};
      answer=undefined;
    }
    const answers = [...old.answers];
    const current = answers[old.index];
    answers[old.index] = {
      ...current,
      elapsed: current.elapsed + (old.paused ? 0 : Math.max(0, Math.min(time,old.until) - last.current)),
      ...answer,
    };
    last.current = time;
    const next = { ...old, ...patch, answers };
    latest.current = next;
    save(next);
  }
  useEffect(() => {
    const timer = setInterval(() => {
      const time = Date.now();
      tick(time);
      const current = latest.current;
      if (!current.paused && time >= current.until) change({ ended: time });
    }, 500);
    return () => clearInterval(timer);
  }, []);
  function move(index: number, skip = false) {
    if (index < 0 || index >= p.questions.length) return;
    fail(false);
    change({ index }, skip ? { skip: true } : undefined);
  }
  function submit(skip = false) {
    if (confirm('交卷后无法修改原答案，确定提交？'))
      change({ ended: Date.now() }, skip ? { skip: true } : undefined);
  }
  const locked = !!a.reveal || !!a.skip;
  const essay = p.mode === 'essay' || q.kind === 'Essay';
  return (
    <section className="od-panel">
      <div className="lab-top">
        <span className="eyebrow">
          {q.kind} · {p.index + 1} / {p.questions.length} · {q.max} 分
        </span>
        <b className="clock">{fmt(left)}</b>
        {p.rules.pause && (
          <button
            className="plain"
            onClick={() =>
              p.paused
                ? change({ paused: undefined, until: p.until + Date.now() - p.paused })
                : change({ paused: Date.now() })
            }
          >
            {p.paused ? '继续作答' : '暂停'}
          </button>
        )}
      </div>
      <progress
        className="completion"
        value={p.answers.filter((a) => a.text.trim() || a.skip).length}
        max={p.questions.length}
      />
      {p.paused ? (
        <p>计时已暂停。重新播放会占用一次播放机会。</p>
      ) : (
        <>
          <h2>{q.prompt}</h2>
          {q.kind === 'Score' && (
            <p>{q.category === 'Score Clues' ? 'Score Clues · 文字线索，无谱面' : 'Score · 谱例'}</p>
          )}
          {q.asset && (
            <ScoreView key={q.id} url={import.meta.env.BASE_URL + q.asset} pdf={q.asset.endsWith('.pdf')} />
          )}
          {!locked &&
            q.audio.map((clip, i) => (
              <div key={q.id + clip.clip}>
                {q.audio.length > 1 && <b>{i ? 'B' : 'A'}</b>}
                <Player
                  clip={clip}
                  limit={p.rules.plays}
                  used={a.plays[i] ?? 0}
                  played={() => {
                    const plays = [...latest.current.answers[p.index].plays];
                    while (plays.length <= i) plays.push(0);
                    plays[i]++;
                    if (latest.current.index === p.index) change({}, { plays });
                  }}
                  failed={() => fail(true)}
                />
              </div>
            ))}
          {p.practice && !locked && (
            <>
              {q.hints.slice(0, a.hints).map((h) => (
                <p key={h}>{h}</p>
              ))}
              {a.hints < q.hints.length && (
                <button className="plain text-link" onClick={() => change({}, { hints: a.hints + 1 })}>
                  揭示下一条线索
                </button>
              )}
              {essay && (
                <details open={p.plan || undefined}>
                  <summary>写作框架</summary>
                  <p>
                    Thesis · 明确论点 → Argument · 比较维度 → Evidence · 作品和技术细节 → Counterpoint ·
                    反例与局限 → Conclusion · 回应问题
                  </p>
                </details>
              )}
            </>
          )}
          <textarea
            aria-label="独立作答"
            className={'writer ' + (essay ? 'long' : '')}
            placeholder={p.plan ? '写下论点和证据提纲…' : '独立作答 · 中文或 English'}
            readOnly={locked}
            value={a.text}
            onChange={(e) => change({}, { text: e.target.value })}
          />
          <small>{words(a.text)} 字 / 词 · 自动保存到本机</small>
          {essay && (
            <button className="plain text-link" onClick={() => download('essay', q.prompt + '\n\n' + a.text)}>
              导出草稿
            </button>
          )}
          {a.reveal && <AnswerReview q={q} a={a} update={(patch) => change({}, patch)} />}
          {a.skip && <p>此题已跳过，不计分。</p>}
          <div className="controls">
            {p.rules.back && p.index > 0 && (
              <button className="plain" onClick={() => move(p.index - 1)}>
                上一题
              </button>
            )}
            {p.practice && !locked && (
              <button className="button button-outline" onClick={() => change({}, { reveal: true })}>
                揭晓并锁定本题
              </button>
            )}
            {!locked && q.audio.length > 0 && (
              <button
                className="plain"
                onClick={() => (p.index + 1 < p.questions.length ? move(p.index + 1, true) : submit(true))}
              >
                {failed ? '录音失败 · ' : ''}跳过不计分
              </button>
            )}
            {p.index + 1 < p.questions.length && (
              <button className="button" onClick={() => move(p.index + 1)}>
                下一题 →
              </button>
            )}
            <button className="button" onClick={() => submit()}>
              交卷
            </button>
          </div>
          {p.rules.back && (
            <div className="controls">
              {p.questions.map((q, i) => (
                <button
                  className="plain"
                  aria-current={i === p.index ? 'step' : undefined}
                  key={q.id}
                  onClick={() => move(i)}
                >
                  {i + 1}
                  {p.answers[i].text ? ' ✓' : ''}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      <button className="plain" onClick={exit}>
        放弃本轮
      </button>
    </section>
  );
}
function Lab({ mode }: { mode: Mode }) {
  useTitle(titles[mode]);
  const { user } = useAccount();
  const { saveReport, reports } = useStudy();
  const key = 'odyssey-run:1:' + (user?.id ?? 'guest') + ':' + mode;
  const [paper, set] = useState(() => {
    try {
      return decode(localStorage.getItem(key) ?? '');
    } catch {
      return undefined;
    }
  });
  const [error, warn] = useState(false);
  const [review, view] = useState<Paper>();
  useEffect(()=>{
    if(paper && reports[paper.id]){
      localStorage.removeItem(key);
      view(decode(reports[paper.id]));
      set(undefined);
    }
  },[key,paper,reports]);
  function save(p: Paper) {
    try {
      localStorage.setItem(key, JSON.stringify(p));
      warn(false);
    } catch {
      warn(true);
    }
    set(p);
  }
  function exit() {
    if (!confirm('放弃当前作答和本机草稿？')) return;
    localStorage.removeItem(key);
    set(undefined);
  }
  function final(p: Paper) {
    if (pending(p) || p.final || reports[p.id]) return;
    const completed = { ...p, final: Date.now() };
    saveReport(p.id, JSON.stringify(completed), attempts(completed));
    localStorage.removeItem(key);
    set(undefined);
    view(completed);
  }
  const history = Object.values(reports)
    .map(decode)
    .filter((p): p is Paper => !!p && p.mode === mode)
    .sort((a, b) => b.started - a.started);
  const descriptions = {
    mock: '自定义训练 · 考试模式交卷前隐藏参考答案。题型、时限与分值可自行调整。',
    score: '从记谱和声部关系推导作品特征。公开题库为文字线索，也可在本机打开私有谱例。',
    essay: '先组织自己的论证，再核对教材出处、证据和表达。评分由自己或教师完成。',
    listening: '听一段，写下判断和证据。录音按需加载，无法播放时可跳过。',
  };
  return (
    <div className="container simple-page lab">
      <Link to="/training" className="back-link">
        ← Training Arena
      </Link>
      <PageIntro label="Music Odyssey · Practice" title={titles[mode]} description={descriptions[mode]} />
      {error && <p role="alert">本机保存失败，请勿刷新。</p>}
      {review ? (
        <>
          <button className="button" onClick={() => view(undefined)}>
            返回训练
          </button>
          <Review p={review} />
        </>
      ) : paper ? (
        paper.ended ? (
          <>
            <Review
              p={paper}
              update={(i, patch) =>
                save({ ...paper, answers: paper.answers.map((a, j) => (i === j ? { ...a, ...patch } : a)) })
              }
              finish={() => final(paper)}
            />
            <button className="plain" onClick={exit}>
              放弃本轮
            </button>
          </>
        ) : (
          <Taking p={paper} save={save} exit={exit} />
        )
      ) : (
        <>
          <Plan mode={mode} start={save} />
          <section className="od-panel">
            <h2>History · 历次练习</h2>
            {!history.length && <p>确认分数后显示记录和得分率变化。</p>}
            {history.map((p) => {
              const t = totals(p);
              return (
                <button className="history-row plain" key={p.id} onClick={() => view(p)}>
                  <span>
                    {title(p)} · {p.answers.filter((a) => a.text.trim()).length}/{p.questions.length} 题
                  </span>
                  <progress max={t.max || 1} value={t.earned} />
                  <span>
                    {t.earned} / {t.max} ↗
                  </span>
                </button>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
function pending(p: Paper) {
  return totals(p).pending > 0;
}
export function Labs() {
  const { lab } = useParams();
  const { search } = useLocation();
  return lab && Object.hasOwn(titles, lab) ? <Lab mode={lab as Mode} key={lab+search} /> : <NotFound />;
}
