import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExternalLink, NotFound, PageIntro, useTitle } from '../components/Elements';
import { Icon, type IconName } from '../components/Icon';
import { chapterPath, composers, concepts, questions, relationships, works } from '../data';
import { artUrl } from '../lib/art';
import { listening } from '../lib/listening';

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
      {modes.map((mode) => <Link to={'/training/' + mode.id} key={mode.id} className={'arena-entry mode-' + mode.id}>
        <span className="arena-icon"><Icon name={mode.icon} size={29}/></span>
        <h2 lang="en">{mode.title}</h2>
        <p>{mode.description}</p>
        <span className="card-arrow"><Icon name="right" size={20}/></span>
      </Link>)}
    </div>
  </>;
}

function Civilization() {
  const ids = questions.civilization;
  const [selected, setSelected] = useState(ids[0]);
  const entry = concepts.find((concept) => concept.id === selected)!;
  const edges = relationships.filter((edge) =>
    ids.includes(edge.from) && ids.includes(edge.to) && (edge.from === selected || edge.to === selected));
  return <>
    <div className="civilization-tree" aria-label="音乐技法节点">
      {ids.map((id) => <button type="button" key={id} aria-pressed={id === selected}
        onClick={() => setSelected(id)}>
        <span><Icon name="network" size={23}/></span>
        {concepts.find((concept) => concept.id === id)?.title}
      </button>)}
    </div>
    <div className="practice-result" aria-live="polite">
      <h2 lang="en">{entry.title}</h2>
      <p>{entry.note}</p>
      {edges.map((edge) => <p key={edge.id}>{edge.note}</p>)}
      <Link to={chapterPath(entry.chapterIds[0])} className="text-link">View related chapter<Icon name="right" size={17}/></Link>
    </div>
  </>;
}

function TimelineChallenge() {
  const [items, setItems] = useState(questions.timeline.items);
  const [revealed, setRevealed] = useState(false);
  const byYear = [...questions.timeline.items].sort((a, b) => a.year - b.year);

  function move(index: number, step: number) {
    const next = [...items];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    setItems(next);
    setRevealed(false);
  }

  return <>
    <p className="practice-instruction">用上下箭头将作品按创作年代从早到晚排列。</p>
    <ol className="reorder-list">
      {items.map((item, index) => {
        const title = works.find((work) => work.id === item.workId)?.title;
        return <li key={item.workId}>
          <span className="eyebrow">{index + 1}</span><span lang="en">{title}</span>
          <div>
            <button type="button" className="icon-button" aria-label={'上移 ' + title} disabled={index === 0}
              onClick={() => move(index, -1)}><Icon name="up" size={18}/></button>
            <button type="button" className="icon-button" aria-label={'下移 ' + title} disabled={index === items.length - 1}
              onClick={() => move(index, 1)}><Icon name="down" size={18}/></button>
          </div>
        </li>;
      })}
    </ol>
    <button type="button" className="button button-outline" aria-expanded={revealed}
      onClick={() => setRevealed(!revealed)}>{revealed ? 'Hide timeline' : 'Reveal timeline'}</button>
    {revealed && <div className="practice-result" aria-live="polite">
      <h2 lang="en">Chronological order</h2>
      <ol className="answer-timeline">{byYear.map((item) => <li key={item.workId}>
        <b>{item.year}</b> {works.find((work) => work.id === item.workId)?.title}
      </li>)}</ol>
    </div>}
  </>;
}

function Detective() {
  const { clues, workId } = questions.detective;
  const [visible, setVisible] = useState(1);
  const [answerOpen, setAnswerOpen] = useState(false);
  const work = works.find((entry) => entry.id === workId)!;
  const composer = composers.find((entry) => entry.id === work.composerId);
  return <>
    <ol className="clue-list" aria-live="polite">
      {clues.slice(0, visible).map((clue, index) => <li key={clue}><span className="eyebrow">CLUE {index + 1}</span><p>{clue}</p></li>)}
    </ol>
    <div className="practice-actions">
      {visible < clues.length && <button type="button" className="button button-outline" onClick={() => setVisible(visible + 1)}>
        Next clue<Icon name="right" size={17}/>
      </button>}
      <button type="button" className="button" aria-expanded={answerOpen} onClick={() => setAnswerOpen(!answerOpen)}>
        {answerOpen ? 'Hide answer' : 'Reveal answer'}
      </button>
    </div>
    {answerOpen && <div className="practice-result" aria-live="polite">
      <h2 lang="en">{work.title}</h2>
      <p lang="en">{composer?.title} · {work.dates}</p>
      <Link to={chapterPath(work.chapterIds[0])} className="text-link">View related chapter<Icon name="right" size={17}/></Link>
    </div>}
  </>;
}

function MemoryCards() {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const cards = questions.cards.conceptIds;
  const entry = concepts.find((concept) => concept.id === cards[index])!;
  return <>
    <button type="button" className="memory-card" aria-pressed={flipped} onClick={() => setFlipped(!flipped)}>
      <span className="eyebrow" lang="en">{flipped ? 'DEFINITION' : 'TERM'} · {index + 1} / {cards.length}</span>
      <strong lang="en">{entry.title}</strong>
      {flipped && <span className="memory-definition">{entry.note}</span>}
      <span className="memory-instruction">{flipped ? 'Flip to term' : 'Flip to definition'} <Icon name="cards" size={18}/></span>
    </button>
    <div className="practice-actions">
      <button type="button" className="button button-outline" onClick={() => {
        setIndex((index + 1) % cards.length);
        setFlipped(false);
      }}>Next card<Icon name="right" size={17}/></button>
    </div>
  </>;
}

const previews = {
  civilization: Civilization,
  timeline: TimelineChallenge,
  detective: Detective,
  memory: MemoryCards,
};

function TrainingRoom({ mode }: { mode: Mode }) {
  useTitle(mode.title);
  const Preview = mode.id === 'listening' ? null : previews[mode.id];
  return <div className={'container practice-page mode-' + mode.id}>
    <Link to="/training" className="back-link"><Icon name="left" size={17}/>Training Arena</Link>
    <PageIntro label={Preview ? '练习示例' : 'QE 盲听测试'} title={mode.title} description={mode.description}/>
    {Preview ? <div className="practice-board"><Preview/></div> : <div className="practice-board practice-listening">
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
