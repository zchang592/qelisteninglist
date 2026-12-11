import { Link } from 'react-router-dom';
import { chapterNumber, chapterPath, type Chapter, type HistoricalEvent } from '../data';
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
      </div>
    </li>)}
  </ol>;
}

export function KnowledgeList({ entries }: {
  entries: { id: string; title: string; note: string; dates?: string }[];
}) {
  return <ul className="knowledge-list">
    {entries.map((entry) => <li key={entry.id}>
      {entry.dates && <span className="eyebrow" lang="en">{entry.dates}</span>}
      <h3 lang="en">{entry.title}</h3>
      <p>{entry.note}</p>
    </li>)}
  </ul>;
}
