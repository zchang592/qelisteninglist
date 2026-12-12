import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { avatarForUser, noteAvatar } from '../../../assets/avatars.js';
import { useAccount, authenticate, recovery, signOut } from '../lib/account';
import { useStudy } from '../lib/study';
import { node } from '../data';
import { listening } from '../lib/listening';

const modes = { login: '登录', signup: '邀请码注册', recover: '找回密码', reset: '设置新密码' };
export function Account() {
  const { user, error, admin } = useAccount();
  const [mode, choose] = useState<keyof typeof modes>(recovery ? 'reset' : 'login');
  const [message, set] = useState('');
  const [busy, wait] = useState(false);
  const study = useStudy();
  const [install, prompt] = useState(installPrompt);
  useEffect(() => {
    function receive() {
      prompt(installPrompt);
    }
    window.addEventListener('odyssey-install', receive);
    return () => window.removeEventListener('odyssey-install', receive);
  }, []);
  function handle(fn: () => void) {
    try {
      fn();
    } catch {
      set('本机写入失败，请先备份。');
    }
  }
  return (
    <section className="od-panel">
      <div className="controls">
        {user && (
          <span
            className="od-avatar"
            ref={(el) => {
              if (el) el.replaceChildren(noteAvatar(avatarForUser(user)));
            }}
          />
        )}
        <h2>{user?.user_metadata.display_name || user?.email || 'QE Account'}</h2>
        <small>
          {study.status}
          {admin ? ' · 管理员' : ''}
        </small>
      </div>
      {error && <p>{error}</p>}
      {(!user || mode === 'reset') && (
        <form
          className="controls"
          key={mode}
          onSubmit={async (e) => {
            e.preventDefault();
            wait(true);
            set('');
            try {
              set(await authenticate(mode, new FormData(e.currentTarget)));
            } catch {
              set('操作失败，请检查邮箱、密码、邀请码或网络。');
            } finally {
              wait(false);
            }
          }}
        >
          {mode !== 'reset' && (
            <label>
              原 QE 邮箱
              <input type="email" name="email" required autoComplete="username" />
            </label>
          )}
          {mode !== 'recover' && (
            <label>
              {mode === 'reset' ? '新密码' : '密码'}
              <input
                type="password"
                name="password"
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </label>
          )}
          {mode === 'signup' && (
            <>
              <label>
                公开昵称
                <input required name="name" minLength={2} maxLength={40} />
              </label>
              <label>
                邀请码
                <input required name="invite" />
              </label>
            </>
          )}
          <button className="button" disabled={busy}>
            {modes[mode]}
          </button>
          {(['login', 'signup', 'recover'] as const).map(
            (m) =>
              m !== mode && (
                <button
                  type="button"
                  className="text-link plain"
                  key={m}
                  onClick={() => {
                    choose(m);
                    set('');
                  }}
                >
                  {modes[m]}
                </button>
              ),
          )}
        </form>
      )}
      {user && (
        <>
          <p>
            待同步 {study.pending} 项 · 最近同步{' '}
            {study.synced ? new Date(study.synced).toLocaleString() : '暂无'} · 本机账号缓存退出后保留
          </p>
          <div className="controls">
            <button className="button" onClick={() => void study.sync()}>
              立即同步
            </button>
            <a className="text-link" href={listening.archive.href}>
              在 QE 头像菜单管理资料 ↗
            </a>
            <button className="plain" onClick={() => void signOut()}>
              退出共享账号
            </button>
          </div>
          {study.needsChoice && (
            <div className="notice">
              <p>是否把此设备上的游客学习记录加入当前账号？原游客副本会保留。</p>
              <div className="controls">
                <button className="button" onClick={() => handle(() => study.importGuest(true))}>
                  合并并去重
                </button>
                <button className="plain" onClick={() => handle(() => study.importGuest(false))}>
                  保持独立
                </button>
              </div>
            </div>
          )}
        </>
      )}
      <p role="status">{message}</p>
      <details>
        <summary>学习偏好与安装</summary>
        <div className="controls">
          <label>
            每日目标（分钟）
            <input
              type="number"
              min={1}
              max={180}
              key={study.minutes}
              defaultValue={study.minutes}
              onBlur={(e) => {
                if (e.target.validity.valid && e.target.value) study.goal(+e.target.value);
              }}
            />
          </label>
          {install && (
            <button
              className="button"
              onClick={() => {
                install.prompt();
                prompt(null);
                installPrompt = null;
              }}
            >
              安装应用
            </button>
          )}
        </div>
        <p>
          iPhone 或 iPad 在 Safari 的分享菜单中选择“添加到主屏幕”。Mac 可用 Safari 的“添加到程序坞”，Chrome 和
          Edge 可使用浏览器的安装菜单。首次联网加载后可离线阅读与练习，音频和云端服务需要网络。
        </p>
      </details>
      <details>
        <summary>清理学习数据</summary>
        <p>建议先导出备份。不会注销 QE 账号。</p>
        <div className="controls">
          <button
            className="plain"
            onClick={() => {
              if (
                confirm(
                  user
                    ? '清空当前账号的 Music Odyssey 学习记录？下次同步也会清空云端记录。'
                    : '清空游客学习记录？',
                )
              )
                handle(study.clear);
            }}
          >
            清空学习记录
          </button>
          {user && (
            <button
              className="plain"
              onClick={() => {
                if (confirm('丢弃本机当前账号未上传的学习记录并重新读取云端？')) study.discard();
              }}
            >
              丢弃本机副本并重新读取
            </button>
          )}
        </div>
      </details>
      {!!study.stars.length && (
        <details>
          <summary>收藏的知识与作品 · {study.stars.length}</summary>
          {study.stars.map((id) => (
            <p key={id}>
              <Link to={'/training/civilization?node=' + id}>{node(id)?.title ?? id}</Link> ·{' '}
              <button className="plain" onClick={() => study.toggleStar(id)}>
                取消收藏
              </button>
            </p>
          ))}
        </details>
      )}
    </section>
  );
}
let installPrompt: (Event & { prompt(): Promise<void> }) | null = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e as Event & { prompt(): Promise<void> };
  window.dispatchEvent(new Event('odyssey-install'));
});
