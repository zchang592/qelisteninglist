import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Icon, Lyre } from './Icon';
import { useStudy } from '../lib/study';
import { previewKey } from '../data/import';
import { listening } from '../lib/listening';

const sections = [
  { to: '/explore', title: 'Explore' },
  { to: '/training', title: 'Training Arena' },
  { to: '/listening', title: 'Listening Archive' },
];

export function Layout() {
  const {status,needsChoice}=useStudy();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  let preview = false;
  try { preview = !!sessionStorage.getItem(previewKey); } catch { /* Storage unavailable */ }
  const onAtlasPage = /^\/(eras|chapters)\//.test(pathname);

  useEffect(() => {
    window.scrollTo(0, 0);
    setMenuOpen(false);
  }, [pathname]);

  return <>
    <a className="skip-link" href="#main-content" onClick={(event) => {
      event.preventDefault();
      document.getElementById('main-content')?.focus();
    }}>跳转至内容</a>
    {preview && <div className="container">本地预览 · 作答独立统计 <button className="plain" onClick={()=>{
      sessionStorage.removeItem(previewKey);
      location.reload();
    }}>退出预览</button></div>}
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand" aria-label="Music Odyssey 首页" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark"><Lyre size={30}/></span>
          <span>MUSIC ODYSSEY</span>
        </Link>
        <button type="button" className="menu-trigger icon-button" aria-label={menuOpen ? '关闭菜单' : '打开菜单'}
          aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen(!menuOpen)}>
          <Icon name={menuOpen ? 'close' : 'menu'} size={23}/>
        </button>
        <nav className={menuOpen ? 'site-nav open' : 'site-nav'} id="main-navigation" aria-label="主导航"
          onKeyDown={(event) => { if (event.key === 'Escape') setMenuOpen(false); }}>
          <div className="nav-links">
            {sections.map(({ to, title }) => (
              <NavLink key={to} to={to} className={({ isActive }) =>
                isActive || (to === '/explore' && onAtlasPage) ? 'nav-link current' : 'nav-link'}
                onClick={() => setMenuOpen(false)} lang="en">{title}</NavLink>
            ))}
          </div>
          <NavLink to="/progress" className={({ isActive }) => isActive ? 'progress-link current' : 'progress-link'}
            onClick={() => setMenuOpen(false)} lang="en">
            <Icon name="progress" size={17}/>My Progress
          </NavLink>
        </nav>
      </div>
    </header>
    <main id="main-content" tabIndex={-1}>
      {pathname!=='/progress'&&(needsChoice||status.includes('失败')||!navigator.onLine)&&<div className="container od-status"><Link to="/progress">{navigator.onLine?status:'离线学习'}{needsChoice?' · 请选择是否合并游客记录':''} →</Link></div>}
      <Outlet/>
    </main>
    <footer className="site-footer">
      <div className="container footer-inner">
        <Link to="/" className="brand"><span className="brand-mark"><Lyre size={28}/></span><span>MUSIC ODYSSEY</span></Link>
        <span lang="en">A Journey Through Western Music History</span>
        <nav aria-label="页脚导航">
          <Link to="/explore">Explore</Link>
          <Link to="/listening">Listening Archive</Link>
          <Link to="/studio">Content Studio</Link>
          <a href={listening.archive.href}>QE Listening List</a>
        </nav>
      </div>
    </footer>
  </>;
}
