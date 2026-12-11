import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './Icon';

export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title
      ? title + ' — Music Odyssey'
      : 'Music Odyssey — A Journey Through Western Music History';
  }, [title]);
}

export function TextLink({ to, children, className = '' }: {
  to: string; children: ReactNode; className?: string;
}) {
  return <Link to={to} className={'text-link ' + className}>{children}<Icon name="right" size={17}/></Link>;
}

export function ExternalLink({ href, children, className = 'button' }: {
  href: string; children: ReactNode; className?: string;
}) {
  return <a href={href} className={className} target="_blank" rel="noopener noreferrer">
    {children}<Icon name="external" size={18}/><span className="sr-only">（在新标签页打开）</span>
  </a>;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="empty-state"><Icon name="book" size={21}/><p>{children}</p></div>;
}

export function PageIntro({ label, title, description }: {
  label: string; title: string; description: string;
}) {
  return <div className="page-intro">
    <p className="eyebrow"><span/>{label}</p>
    <h1 lang="en">{title}</h1>
    <p className="page-description">{description}</p>
  </div>;
}

export function NotFound() {
  useTitle('Page not found');
  return <section className="container simple-page">
    <PageIntro label="404" title="Off the map" description="找不到这个页面。可从历史地图返回章节目录。"/>
    <Link className="button" to="/explore">Explore the eras<Icon name="right" size={18}/></Link>
  </section>;
}
