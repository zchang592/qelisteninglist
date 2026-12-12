import { Sources } from '../components/Sources';
import { library, knowledge, node } from '../data';
import { useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { HistoricalTimeline, KnowledgeList } from '../components/ChapterIndex';
import { EmptyState, ExternalLink, NotFound, TextLink, useTitle } from '../components/Elements';
import { Icon } from '../components/Icon';
import { chapterAt, chapterNumber, chapterPath, concepts, eras, eraPath, relationships, works, type Chapter as ChapterRecord, type Era } from '../data';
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
  const record = library.chapters.find(c=>c.id===chapter.id);
  const entries = knowledge.filter(related);
  const figures = knowledge.filter(n=>['Composer','Performer','Institution'].includes(n.type) && related(n));
  const refs = [
    ...record?.refs ?? [], ...record?.sections?.flatMap(s=>s.refs) ?? [], ...entries.flatMap(n=>n.refs),
    ...library.listening_links.filter(l=>entries.some(n=>n.id===l.workId)).flatMap(l=>l.refs),
  ];
  const prompts = library.questions.filter(q=>q.knowledgeIds.some(id=>entries.some(n=>n.id===id)));
  const pieces = works.filter(related);
  const chapterConcepts = concepts.filter(related);
  const techniques = chapterConcepts.filter((entry) => entry.kind === 'Technique');
  const terms = chapterConcepts.filter((entry) => entry.kind === 'Concept');
  const edges = relationships.filter((edge) => entries.some((entry) => entry.id === edge.from || entry.id === edge.to));
  const previous = chapterAt(chapter.id - 1);
  const next = chapterAt(chapter.id + 1);

  useEffect(() => { rememberChapter(chapter.id,active); }, [chapter.id, active, rememberChapter]);

  const panels = {
    context: chapter.context
      ? <>{record?.refs.some(r=>r.sourceId==='ahwm10') && <p className="eyebrow">教材专题 · {entries.length} 个知识点 · 复习建议仅供参考</p>}<p className="reading-copy">{chapter.context}</p>
        {record?.sections?.map(s=><section key={s.heading}><h3>{s.heading}</h3><p className="reading-copy">{s.body}</p><Sources refs={s.refs}/></section>)}</>
      : <EmptyState>本章的历史背景待导入。可切换到其他学习区域。</EmptyState>,
    figures: figures.length ? <KnowledgeList entries={figures}/> : <EmptyState>本章的人物资料待导入。</EmptyState>,
    works: pieces.length ? <KnowledgeList entries={pieces}/> : <EmptyState>本章的代表作品待导入。</EmptyState>,
    techniques: techniques.length ? <KnowledgeList entries={techniques}/> : <EmptyState>本章的技法条目待导入。</EmptyState>,
    concepts: terms.length ? <KnowledgeList entries={terms}/> : <EmptyState>本章的关键术语待导入。</EmptyState>,
    timeline: chapter.events?.length ? <HistoricalTimeline events={chapter.events}/> : <EmptyState>本章的年表事件待导入。</EmptyState>,
    connections: edges.length ? <ul className="knowledge-list">
      {edges.map((edge) => <li key={edge.id}>
        <span className="eyebrow" lang="en">{edge.kind}</span>
        <h3 lang="en">{node(edge.from).title} → {node(edge.to).title}</h3>
        <p>{edge.basis==='study'?'学习关联':'历史关联'} · {edge.note}</p><Sources refs={edge.refs}/>
      </li>)}
    </ul> : <EmptyState>人物、作品与概念的关联待导入。</EmptyState>,
    listening: pieces.length ? <ul className="knowledge-list listening-list">
      {pieces.map((work) => {
        const links = library.listening_links.filter(l=>l.workId===work.id);
        return <li key={work.id}>
          <h3>{work.title}</h3>
          <small>{work.composerId && node(work.composerId).title+' · '}{era.titleZh}</small>
          <p>{work.listening ?? '声音线索待听辨核查。'}</p>
          {work.listening && <Sources refs={work.refs}/>}
          {links.map(l=><div key={l.id}><p>{l.catalog}:{String(l.catalogId).padStart(3,'0')} · {l.excerpt} · {{confirmed:'目录已核对',pending:'待核对',unmatched:'未匹配'}[l.mapping]}</p>
            {l.catalog==='qe'&&l.mapping==='confirmed'&&<TextLink to={'/listening?qe='+l.catalogId}>站内导听 →</TextLink>}
            <Sources refs={l.refs}/></div>)}
          <ExternalLink href={listeningForWork(work).href} className="text-link">{listeningForWork(work).title}</ExternalLink>
        </li>;
      })}
    </ul> : <>
      <EmptyState>本章暂无关联录音。可从 QE 曲库查找作品。</EmptyState>
      <ExternalLink href={listening.archive.href} className="text-link">Browse the Listening Archive</ExternalLink>
    </>,
    review: <>
      {prompts.map(q=><details key={q.id} className="sources">
        <summary>{q.prompt}</summary><p>{q.answer}</p><p>{q.explanation}</p><Sources refs={q.refs}/>
      </details>)}
      {entries.length ? <TextLink to={'/training/memory?chapter='+chapter.id}>Memory Cards</TextLink>
        : <EmptyState>本章复习资料待导入。</EmptyState>}
    </>,
    references: refs.length ? <Sources refs={refs}/> : <EmptyState>本章暂无已导入来源。</EmptyState>,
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
        {active==='context' && record && <Sources refs={record.refs}/>}

        {entries.length>0 && <div className="controls">
          <TextLink to={'/training/civilization?chapter='+chapter.id}>知识图谱</TextLink>
          <TextLink to={'/training/memory?chapter='+chapter.id}>主动回忆</TextLink>
        </div>}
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
