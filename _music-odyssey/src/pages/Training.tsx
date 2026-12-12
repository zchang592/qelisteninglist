import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ExternalLink, NotFound, PageIntro, useTitle } from '../components/Elements';
import { Icon, type IconName } from '../components/Icon';
import { chapters, eras, knowledge, demonstration } from '../data';
import { ordered, tasks, dates, progressKey, rank } from '../lib/practice';
import { Graph } from '../components/Graph';
import { Session, timelineRounds, type Exercise } from '../components/Practice';
import { useStudy } from '../lib/study';
import { artUrl } from '../lib/art';
import { listening } from '../lib/listening';

const labs=[
  ['listening','Blind Listening','从真实录音辨认作品、时期与作曲家，练习 A/B 对照。','headphones'],
  ['score','Score Identification','阅读私有谱例或练习教材中的记谱与技法线索。','book'],
  ['essay','Essay Lab','计时写作、对比论证、检查证据与自评订正。','cards'],
  ['mock','Practice Mock','自选题型、分值与时限，交卷后查看薄弱环节。','arena'],
] as const;
const modes = [
  { id: 'civilization', title: 'Music Civilization', description: '沿知识节点，探索音乐技法与写作传统的关联。', icon: 'network' },
  { id: 'timeline', title: 'Timeline Challenge', description: '调整作品的先后顺序，再对照年代。', icon: 'clock' },
  { id: 'detective', title: 'Music Detective', description: '逐步揭示线索，推理它指向的作品。', icon: 'search' },
  { id: 'memory', title: 'Memory Cards', description: '先试着解释术语，再翻面核对。', icon: 'cards' },
  { id: 'listening', title: 'Listening Challenge', description: '使用原有 QE 盲听测试练习听辨。', icon: 'headphones' },
] as const satisfies readonly { id: string; title: string; description: string; icon: IconName }[];

type Mode = typeof modes[number];

function Constellation() {
  return <svg className="constellation" viewBox="0 0 510 320" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth=".7" opacity=".32">
      <path d="M23 47h464M23 102h464M23 158h464M23 214h464M23 270h464M71 15v290m73-290v290m74-290v290m74-290v290m74-290v290m73-290v290"/>
      <circle cx="255" cy="158" r="122"/><circle cx="255" cy="158" r="102"/><circle cx="255" cy="158" r="74"/>
      <path d="m72 215 74-112 110 55 111-82 71 139M146 103l110 132 111-159M72 215l184 20 182-20"/>
    </g>
    <g stroke="currentColor" strokeWidth="1.3">
      <path d="m72 215 74-112 110 55 111-82M256 158v77l182-20"/>
      <circle cx="72" cy="215" r="8" fill="#263730"/><circle cx="146" cy="103" r="10" fill="#263730"/>
      <circle cx="367" cy="76" r="10" fill="#263730"/><circle cx="438" cy="215" r="8" fill="#263730"/>
      <circle cx="256" cy="235" r="8" fill="#263730"/>
      <circle cx="256" cy="158" r="19" fill="#263730"/><circle cx="256" cy="158" r="12" fill="currentColor"/>
    </g>
    <path d="M255 25v22m-11-11h22m143 211v18m-9-9h18M99 50v14m-7-7h14" stroke="currentColor" opacity=".8"/>
  </svg>;
}

export function Training() {
  useTitle('Training Arena');
  return <>
    <section className="arena-mast">
      <div className="container arena-mast-inner">
        <PageIntro label="游戏训练中心" title="Training Arena" description="用时间、线索和听觉重新梳理学过的音乐史。"/>
        <Constellation/>
      </div>
    </section>
    <div className="container arena-grid">
        {labs.map(([id,title,description,icon])=><Link key={id} to={'/labs/'+id} className="arena-entry">
          <span className="arena-icon"><Icon name={icon} size={29}/></span>
          <h2>{title}</h2><p>{description}</p>
          <span className="card-arrow"><Icon name="right" size={20}/></span>
        </Link>)}
      {modes.map((mode) => <Link to={'/training/' + mode.id} key={mode.id} className={'arena-entry mode-' + mode.id}>
        <span className="arena-icon"><Icon name={mode.icon} size={29}/></span>
        <h2 lang="en">{mode.title}</h2>
        <p>{mode.description}</p>
        <span className="card-arrow"><Icon name="right" size={20}/></span>
      </Link>)}
    </div>
  </>;
}

function TrainingRoom({ mode }: { mode: Mode }) {
  useTitle(mode.title);
  const listeningMode = mode.id === 'listening';
  return <div className={'container practice-page mode-' + mode.id}>
    <Link to="/training" className="back-link"><Icon name="left" size={17}/>Training Arena</Link>
    <PageIntro label={listeningMode ? 'QE 盲听测试' : '主动回忆'} title={mode.title} description={mode.description}/>
    {!listeningMode ? <TrainingSetup key={location.hash} mode={mode}/> : <div className="practice-board practice-listening">
      <div>
        <h2 lang="en">Blind Listening Quiz</h2>
        <p>打开 QE Listening List，选择练习范围并开始盲听。</p>
        <ExternalLink href={listening.challenge.href}>Start Blind Listening</ExternalLink>
      </div>
      <img src={artUrl('seventeenth-century')} alt="烛光下的弦乐演奏" width={512} height={512}/>
    </div>}
  </div>;
}

export function TrainingMode() {
  const { modeId } = useParams();
  const mode = modes.find((entry) => entry.id === modeId);
  return mode ? <TrainingRoom key={mode.id} mode={mode}/> : <NotFound/>;
}

function TrainingSetup({ mode }: { mode: Mode }) {
  const [params] = useSearchParams();
  const retry = params.get('retry');
  const target = params.get('node');
  const [era,setEra] = useState(params.get('era') ?? '');
  const [chapter,setChapter] = useState(params.get('chapter') ?? '');
  const [level,setLevel] = useState('');
  const [kind,setKind] = useState('composition');
  const [count,setCount] = useState(5);
  const [session,setSession] = useState<Exercise[]>();
  const [empty,setEmpty] = useState(false);
  const {stats} = useStudy();
  const graph = mode.id === 'civilization';
  const pool = knowledge.filter(n => (!era || n.eraIds.includes(era)) &&
    (!chapter || n.chapterIds.includes(Number(chapter))) && (!level || mode.id!=='timeline' || n.difficulty===Number(level)));
  function start() {
    const queue: Exercise[] = [];
    const game = mode.id;
    if (game==='timeline') queue.push(...timelineRounds(pool,kind,count));
    if (game==='memory' || game==='detective') {
      const candidates = tasks.filter(q => (!target || q.ids.includes(target)) &&
        (!level || q.difficulty===Number(level)) && (game==='detective' ? !!q.clues : !q.clues) &&
        q.ids.some(id => pool.some(n => n.id===id)));
      const byRisk = ordered(candidates,stats.items);
      if (params.has('review')) {
        byRisk.sort((a,b) => {
          const score = (id: string) => rank(stats.nodes.get(progressKey(knowledge.find(n=>n.id===id)!)));
          return Math.min(...a.ids.map(score))-Math.min(...b.ids.map(score));
        });
      }
      queue.push(...byRisk.slice(0,count).map(task => ({ game,task })));
    }
    if (retry) {
      queue.length=0;
      if (game==='timeline') {
        const [kind,...ids]=retry.split('/');
        const items=knowledge.filter(n=>ids.includes(n.id));
        queue.push(...timelineRounds(items,kind,1));
      } else if (game==='memory' || game==='detective') {
        const task=tasks.find(q=>q.id===retry);
        if (task) queue.push({game,task});
      }
    }
    setEmpty(!queue.length);
    if (queue.length) setSession(queue);
  }
  return <div className="practice-board">
    {session ? <Session initial={session} onExit={() => setSession(undefined)}/> : <>
      {pool.some(demonstration) && <p className="notice">演示与本机预览单独统计，练习记录仅存本机。</p>}
      {retry && <p>重练上次题目 · <Link className="text-link" to={'/training/'+mode.id}>切换到自由练习</Link></p>}
      {target && !graph && <p>专项训练 · {knowledge.find(n=>n.id===target)?.title}
        <Link className="text-link" to={'/training/'+mode.id}>全部知识</Link></p>}
      {!retry && <div className="controls">
        <label>时期<select value={era} onChange={e=>{ setEra(e.target.value); setChapter(''); }}>
          <option value="">全部时期</option>
          {eras.map(n=><option key={n.id} value={n.id}>{n.shortTitle}</option>)}
        </select></label>
        <label>章节<select value={chapter} onChange={e=>setChapter(e.target.value)}>
          <option value="">全部章节</option>
          {chapters.filter(n=>!era || n.eraId===era).map(n=><option key={n.id} value={n.id}>{n.id} · {n.title}</option>)}
        </select></label>
        {!graph && <>
          <label>难度<select value={level} onChange={e=>setLevel(e.target.value)}>
            <option value="">全部难度</option><option value="1">基础</option><option value="2">进阶</option><option value="3">挑战</option>
          </select></label>
          <label>最多题量<select value={count} onChange={e=>setCount(Number(e.target.value))}>
            {[1,3,5,10,20].map(n=><option key={n}>{n}</option>)}
          </select></label>
        </>}
        {mode.id==='timeline' && <label>题型<select value={kind} onChange={e=>setKind(e.target.value)}>
          {Object.entries(dates).filter(([id])=>id!=='death').map(([id,title])=><option key={id} value={id}>{title}排序</option>)}
          <option value="era">时期归属</option><option value="place">放置历史事件</option>
        </select></label>}
      </div>}
      {graph ? <Graph pool={pool} eras={eras} initial={target ?? ''}/> : <button className="button" onClick={start}>开始练习 →</button>}
      {empty && <p role="status">此范围内没有足够的可用资料，请更换筛选条件。</p>}
    </>}
  </div>;
}
