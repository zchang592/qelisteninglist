import { createContext, useContext, useEffect, useState, Fragment, type ReactNode } from 'react';
import { z } from 'zod';
import { SUPABASE_URL as host, SUPABASE_PUBLISHABLE_KEY as apikey } from '../../../assets/config.js';
import { randomAvatar } from '../../../assets/avatars.js';

const key = 'dmus-qe-admin-session-v1';
const sessionSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  expires_at: z.number(),
});
const userSchema = z.object({
  id: z.uuid(),
  email: z.string().optional(),
  user_metadata: z
    .object({
      display_name: z.string().optional().catch(undefined),
      avatar_key: z.string().optional().catch(undefined),
    })
    .default({}),
});
type User = z.infer<typeof userSchema>;
export class HttpError extends Error {
  constructor(public status: number) {
    super(
      status === 404
        ? '云端表或接口未启用。'
        : status === 409
          ? '云端版本已变化，请先重新读取。'
          : '请求失败 · ' + status,
    );
  }
}
async function request(path: string, body?: unknown, token?: string, method = body ? 'POST' : 'GET') {
  const response = await fetch(host + path, {
    method,
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
    headers: {
      apikey,
      'Content-Type': 'application/json',
      ...(path.startsWith('/rest/') ? { Prefer: 'return=representation' } : {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new HttpError(response.status);
  const raw = await response.text();
  return raw ? JSON.parse(raw) : null;
}
function session() {
  try {
    return sessionSchema.parse(JSON.parse(localStorage.getItem(key) ?? 'null'));
  } catch {
    return null;
  }
}
function save(data: Record<string, unknown>) {
  const before = subject();
  const expires_at = data.expires_at ?? Math.floor(Date.now() / 1000) + Number(data.expires_in ?? 3600);
  localStorage.setItem(key, JSON.stringify(sessionSchema.parse({ ...data, expires_at })));
  if (subject() !== before) sessionStorage.removeItem('music-odyssey:preview:1');
}
function subject() {
  try {
    const part = session()!.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return z.uuid().parse(JSON.parse(atob(part)).sub);
  } catch {
    return null;
  }
}
async function access(expected: string) {
  async function refresh() {
    const s = session();
    if (!s || subject() !== expected) throw Error('请重新登录');
    if (s.expires_at * 1000 > Date.now() + 60000) return s.access_token;
    const next = await request('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh_token });
    if (session()?.refresh_token !== s.refresh_token) throw Error('会话已改变');
    save(next);
    if (subject() !== expected) throw Error('账号已改变');
    return next.access_token as string;
  }
  return navigator.locks ? navigator.locks.request('odyssey-auth', refresh) : refresh();
}
export async function rest(uid: string, path: string, body?: unknown, method?: string) {
  const token = await access(uid);
  const result = await request('/rest/v1/' + path, body, token, method);
  if (subject() !== uid) throw Error('账号已切换');
  return result;
}
type Row = { payload: unknown; revision: number; updated_at: string };
export async function readRow(uid: string, table: 'study' | 'drafts'): Promise<Row | undefined> {
  return (
    await rest(uid, 'odyssey_' + table + '?user_id=eq.' + uid + '&select=payload,revision,updated_at')
  )[0];
}
export async function writeRow(
  uid: string,
  table: 'study' | 'drafts',
  payload: unknown,
  rev?: number,
): Promise<Row> {
  const suffix = rev ? '?user_id=eq.' + uid + '&revision=eq.' + rev : '';
  const [row] = await rest(uid, 'odyssey_' + table + suffix, { payload }, rev ? 'PATCH' : 'POST');
  if (!row) throw new HttpError(409);
  return row;
}
const callback = new URLSearchParams(location.hash.slice(1));
export const recovery = callback.get('type') === 'recovery' ? callback.get('access_token') : null;
const redirect = location.origin + import.meta.env.BASE_URL;
if (callback.has('access_token') || callback.has('error_description')) {
  history.replaceState(null, '', location.pathname + '#/progress');
}
export async function authenticate(mode: string, form: FormData) {
  const email = String(form.get('email') ?? '').trim(),
    password = form.get('password');
  if (mode === 'recover') {
    await request('/auth/v1/recover?redirect_to=' + encodeURIComponent(redirect), { email });
    return '请通过邮箱中的链接设置新密码。';
  }
  if (mode === 'reset' && recovery) {
    await request('/auth/v1/user', { password }, recovery, 'PUT');
    location.reload();
    return '';
  }
  const data =
    mode === 'signup'
      ? await request('/auth/v1/signup?redirect_to=' + encodeURIComponent(redirect), {
          email,
          password,
          data: {
            display_name: String(form.get('name')).trim(),
            invite_code: String(form.get('invite')).trim(),
            avatar_key: randomAvatar(),
          },
        })
      : await request('/auth/v1/token?grant_type=password', { email, password });
  if (!data?.access_token) return '请完成邮件确认，再用原账号登录。';
  save(data);
  location.reload();
  return '';
}
export async function signOut() {
  const token = session()?.access_token;
  localStorage.removeItem(key);
  sessionStorage.removeItem('music-odyssey:preview:1');
  localStorage.removeItem('odyssey-user');
  if (token)
    try {
      await request('/auth/v1/logout?scope=local', {}, token);
    } catch {
      /* device already signed out */
    }
  location.reload();
}
type Account = { user?: User; admin: boolean; error?: string };
const Context = createContext<Account>({ admin: false });
export const useAccount = () => useContext(Context);
const original = subject();
export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, set] = useState<Account | undefined>(original ? undefined : { admin: false });
  useEffect(() => {
    let alive = true;
    async function load() {
      if (subject() !== original) {
        location.reload();
        return;
      }
      if (!original) return;
      try {
        const profile = userSchema.parse(await request('/auth/v1/user', undefined, await access(original)));
        if (!alive) return;
        if (profile.id !== original || subject() !== original) throw Error('账号已改变');
        localStorage.setItem('odyssey-user', original);
        set({ user: profile, admin: false });
        const admin = await rest(original, 'rpc/am_i_qe_admin', {}).catch(() => false);
        if (alive && subject() === original) set({ user: profile, admin: admin === true });
      } catch (e) {
        if (!alive) return;
        const offline =
          !navigator.onLine && !(e instanceof HttpError) && localStorage.getItem('odyssey-user') === original;
        set({
          admin: false,
          user: offline ? { id: original, user_metadata: {} } : undefined,
          error: offline ? '离线使用本机账号记录' : '会话暂不可用，请联网后重新登录。当前为游客模式。',
        });
      }
    }
    function changed(e: StorageEvent) {
      if ((e.key === key || !e.key) && subject() !== original) {
        sessionStorage.removeItem('music-odyssey:preview:1');
        location.reload();
      }
    }
    void load();
    window.addEventListener('online', load);
    window.addEventListener('storage', changed);
    return () => {
      alive = false;
      window.removeEventListener('online', load);
      window.removeEventListener('storage', changed);
    };
  }, []);
  return account ? (
    <Context.Provider value={account}>
      <Fragment key={account.user?.id ?? 'guest'}>{children}</Fragment>
    </Context.Provider>
  ) : (
    <p className="container simple-page">正在连接 QE 账号…</p>
  );
}
