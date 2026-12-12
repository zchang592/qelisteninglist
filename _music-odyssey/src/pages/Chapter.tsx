import { useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { HistoricalTimeline, KnowledgeList } from '../components/ChapterIndex';
import { EmptyState, ExternalLink, NotFound, TextLink, useTitle } from '../components/Elements';
import { Icon } from '../components/Icon';
import { chapterAt, chapterNumber, chapterPath, composers, concepts, eras, eraPath, relationships, works, type Chapter as ChapterRecord, type Era } from '../data';
import { eraArt } from '../lib/art';
import { listening, listeningForWork } from '../lib/listening';
import { useStudy } from '../lib/study';

const sections = [
  ['context', 'Historical Context'],
  ['figures', 'Key Figures'],
  ['works', 'Key Works'],
  ['techniques', 'Musical Techniques'],
  ['concepts', 'Key Concepts'],
  ['timeline', 'Timeline'],
  ['connections', 'Connections'],
  ['listening', 'Listening'],
  ['review', 'Review'],
  ['references', 'References'],
] as const;

function ChapterReading({ chapter, era }: { chapter: ChapterRecord; era: Era }) {
  useTitle(chapter.title);
  const [params, setParams] = useSearchParams();
  const { rememberChapter, bookmarkedIds, toggleBookmark } = useStudy();
  const bookmarked = bookmarkedIds.includes(chapter.id);
  const [active, label] = sections.find(([key]) => key === params.get('section')) ?? sections[0];
  const related = (entry: { chapterIds: number[] }) => entry.chapterIds.includes(chapter.id);
  const figures = composers.filter(related);
  const pieces = works.filter(related);
  const chapterConcepts = concepts.filter(related);
  const techniques = chapterConcepts.filter((entry) => entry.kind === 'Technique');
  const terms = chapterConcepts.filter((entry) => entry.kind === 'Concept');
  const edges = relationships.filter((edge) => chapterConcepts.some((entry) => entry.id === edge.from || entry.id === edge.to));
  const previous = chapterAt(chapter.id - 1);
  const next = chapterAt(chapter.id + 1);

  useEffect(() => { rememberChapter(chapter.id); }, [chapter.id, rememberChapter]);

  const panels = {
    context: chapter.context
      ? <p className="reading-copy">{chapter.context}</p>
      : <EmptyState>本章的历史背景待导入。可切换到其他学习区域。</EmptyState>,
    figures: figures.length ? <KnowledgeList entries={figures}/> : <EmptyState>本章的人物资料待导入。</EmptyState>,
    works: pieces.length ? <KnowledgeList entries={pieces}/> : <EmptyState>本章的代表作品待导入。</EmptyState>,
    techniques: techniques.length ? <KnowledgeList entries={techniques}/> : <EmptyState>本章的技法条目待导入。</EmptyState>,
    concepts: terms.length ? <KnowledgeList entries={terms}/> : <EmptyState>本章的关键术语待导入。</EmptyState>,
    timeline: chapter.events?.length ? <HistoricalTimeline events={chapter.events}/> : <EmptyState>本章的年表事件待导入。</EmptyState>,
    connections: edges.length ? <ul className="knowledge-list">
      {edges.map((edge) => <li key={edge.id}>
        <span className="eyebrow" lang="en">{edge.kind}</span>
        <h3 lang="en">{concepts.find((entry) => entry.id === edge.from)?.title} → {concepts.find((entry) => entry.id === edge.to)?.title}</h3>
        <p>{edge.note}</p>
      </li>)}
    </ul> : <EmptyState>人物、作品与概念的关联待导入。</EmptyState>,
    listening: pieces.length ? <ul className="knowledge-list listening-list">
      {pieces.map((work) => {
        const target = listeningForWork(work);
        return <li key={work.id}>
          <h3 lang="en">{work.title}</h3>
          <p>{work.note}</p>
          {target.qeWorkId !== undefined && <p className="eyebrow" lang="en">QE work {chapterNumber(target.qeWorkId)}</p>}
          {work.nawmNumber && <p className="eyebrow" lang="en">NAWM {work.nawmNumber}</p>}
          <ExternalLink href={target.href} className="text-link">{target.title}</ExternalLink>
        </li>;
      })}
    </ul> : <>
      <EmptyState>本章暂无关联录音。可从 QE 曲库查找作品。</EmptyState>
      <ExternalLink href={listening.archive.href} className="text-link">Browse the Listening Archive</ExternalLink>
    </>,
    review: <>
      <EmptyState>可通过主动回忆练习本章已有的知识点。</EmptyState>
      <TextLink to={'/training/memory?chapter='+chapter.id}>Memory Cards</TextLink>
    </>,
    references: <div className="reading-copy">
      <p lang="en">J. Peter Burkholder, Donald Jay Grout, and Claude V. Palisca.<br/>
        <cite>A History of Western Music</cite>, 10th ed., 2019. Chapter {chapter.id}.</p>
      {chapter.references?.map((reference) => (
        <p key={reference.label}>{reference.label}{reference.pages && ' · ' + reference.pages}</p>
      ))}
    </div>,
  };

  return <article className="chapter-page" data-era={era.id}>
    <div className="chapter-mast">
      <div className="container">
        <div className="chapter-breadcrumb">
          <Link to="/explore">Explore</Link><span aria-hidden="true">/</span>
          <Link to={eraPath(era)} lang="en">{era.shortTitle}</Link>
        </div>
        <div className="chapter-heading">
          <div className="chapter-title">
            <p className="eyebrow" lang="en"><span/>CHAPTER {chapterNumber(chapter.id)} · PART {era.roman}</p>
            <h1 lang="en">{chapter.title}</h1>
            <button type="button" className="button button-outline bookmark-button" aria-pressed={bookmarked}
              onClick={() => toggleBookmark(chapter.id)}>
              <Icon name="bookmark" size={18}/>{bookmarked ? 'Bookmarked' : 'Bookmark chapter'}
            </button>
          </div>
          <div className="chapter-cover"><img {...eraArt(era)} width={512} height={512}/></div>
        </div>
      </div>
    </div>

    <div className="container chapter-body">
      <nav className="chapter-sections" aria-label="本章学习区域">
        <p className="eyebrow" lang="en">IN THIS CHAPTER</p>
        <label className="chapter-section-select">
          <span className="eyebrow" lang="en">IN THIS CHAPTER</span>
          <select value={active} onChange={(event) =>
            setParams(event.target.value === 'context' ? {} : { section: event.target.value })}>
            {sections.map(([key, title]) => <option value={key} key={key}>{title}</option>)}
          </select>
        </label>
        <ul>{sections.map(([key, title]) => (
          <li key={key}>
            <Link to={key === 'context' ? chapterPath(chapter.id) : '?section=' + key}
              className={key === active ? 'current' : undefined}
              aria-current={key === active ? 'true' : undefined} lang="en">
              {title}<Icon name="right" size={15}/>
            </Link>
          </li>
        ))}</ul>
      </nav>
      <section className="chapter-panel" aria-labelledby="chapter-panel-title">
        <h2 id="chapter-panel-title" lang="en">{label}</h2>
        {panels[active]}
      </section>
      <div className="chapter-pager">
        {previous && <Link to={chapterPath(previous.id)}>
          <Icon name="left" size={19}/>
          <span><span className="eyebrow" lang="en">CHAPTER {chapterNumber(previous.id)}</span><strong lang="en">{previous.title}</strong></span>
        </Link>}
        {next && <Link to={chapterPath(next.id)} className="chapter-next">
          <span><span className="eyebrow" lang="en">CHAPTER {chapterNumber(next.id)}</span><strong lang="en">{next.title}</strong></span>
          <Icon name="right" size={19}/>
        </Link>}
      </div>
    </div>
  </article>;
}

export function Chapter() {
  const { chapterId } = useParams();
  const chapter = chapterId && /^\d+$/.test(chapterId) ? chapterAt(Number(chapterId)) : undefined;
  const era = eras.find((candidate) => candidate.id === chapter?.eraId);
  return chapter && era ? <ChapterReading key={chapter.id} chapter={chapter} era={era}/> : <NotFound/>;
}
