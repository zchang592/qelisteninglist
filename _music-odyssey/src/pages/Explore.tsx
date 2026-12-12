import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChapterIndex } from '../components/ChapterIndex';
import { EmptyState, PageIntro, useTitle } from '../components/Elements';
import { Timeline } from '../components/EraCards';
import { Icon } from '../components/Icon';
import { normalize } from '../lib/practice';
import { knowledge, chaptersIn, chapterNumber, eras, eraPath } from '../data';
import { eraArt } from '../lib/art';

export function Explore() {
  useTitle('Explore the Atlas');
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const eraFilter = eras.find((era) => era.id === params.get('era'));
  const search = normalize(query);
  const groups = (eraFilter ? [eraFilter] : eras)
    .map((era) => ({ era, chapters: chaptersIn(era).filter((chapter) =>
      [chapter.title,chapter.context ?? '', ...knowledge.filter(n=>n.chapterIds.includes(chapter.id))
        .flatMap(n=>[n.title,n.titleZh ?? '',...n.aliases ?? [],...n.tags ?? []]), String(chapter.id), chapterNumber(chapter.id), era.title, era.titleZh]
        .some((part) => normalize(part).includes(search))
    ) }))
    .filter((group) => group.chapters.length > 0);
  const count = groups.reduce((sum, group) => sum + group.chapters.length, 0);

  return <div className="container atlas-page">
    <PageIntro label="历史探索" title="Explore the Atlas" description="循时间轴选择时期，或按标题与章号浏览 39 章。"/>
    <div className="atlas-timeline" aria-label="按历史时期查看章节">
      <Timeline selected={eraFilter?.id} filter/>
    </div>

    <section className="atlas-index" aria-labelledby="chapter-index-title">
      <div className="atlas-toolbar">
        <div>
          <h2 id="chapter-index-title" lang="en">Chapter Index</h2>
          <p className="count-label" role="status">{count} 章</p>
        </div>
        <div className="atlas-filters">
          <label className="filter-select">
            <span className="sr-only">筛选时期</span>
            <select value={eraFilter?.id ?? ''} onChange={(event) =>
              setParams(event.target.value ? { era: event.target.value } : {})}>
              <option value="">All eras</option>
              {eras.map((era) => <option value={era.id} key={era.id}>{era.shortTitle}</option>)}
            </select>
          </label>
          <label className="filter-search">
            <Icon name="search" size={18}/><span className="sr-only">搜索章节</span>
            <input type="search" value={query} placeholder="章节、人物、术语" onChange={(event) => setQuery(event.target.value)}/>
          </label>
        </div>
      </div>

      {groups.length === 0 && <EmptyState>没有找到匹配的章节。试试简短的关键词或章号。</EmptyState>}
      {groups.map(({ era, chapters }) => <section className="atlas-era-group" key={era.id} data-era={era.id}>
        <div className="atlas-era-summary">
          <Link to={eraPath(era)}>
            <div className="atlas-era-thumb">
              <img {...eraArt(era)} width={512} height={512} loading="lazy"/>
              <span>{era.roman}</span>
            </div>
            <p className="eyebrow" lang="en">{era.dates}</p>
            <h3 lang="en">{era.title}</h3>
            <p>{era.titleZh}<Icon name="external" size={18}/></p>
          </Link>
        </div>
        <ChapterIndex chapters={chapters}/>
      </section>)}
    </section>
  </div>;
}
