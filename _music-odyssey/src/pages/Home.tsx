import { Link } from 'react-router-dom';
import { EraCard, Timeline } from '../components/EraCards';
import { Icon, type IconName } from '../components/Icon';
import { TextLink, useTitle } from '../components/Elements';
import { chapterAt, chapterPath, eras } from '../data';
import { artUrl } from '../lib/art';
import { useStudy } from '../lib/study';

const desk: { title: string; description: string; path: string; icon: IconName }[] = [
  { title: 'Daily Study', description: '优先复习到期卡片与薄弱知识。', path: '/daily', icon: 'book' },
  { title: 'Training Arena', description: '从时间轴、推理与记忆卡练习回忆。', path: '/training', icon: 'arena' },
  { title: 'Listening Archive', description: '浏览 160 首 QE 曲目与录音。', path: '/listening', icon: 'record' },
  { title: 'My Progress', description: '回到最近阅读，查找收藏章节。', path: '/progress', icon: 'progress' },
];

export function Home() {
  useTitle();
  const { lastChapterId, section } = useStudy();
  const resume = lastChapterId === null ? undefined : chapterAt(lastChapterId);

  return <>
    <section className="container home-hero" aria-labelledby="home-title">
      <div className="hero-copy">
        <p className="eyebrow hero-kicker" lang="en"><span/>THE QE STUDY ATLAS</p>
        <h1 id="home-title" lang="en">MUSIC<br/>ODYSSEY</h1>
        <p className="hero-subtitle" lang="en">A Journey Through<br className="hero-subtitle-break"/> Western Music History</p>
        <p className="hero-description">沿六个历史时期，探索西方音乐的作品、技法与流变。</p>
        <div className="hero-actions">
          <Link className="button" to="/explore" lang="en">Explore the Atlas<Icon name="right" size={19}/></Link>
          <TextLink to={chapterPath(resume?.id ?? 1)+'?section='+encodeURIComponent(section)}>Continue Your Journey</TextLink>
        </div>
        {resume && <p className="resume-label">上次阅读 <span lang="en">{resume.title}</span></p>}
      </div>
      <figure className="hero-figure">
        <div className="hero-image">
          <img src={artUrl('concert-hall')} alt="烛光照亮古典歌剧院的舞台与层叠的绛红包厢"
            srcSet={artUrl('concert-hall-small') + ' 760w, ' + artUrl('concert-hall') + ' 1536w'}
            sizes="(max-width: 690px) 92vw, (max-width: 1536px) 51vw, 750px"
            fetchPriority="high" width={1536} height={1024}/>
        </div>
        <figcaption lang="en"><span className="caption-mark" aria-hidden="true"/>The Concert Hall<span>Artist’s impression</span></figcaption>
      </figure>
    </section>

    <section className="timeline-band" aria-labelledby="home-timeline">
      <div className="container timeline-inner">
        <div className="timeline-heading">
          <p className="eyebrow" lang="en">THE TIMELINE</p>
          <h2 id="home-timeline" lang="en">Six Eras</h2>
        </div>
        <Timeline/>
      </div>
    </section>

    <section className="container home-gallery" aria-labelledby="gallery-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow"><span/>历史展厅</p>
          <h2 id="gallery-title" lang="en">Explore the Eras</h2>
        </div>
        <TextLink to="/explore">View all 39 chapters</TextLink>
      </div>
      <div className="era-grid">{eras.map((era) => <EraCard key={era.id} era={era}/>)}</div>
    </section>

    <section className="study-desk" aria-labelledby="desk-title">
      <div className="container">
        <div className="section-heading">
          <div>
            <p className="eyebrow"><span/>学习与复习</p>
            <h2 id="desk-title" lang="en">The Study Desk</h2>
          </div>
        </div>
        <div className="desk-grid">
          {desk.map((item) => <Link to={item.path} className="desk-link" key={item.path}>
            <span className="desk-icon"><Icon name={item.icon} size={25}/></span>
            <h3 lang="en">{item.title}</h3>
            <p>{item.description}</p>
            <Icon name="right" size={18}/>
          </Link>)}
        </div>
      </div>
    </section>
  </>;
}
