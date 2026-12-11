import { Link } from 'react-router-dom';
import { eras, eraPath, type Era } from '../data';
import { eraArt } from '../lib/art';
import { Icon } from './Icon';

export function Timeline({ selected, filter = false }: { selected?: string; filter?: boolean }) {
  return <ol className="era-timeline" aria-label="西方音乐史时间轴">
    {eras.map((era) => (
      <li key={era.id} data-era={era.id}>
        <Link to={filter ? '/explore?era=' + era.id : eraPath(era)}
          aria-current={selected === era.id ? 'true' : undefined}>
          <span className="timeline-node" lang="en">{era.roman}</span>
          <span className="timeline-name" lang="en">{era.shortTitle}</span>
          <span className="timeline-date" lang="en">{era.dates}</span>
        </Link>
      </li>
    ))}
  </ol>;
}

export function EraCard({ era }: { era: Era }) {
  return <Link to={eraPath(era)} className="era-card" data-era={era.id}>
    <div className="era-card-art">
      <img {...eraArt(era)} loading="lazy" width={512} height={512}/>
      <span className="era-index" aria-hidden="true">{era.roman}</span>
    </div>
    <div className="era-card-caption">
      <div>
        <p className="eyebrow" lang="en">{era.dates}</p>
        <h3 lang="en">{era.title}</h3>
        <p className="era-card-translation">{era.titleZh}</p>
      </div>
      <span className="card-arrow"><Icon name="external" size={22}/></span>
    </div>
  </Link>;
}
