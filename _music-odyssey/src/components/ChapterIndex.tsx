import { Link } from 'react-router-dom';
import { chapterNumber, chapterPath, type Chapter, type HistoricalEvent } from '../data';
import { Sources } from './Sources';
import { relatedAudio } from '../lib/labs';
import { useStudy } from '../lib/study';
import { node } from '../data';
import { Icon } from './Icon';

export function ChapterIndex({ chapters }: { chapters: Chapter[] }) {
  return <ol className="chapter-index">
    {chapters.map((chapter) => (
      <li key={chapter.id}>
        <Link to={chapterPath(chapter.id)}>
          <span className="chapter-index-number">{chapterNumber(chapter.id)}</span>
          <span lang="en">{chapter.title}</span>
          <Icon name="right" size={18}/>
        </Link>
      </li>
    ))}
  </ol>;
}

export function HistoricalTimeline({ events }: { events: HistoricalEvent[] }) {
  return <ol className="historical-timeline">
    {events.map((event) => <li key={event.title}>
      <span className="historical-date" lang="en">{event.date}</span>
      <div>
        <h3 lang="en">{event.title}</h3>
        <p>{event.note}</p>
        <Sources refs={event.refs}/>
      </div>
    </li>)}
  </ol>;
}

export function KnowledgeList({ entries }: {
  entries: { id: string; title: string; note: string; dates?: string }[];
}) {
  const {stars,toggleStar}=useStudy();
  return <ul className="knowledge-list">
    {entries.map((entry) => {
      const item = node(entry.id);
      const audio=relatedAudio(item.id);
      const priority = {remember:'必须记住',understand:'应该理解',identify:'建议辨认',extend:'扩展知识'};
      return <li key={entry.id}>
      {entry.dates && <span className="eyebrow" lang="en">{entry.dates}</span>}
      <h3>{entry.title}{item.titleZh && <small> · {item.titleZh}</small>}</h3>
      {item.priority && <small>复习建议 · {priority[item.priority]}</small>}
      {item.composerId && <p>{node(item.composerId).title}</p>}
      <p>{entry.note}</p>
      {item.points?.map(point=><p key={point}>{point}</p>)}
      <Sources refs={item.refs}/>
      <div className="controls">
        <Link className="text-link" to={'/training/memory?node='+item.id}>训练 →</Link>
        <Link className="text-link" to={'/training/civilization?node='+item.id}>关联图谱</Link>
        {audio&&<Link className="text-link" to={'/listening?qe='+audio.qe}>相关聆听</Link>}
        <button className="plain text-link" aria-pressed={stars.includes(item.id)} onClick={()=>toggleStar(item.id)}>{stars.includes(item.id)?'已收藏':'收藏'}</button>
      </div>
    </li>})}
  </ul>;
}
