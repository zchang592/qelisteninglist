import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { chapterPath, demonstration, eras, node } from '../data';
import type { Knowledge } from '../data/model';
import { dates, exact, grades, labels, matches, passed, shuffle, type Attempt, type Grade, type Task } from '../lib/practice';
import { useStudy } from '../lib/study';
import { Sources } from './Sources';

export type Exercise = { game: 'memory'|'detective'; task: Task } |
  { game: 'timeline'; kind: string; items: Knowledge[] };

export function exerciseId(ex: Exercise) {
  return ex.game === 'timeline' ? ex.kind+'/'+ex.items.map(n => n.id).sort().join('/') : ex.task.id;
}
export function exerciseNodes(ex: Exercise) {
  return ex.game === 'timeline' ? ex.items : ex.task.ids.map(node);
}
export function timelineRounds(pool: Knowledge[], kind: string, count: number) {
  const entries = shuffle(pool.filter(n => kind === 'era' ? n.eraIds.length === 1 :
    exact(n)?.kind === (kind === 'place' ? 'event' : kind)));
  const rounds: Exercise[] = [];
  const single = kind === 'era' || kind === 'place';
  const width = single ? 1 : entries.length >= 6 ? 3 : 2;
  for (let i=0; i<entries.length && rounds.length<count; i+=width) {
    const items = entries.slice(i,i+width);
    if (!single && items.length < 2) break;
    rounds.push({ game:'timeline', kind, items });
  }
  return rounds;
}
type Finish = (grade: Grade, points: number) => void;
function Recall({ task, detective, finish, answered }: {
  task: Task; detective: boolean; finish: Finish; answered: boolean;
}) {
  const [answer,setAnswer] = useState('');
  const [open,setOpen] = useState(false);
  const [used,setUsed] = useState(1);
  const clues = task.clues ?? [];
  const earned = Math.round(100*(clues.length-used+1)/Math.max(1,clues.length));
  const objective = detective && (task.id.startsWith('identify/') || task.aliases !== undefined);
  return <>
    <h2>{task.prompt}</h2>
    {detective && <ol className="clue-list">{clues.slice(0,used).map((clue,i) =>
      <li key={i}>线索 {i+1} · {clue}</li>)}</ol>}
    <form onSubmit={event => {
      event.preventDefault();
      if (open) return;
      setOpen(true);
      if (objective) {
        const correct = matches(answer,[task.answer,...task.aliases ?? []]);
        finish(correct ? 'Good' : 'Again',correct ? earned : 0);
      }
    }}>
      <input className="recall-input" aria-label="我的回答" placeholder={detective ? '输入答案' : '先回忆，也可以写下答案'} value={answer}
        required={detective} disabled={open} onChange={e => setAnswer(e.target.value)}/>
      {!open && <div className="controls">
        <button className="button">{detective ? '提交答案' : '翻看答案'}</button>
        {detective && used < clues.length && <button type="button" className="button button-outline"
          onClick={() => setUsed(used+1)}>下一条线索 · 当前 {earned} 分</button>}
      </div>}
    </form>
    {open && <div className="practice-result">
      <h2>{task.answer}</h2><p>{task.explanation}</p>
      <Sources refs={task.refs}/>
      {!answered && !objective && <>
        <p>对照参考要点，自评回忆情况</p>
        <div className="controls">{grades.map(g => <button key={g} className="button button-outline"
          onClick={() => finish(g,passed(g) && detective ? earned : 0)}>{g} · {labels[g]}</button>)}</div>
      </>}
    </div>}
  </>;
}
function Chronology({ exercise, finish, answered }: {
  exercise: Extract<Exercise,{ game:'timeline' }>; finish: Finish; answered: boolean;
}) {
  const {items,kind} = exercise;
  const [order,setOrder] = useState(items);
  const [choice,setChoice] = useState('');
  const year = (n: Knowledge) => exact(n)!.year;
  const correct = kind === 'era' ? items : [...items].sort((a,b) => year(a)-year(b));
  const single = kind === 'era' || kind === 'place';
  const event = items[0];
  const start = kind === 'place' ? Math.floor(year(event)/100)*100 : 0;
  function move(a: number,b: number) {
    if (answered || b < 0 || b >= order.length) return;
    const next = [...order];
    next.splice(b,0,...next.splice(a,1));
    setOrder(next);
  }
  return <>
    {single ? <>
      <h2>{event.title}</h2>
      {kind === 'era' ? <label>按教材章节选择所属时期
        <select value={choice} disabled={answered} onChange={e => setChoice(e.target.value)}>
          <option value="">选择时期</option>
          {eras.map(era => <option value={era.id} key={era.id}>{era.title}</option>)}
        </select>
      </label> : <label>将事件放在时间轴上 · {choice || '选择年份'}
        <input type="range" min={start-50} max={start+150} value={choice || start} disabled={answered}
          onChange={e => setChoice(e.target.value)}/>
        <input type="number" placeholder="或输入年份" value={choice} disabled={answered} onChange={e => setChoice(e.target.value)}/>
      </label>}
    </> : <>
      <p className="practice-instruction">按{dates[kind as keyof typeof dates]}年份从早到晚排列，同年顺序不限。拖动左侧手柄或用箭头移动。</p>
      <ol className="reorder-list">{order.map((n,i) => <li key={n.id} data-row={i}>
        <span className="grab" onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerUp={e => {
            const row = document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-row]');
            if (row) move(i,Number(row.dataset.row));
          }}>⠿</span>
        <span>{n.title}</span>
        <div>{[-1,1].map(step => <button key={step} aria-label={(step<0?'上移':'下移')+n.title}
          className="icon-button" disabled={answered || !order[i+step]} onClick={() => move(i,i+step)}>{step<0?'↑':'↓'}</button>)}</div>
      </li>)}</ol>
    </>}
    {!answered ? <button className="button" disabled={single && !choice} onClick={() => {
      const ok = kind === 'era' ? choice === event.eraIds[0] : kind === 'place' ? Number(choice) === year(event)
        : order.every((n,i) => year(n) === year(correct[i]));
      finish(ok ? 'Good' : 'Again', ok ? 100 : 0);
    }}>提交</button> : <div className="practice-result">
      {correct.map(n => <section key={n.id}>
        <b>{kind === 'era' ? eras.find(e => e.id===n.eraIds[0])?.title : year(n)} · {n.title}</b>
        <p>{n.note}</p><Sources refs={n.refs}/>
      </section>)}
    </div>}
  </>;
}

export function Session({ initial, daily, onExit }: { initial: Exercise[]; daily?: number; onExit: () => void }) {
  const {log} = useStudy();
  const [session] = useState(() => crypto.randomUUID());
  const [queue,setQueue] = useState(initial);
  const [index,setIndex] = useState(0);
  const [results,setResults] = useState<Attempt[]>([]);
  const [start,setStart] = useState(Date.now);
  const recorded = useRef(-1);
  const elapsed = results.reduce((sum,a) => sum+a.seconds,0);
  const ex = queue[index];
  if (!ex) return <section aria-live="polite">
    <h2>{daily ? '今日学习小结' : '本轮小结'}</h2>
    <p>实际作答 {results.length} 次 · 掌握自评或答对 {results.filter(a => passed(a.grade)).length} 次 · {elapsed} 秒</p>
    <p>{results.some(a => !passed(a.grade)) ? '建议优先回顾错题和部分掌握的内容。' : '在学习记录中查看下一次复习时间。'}</p>
    <div className="controls"><button className="button" onClick={onExit}>重新选择</button>
      <Link to="/progress" className="text-link">查看记录 →</Link></div>
  </section>;
  const result = results[index];
  const nodes = exerciseNodes(ex);
  const demo = nodes.some(demonstration);
  function finish(grade: Grade,points: number) {
    if (recorded.current === index) return;
    recorded.current=index;
    const at=Date.now();
    const attempt: Attempt = {
      id: crypto.randomUUID(), item: exerciseId(ex), ids: nodes.map(n=>n.id), grade, points, at,
      seconds: Math.min(86400,Math.max(0,Math.round((at-start)/1000))), demo, game: ex.game, daily: daily ? session : undefined,
    };
    log(attempt);
    setResults([...results,attempt]);
    if (grade==='Again' && ex.game==='memory' && !results.some(a => a.item===attempt.item)) {
      const next=[...queue];
      next.splice(index+3,0,ex);
      setQueue(next);
    }
  }
  return <section key={index} className="round">
    <p className="eyebrow">{demo ? '演示 / 本机预览' : '学习练习'} · {index+1} / {queue.length} {daily && ' · 目标 '+daily+' 分钟'}</p>
    {ex.game==='timeline' ? <Chronology exercise={ex} finish={finish} answered={!!result}/>
      : <Recall task={ex.task} detective={ex.game==='detective'} finish={finish} answered={!!result}/>}
    {result && <>
      <p role="status">{result.grade} · {labels[result.grade]} {ex.game!=='memory' && ' · '+result.points+' 分'}</p>
      <div className="controls">
        <button className="button" onClick={() => {
          setIndex(daily && elapsed>=daily*60 ? queue.length : index+1);
          setStart(Date.now());
        }}>{index+1===queue.length || (daily && elapsed>=daily*60) ? '查看小结' : '下一题 →'}</button>
        {nodes.map(n => <Link key={n.id} className="text-link" to={chapterPath(n.chapterIds[0])}>{n.title} ↗</Link>)}
      </div>
    </>}
    <button className="plain" onClick={() => results.length ? setIndex(queue.length) : onExit()}>结束本轮</button>
  </section>;
}
