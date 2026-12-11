import { Link } from 'react-router-dom';
import { EmptyState, ExternalLink, PageIntro, TextLink, useTitle } from '../components/Elements';
import { Icon, type IconName } from '../components/Icon';
import { chapterAt, chapterNumber, chapterPath, chapters, eras, eraPath } from '../data';
import { artUrl, eraArt } from '../lib/art';
import { listening } from '../lib/listening';
import { useStudy } from '../lib/study';

export function DailyStudy() {
  useTitle('Daily Study');
  const today = new Date();
  const day = Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86_400_000);
  const chapter = chapters[((day % chapters.length) + chapters.length) % chapters.length];
  const era = eras.find((era) => era.id === chapter.eraId)!;
  const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' }).format(today);

  return <div className="container simple-page">
    <PageIntro label={date} title="Daily Study" description="从今天推荐的章节开始复习。"/>
    <article className="daily-feature" data-era={era.id}>
      <img {...eraArt(era)} width={512} height={512}/>
      <div className="daily-feature-copy">
        <Link to={eraPath(era)} className="eyebrow subtle-link" lang="en">{era.title} · CHAPTER {chapterNumber(chapter.id)}</Link>
        <h2 lang="en">{chapter.title}</h2>
        <p>{chapter.context ?? '打开章节，浏览本章的主题、关联作品与参考资料。'}</p>
        <Link className="button" to={chapterPath(chapter.id)}>Open the chapter<Icon name="right" size={18}/></Link>
      </div>
    </article>
  </div>;
}

const later: { title: string; text: string; icon: IconName }[] = [
  { title: 'Chapter Progress', text: '完成章节的记录将在学习进度功能上线后显示。', icon: 'book' },
  { title: 'Knowledge Mastery', text: '知识点掌握情况将根据练习记录汇总。', icon: 'progress' },
  { title: 'Review Mistakes', text: '训练中的错题将在这里集中回顾。', icon: 'cards' },
  { title: 'Spaced Review', text: '复习计划将在记忆卡记录可用后生成。', icon: 'clock' },
];

export function Progress() {
  useTitle('My Progress');
  const { lastChapterId, bookmarkedIds, toggleBookmark } = useStudy();
  const recent = lastChapterId === null ? undefined : chapterAt(lastChapterId);
  const bookmarks = chapters.filter((chapter) => bookmarkedIds.includes(chapter.id));

  return <div className="container simple-page">
    <PageIntro label="个人学习中心" title="My Progress" description="阅读位置和收藏保存在当前浏览器。"/>
    <div className="progress-library">
      <section aria-labelledby="recent-title">
        <h2 id="recent-title" lang="en">Continue Your Journey</h2>
        {recent ? <div className="recent-chapter">
          <p className="eyebrow" lang="en">CHAPTER {chapterNumber(recent.id)}</p>
          <h3 lang="en">{recent.title}</h3>
          <TextLink to={chapterPath(recent.id)}>Continue reading</TextLink>
        </div> : <>
          <EmptyState>还未打开章节。从历史探索开始你的阅读。</EmptyState>
          <TextLink to="/explore">Explore the Atlas</TextLink>
        </>}
      </section>
      <section aria-labelledby="bookmarked-title">
        <h2 id="bookmarked-title" lang="en">Bookmarks</h2>
        {bookmarks.length > 0 ? <ul className="bookmark-list">
          {bookmarks.map((chapter) => <li key={chapter.id}>
            <Link to={chapterPath(chapter.id)} lang="en"><span>{chapterNumber(chapter.id)}</span>{chapter.title}</Link>
            <button type="button" className="icon-button" aria-label={'取消收藏 ' + chapter.title}
              onClick={() => toggleBookmark(chapter.id)}><Icon name="close" size={18}/></button>
          </li>)}
        </ul> : <EmptyState>收藏章节后，可在这里快速打开。</EmptyState>}
      </section>
    </div>
    <div className="progress-placeholders">
      {later.map((item) => <section key={item.title}>
        <Icon name={item.icon} size={23}/>
        <h2 lang="en">{item.title}</h2>
        <p>{item.text}</p>
      </section>)}
    </div>
  </div>;
}

export function Archive() {
  useTitle('Listening Archive');
  return <>
    <section className="archive-mast">
      <div className="container archive-mast-inner">
        <div>
          <PageIntro label="QE 聆听曲库" title="Listening Archive" description="在现有 QE 曲库聆听录音、阅读中英文作品背景，并按时期浏览 160 首曲目。"/>
          <ExternalLink href={listening.archive.href}>Open QE Listening List</ExternalLink>
        </div>
        <div className="archive-art">
          <img src={artUrl('concert-hall')} alt="灯光下的历史歌剧院" width={1536} height={1024}/>
        </div>
      </div>
    </section>
    <div className="container archive-links">
      <section>
        <Icon name="headphones" size={28}/>
        <h2 lang="en">Listening Room</h2>
        <p>按时期或作曲家选择录音，使用已有播放器连续聆听。</p>
        <ExternalLink href={listening.room.href} className="text-link">Open Listening Room</ExternalLink>
      </section>
      <section>
        <Icon name="play" size={28}/>
        <h2 lang="en">Listening Challenge</h2>
        <p>隐藏曲目信息，用现有盲听测试练习辨认时期、作曲家和作品。</p>
        <ExternalLink href={listening.challenge.href} className="text-link">Start Blind Listening</ExternalLink>
      </section>
    </div>
  </>;
}
