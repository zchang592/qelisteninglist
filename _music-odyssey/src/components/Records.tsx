import { useState } from 'react';
import { Link } from 'react-router-dom';
import { chapters, demonstration, eras, knowledge, node } from '../data';
import { mastery, ordered, passed, progressKey, rank, risk, tasks } from '../lib/practice';
import { parseBackup, useStudy } from '../lib/study';
import { listening } from '../lib/listening';
import { ExternalLink } from './Elements';
import { Session, timelineRounds, type Exercise } from './Practice';

export function Daily() {
  const {stats,minutes:goal} = useStudy();
  const [minutes,setMinutes] = useState(goal);
  const [queue,setQueue] = useState<Exercise[]>();
  function plan() {
    const cards = ordered(tasks.filter(q=>!q.clues),stats.items);
    const due = cards.filter(q => rank(stats.items.get(progressKey(node(q.ids[0])).split('/')[0]+'/'+q.id)) < 2);
    const weak = cards.filter(q => q.ids.some(id => rank(stats.nodes.get(progressKey(node(id)))) < 2));
    const list = [...new Set([...due, ...weak, ...cards])];
    const timeline = timelineRounds(knowledge,'event',3);
    const session: Exercise[] = [];
    for (const task of list) {
      session.push({game:'memory',task});
      if (session.length%4===3 && timeline.length) session.push(timeline.pop()!);
      if (session.length>=minutes*2) break;
    }
    setQueue(session);
  }
  return <div className="practice-board">
    {queue ? <Session daily={minutes} initial={queue} onExit={()=>setQueue(undefined)}/> : <>
      <div className="controls">
        {[5,15,30].map(n=><button key={n} className={minutes===n?'button':'button button-outline'} onClick={()=>setMinutes(n)}>{n} 分钟</button>)}
        <label>自定分钟<input type="number" min="1" max="180" value={minutes || ''} onChange={e=>setMinutes(Number(e.target.value))}/></label>
      </div>
      <button disabled={!Number.isInteger(minutes) || minutes<1 || minutes>180} className="button" onClick={plan}>开始今日学习</button>
    </>}
    <p>听辨可单独练习，外站作答不计入本轮。</p>
    <ExternalLink className="text-link" href={listening.challenge.href}>Blind Listening Quiz</ExternalLink>
  </div>;
}
function Backup() {
  const {restore,exportStudy} = useStudy();
  const [incoming,setIncoming] = useState<ReturnType<typeof parseBackup>>();
  const [message,setMessage] = useState('');
  function apply(merge: boolean) {
    if (!incoming || (!merge && !confirm('替换会覆盖当前学习记录，登录后还会同步替换云端记录。确定继续？'))) return;
    try {
      restore(incoming,merge);
      setMessage('记录已恢复');
      setIncoming(undefined);
    } catch { setMessage('本机存储失败，原记录仍在。'); }
  }
  return <section>
    <h2>Study backup</h2>
    <div className="controls">
      <button className="button" onClick={exportStudy}>导出记录</button>
      <label>恢复 JSON<input type="file" accept=".json" onChange={async e=>{
        const file=e.target.files?.[0];
        setIncoming(undefined);
        if (!file) return;
        try {
          const data=parseBackup(await file.text());
          setIncoming(data);
          setMessage('已校验 · '+data.history.length+' 次作答，'+data.bookmarkedIds.length+' 个收藏');
        } catch { setMessage('文件格式或记录版本不正确。'); }
      }}/></label>
    </div>
    <p role="status">{message}</p>
    {incoming && <div className="controls">
      <button className="button" onClick={()=>apply(true)}>合并并去重</button>
      <button className="button button-outline" onClick={()=>apply(false)}>替换全部</button>
    </div>}
  </section>;
}
export function StudyStats() {
  const {stats,history,viewed} = useStudy();
  const [demo,setDemo] = useState(!knowledge.some(n=>!demonstration(n)));
  const records = history.filter(a=>a.demo===demo);
  const pool = knowledge.filter(n=>demonstration(n)===demo);
  const score = (n: typeof pool[number]) => stats.nodes.get(progressKey(n));
  const trained = pool.filter(score).sort((a,b)=>score(a)!.due-score(b)!.due);
  const summary = (entries: typeof pool) => entries.length
    ? '已学 '+entries.filter(score).length+' / '+entries.length+' · 掌握 '+entries.filter(n=>mastery(score(n))==='已掌握').length
    : '暂无知识';
  const errors = [...stats.items].filter(([k,r])=>k.startsWith(demo?'demo/':'study/') && !passed(r.grade));
  return <div className="records">
    <section>
      <div className="controls">
        <h2>Learning record</h2>
        <select aria-label="统计范围" value={String(demo)} onChange={e=>setDemo(e.target.value==='true')}>
          <option value="false">正式知识</option><option value="true">演示 / 本机预览</option>
        </select>
      </div>
      <p>{summary(pool)} · 作答 {records.length} 次 · {records.reduce((s,a)=>s+a.seconds,0)} 秒</p>
      <p>正确率 {records.length ? Math.round(records.filter(a=>passed(a.grade)).length*100/records.length)+'%' : '—'} · 到期知识 {trained.filter(n=>score(n)!.due<=Date.now()).length} · 错题与待巩固 {errors.length}</p>
      <small>Good / Easy 计为正确。连续三次正确且复习未到期计为掌握。Again 或到期为高风险。时长从出题计至作答，含停留时间。</small>
      <div className="controls"><Link className="button" to="/daily">到期复习</Link><Link className="text-link" to="/training/memory?review=1">薄弱知识优先 →</Link></div>
      {eras.map(era=><details key={era.id}>
        <summary>{era.shortTitle} · {summary(pool.filter(n=>n.eraIds.includes(era.id)))}</summary>
        {chapters.filter(c=>c.eraId===era.id).map(c=><p key={c.id}><Link to={'/chapters/'+c.id}>
          Ch. {c.id} · {viewed.includes(c.id)?'已浏览':'未浏览'} · {summary(pool.filter(n=>n.chapterIds.includes(c.id)))} ↗
        </Link></p>)}
      </details>)}
    </section>
    <section><h2>Review queue</h2>
      {!trained.length && <p>完成练习后，这里会显示风险和复习时间。</p>}
      {trained.map(n=>{
        const state=score(n)!;
        return <p key={n.id}><Link to={'/training/memory?node='+n.id}>{n.title} ↗</Link> · {mastery(state)} · {risk(state)} · 连对 {state.streak} · 遗忘 {state.lapses}
          <br/><small>上次 {new Date(state.at).toLocaleString()} · 下次 {new Date(state.due).toLocaleString()}</small></p>;
      })}
    </section>
    <section><h2>History · 错题与历史</h2>
      {!records.length && <p>暂无记录</p>}
      {[...records].reverse().map(a=><p key={a.id}>
        <small>{new Date(a.at).toLocaleString()} · {a.game} · {a.seconds} 秒</small><br/>
        {a.ids.map(id=>knowledge.find(n=>n.id===id)?.title ?? id).join(' / ')} · {a.grade} {a.game!=='memory' && ' · '+a.points+' 分'}
        {!passed(a.grade) && <Link className="text-link" to={a.item.startsWith('private/')?'/labs/score':(['memory','detective','timeline'].includes(a.game)?'/training/':'/labs/')+a.game+'?retry='+encodeURIComponent(a.item)}>重练 →</Link>}
      </p>)}
    </section>
    <Backup/>
  </div>;
}
