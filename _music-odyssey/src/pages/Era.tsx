import { Link, useParams } from 'react-router-dom';
import { ChapterIndex, HistoricalTimeline, KnowledgeList } from '../components/ChapterIndex';
import { EmptyState, NotFound, TextLink, useTitle } from '../components/Elements';
import { Icon } from '../components/Icon';
import { chaptersIn, chapterPath, library, knowledge, concepts, eras, eraPath, works, type Era as EraRecord } from '../data';
import { mastery, progressKey } from '../lib/practice';
import { eraArt } from '../lib/art';
import { useStudy } from '../lib/study';

function EraExhibit({ era }: { era: EraRecord }) {
  useTitle(era.title);
  const group = chaptersIn(era);
  const chapterIds = new Set(group.map((chapter) => chapter.id));
  const inEra = (entry: { chapterIds: number[] }) => entry.chapterIds.some((id) => chapterIds.has(id));
  const techniques = concepts.filter((entry) => entry.kind === 'Technique' && inEra(entry));
  const events = group.flatMap((chapter) => chapter.events ?? [])
    .sort((a,b) => (a.year ?? Infinity)-(b.year ?? Infinity));
  const figures = knowledge.filter(n=>['Composer','Performer','Institution'].includes(n.type) && inEra(n));
  const { lastChapterId, bookmarkedIds, stats } = useStudy();
  const recent = group.find((chapter) => chapter.id === lastChapterId);
  const saved = group.filter((chapter) => bookmarkedIds.includes(chapter.id));
  const index = eras.indexOf(era);
  const next = eras[index + 1];

  return <article className="era-page" data-era={era.id}>
    <div className="era-mast">
      <div className="container">
        <div className="era-breadcrumb">
          <Link to="/explore"><Icon name="left" size={17}/>Explore</Link>
          <span lang="en">Part {era.roman}</span>
        </div>
        <div className="era-exhibit">
          <div className="era-exhibit-copy">
            <p className="eyebrow" lang="en"><span/>{era.dates}</p>
            <h1 lang="en">{era.title}</h1>
            <p className="era-subtitle">{era.titleZh}</p>
            <p className="era-summary">{era.summary}</p>
            <Link className="button" to={chapterPath(era.firstChapter)}>Start Chapter {era.firstChapter}<Icon name="right" size={18}/></Link>
          </div>
          <figure className="era-exhibit-figure">
            <div className="era-exhibit-art"><img {...eraArt(era)} width={512} height={512}/></div>
            <figcaption lang="en">Artist’s impression</figcaption>
          </figure>
        </div>
      </div>
    </div>

    <div className="container era-body">
      <div className="era-study-grid">
        <section aria-labelledby="era-chapters">
          <p className="eyebrow" lang="en">CHAPTERS {era.firstChapter}–{era.lastChapter}</p>
          <h2 id="era-chapters" lang="en">Chapters</h2>
          <ChapterIndex chapters={group}/>
        </section>
        <section className="era-progress" aria-labelledby="era-progress">
          <Icon name="progress" size={23}/>
          <h2 id="era-progress" lang="en">Learning Progress</h2>
          {recent ? <TextLink to={chapterPath(recent.id)}>最近阅读 · Chapter {recent.id}</TextLink>
            : <p>打开本时期的任一章节，即可从首页继续阅读。</p>}
          <p>已掌握 {knowledge.filter(inEra).filter(n=>mastery(stats.nodes.get(progressKey(n)))==='已掌握').length} / {knowledge.filter(inEra).length}</p>
          {saved.length > 0 && <p>已收藏 {saved.length} 章</p>}
          <Link className="subtle-link" to="/progress">My Progress</Link>
        </section>
      </div>

      <section className="era-collections" aria-labelledby="era-collection-title">
        <p className="eyebrow"><span/>{library.package_id==='demo-v1'?'示例展品':'专题选读'}</p>
        <h2 id="era-collection-title" lang="en">In the Collection</h2>
        <div className="collection-grid">
          <section><h3 lang="en">Key Figures</h3><KnowledgeList entries={figures.slice(0,4)}/></section>
          <section><h3 lang="en">Key Works</h3><KnowledgeList entries={works.filter(inEra).slice(0,4)}/></section>
          <section><h3 lang="en">Musical Techniques</h3>
            {techniques.length > 0 ? <KnowledgeList entries={techniques.slice(0,4)}/> : <p className="collection-empty">本时期的技法条目待导入。</p>}
          </section>
        </div>
      </section>

      <section className="era-history" aria-labelledby="era-history-title">
        <h2 id="era-history-title" lang="en">Historical Development</h2>
        <TextLink to={'/training/civilization?era='+era.id}>查看本时期知识图谱</TextLink>
        {events.length ? <HistoricalTimeline events={events}/> : <EmptyState>此时期的历史年表待导入。</EmptyState>}
      </section>
      <div className="era-next">
        <TextLink to="/explore">Back to the Atlas</TextLink>
        {next && <TextLink to={eraPath(next)}>Next era · {next.title}</TextLink>}
      </div>
    </div>
  </article>;
}

export function Era() {
  const { eraId } = useParams();
  const era = eras.find((entry) => entry.id === eraId);
  return era ? <EraExhibit era={era}/> : <NotFound/>;
}
