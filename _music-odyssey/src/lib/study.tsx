import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { z } from 'zod';
import { summarize, type Attempt } from './practice';
import { useAccount, readRow, writeRow, HttpError } from './account';
import { baseline, combine, initial, pending, reconcile, stateSchema, type State } from './sync';

const guest = 'music-odyssey:study:v1';
const backup = z.strictObject({
  version: z.union([z.literal(2), z.literal(3)]),
  study: stateSchema.required({ history: true, viewed: true, bookmarkedIds: true, lastChapterId: true }),
});
export function parseBackup(input: string) {
  const { study } = backup.parse(JSON.parse(input));
  if (new Set(study.history.map((a) => a.id)).size !== study.history.length) throw Error('重复作答 ID');
  return { ...study, history: study.history.sort((a, b) => a.at - b.at || a.id.localeCompare(b.id)) };
}
type Cache = { state: State; base: ReturnType<typeof baseline>; synced?: string; asked?: boolean };
function load(key: string): Cache {
  const saved = JSON.parse(localStorage.getItem(key) ?? '{}');
  if (key === guest) return { state: stateSchema.parse(saved), base: baseline(initial) };
  const base = saved.base;
  if (base) {
    stateSchema.parse({ ...base, history: [], reports: {} });
    z.array(z.string()).parse(base.history);
    z.array(z.uuid()).parse(base.reports);
  }
  return { ...saved, state: stateSchema.parse(saved.state ?? {}), base: base ?? baseline(initial) };
}
export function download(name: string, value: unknown) {
  const text = typeof value === 'string';
  const url = URL.createObjectURL(
    new Blob([text ? value : JSON.stringify(value, null, 2)], {
      type: text ? 'text/markdown' : 'application/json',
    }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name + (text ? '.md' : '.json');
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function useStore() {
  const { user } = useAccount();
  const uid = user?.id;
  const key = uid ? 'music-odyssey:account:' + uid : guest;
  const [first] = useState(() => {
    try {
      return load(key);
    } catch {
      return null;
    }
  });
  const [cache, set] = useState<Cache>(first ?? { state: initial, base: baseline(initial) });
  const [blocked, block] = useState(!first);
  const [status, show] = useState('');
  const current = useRef(cache);
  const running = useRef(false);
  const active = useRef(true);
  const commit = useCallback(
    (next: Cache, force = false) => {
      if (!active.current) return;
      if (!blocked || force) {
        try {
          localStorage.setItem(key, JSON.stringify(uid ? next : next.state));
          block(false);
        } catch (e) {
          if (force) throw e;
          block(true);
        }
      }
      current.current = next;
      set(next);
    },
    [key, uid, blocked],
  );
  const update = useCallback(
    (change: (s: State) => State) => {
      const c = current.current;
      commit({ ...c, state: change(c.state) });
    },
    [commit],
  );
  const sync = useCallback(async () => {
    if (!uid || blocked || running.current || !active.current) return;
    if (!navigator.onLine) {
      show('离线 · 待同步');
      return;
    }
    running.current = true;
    show('同步中…');
    try {
      for (let tries = 0; tries < 3; tries++) {
        const row = await readRow(uid, 'study');
        if (!active.current) return;
        const c = current.current;
        const remote = row ? stateSchema.parse(row.payload) : initial;
        // A new device can have local work before its first successful read.
        if (!c.synced && row && remote.epoch !== c.base.epoch && c.state.epoch === c.base.epoch) {
          const joined = combine(remote, c.state);
          const result = pending(c.base, c.state) ? await writeRow(uid, 'study', joined, row.revision) : row;
          if (active.current) {
            const latest = current.current;
            const state = latest === c ? joined : combine(joined, latest.state);
            commit({ ...latest, state, base: baseline(joined), synced: result.updated_at });
            show('');
          }
          return;
        }
        const merged = reconcile(c.base, c.state, remote);
        try {
          const changed = !!pending(c.base, c.state);
          const result = changed ? await writeRow(uid, 'study', merged, row?.revision) : row;
          if (!active.current) return;
          const latest = current.current;
          const state = latest === c ? merged : reconcile(baseline(c.state), latest.state, merged);
          commit({ ...latest, state, base: baseline(merged), synced: new Date().toISOString() });
          show('');
          return;
        } catch (err) {
          if (!(err instanceof HttpError && err.status === 409)) throw err;
        }
      }
      throw Error('另一设备正在写入，请稍后同步。');
    } catch (e) {
      show(
        '同步失败 · ' +
          (e instanceof HttpError
            ? e.message
            : e instanceof Error && e.message.startsWith('云端')
              ? e.message
              : '请检查网络和登录状态。'),
      );
    } finally {
      running.current = false;
    }
  }, [uid, blocked, commit]);
  useEffect(() => {
    active.current = true;
    function resume() {
      if (!document.hidden) void sync();
    }
    function changed(e: StorageEvent) {
      if (e.key !== key || !e.newValue) return;
      try {
        const other = load(key);
        if (!pending(current.current.base, current.current.state) || !uid) {
          current.current = other;
          set(other);
        } else void sync();
      } catch {
        block(true);
      }
    }
    window.addEventListener('online', resume);
    window.addEventListener('storage', changed);
    document.addEventListener('visibilitychange', resume);
    void sync();
    return () => {
      active.current = false;
      window.removeEventListener('online', resume);
      window.removeEventListener('storage', changed);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [sync, key, uid]);
  const study = cache.state;
  const count = pending(cache.base, study);
  useEffect(() => {
    if (uid && count) {
      const timer = setTimeout(() => void sync(), 2200);
      return () => clearTimeout(timer);
    }
  }, [uid, study, count, sync]);
  const stats = useMemo(() => summarize(study.history), [study.history]);
  const rememberChapter = useCallback(
    (id: number, section = 'context') => {
      update((s) => ({ ...s, lastChapterId: id, section, viewed: [...new Set([...s.viewed, id])] }));
    },
    [update],
  );
  function restore(incoming: State, merge: boolean) {
    const c = current.current;
    const state = merge ? combine(c.state, incoming) : { ...incoming, epoch: crypto.randomUUID() };
    commit({ ...c, state }, true);
  }
  function importGuest(merge: boolean) {
    const c = current.current;
    commit({ ...c, asked: true, state: merge ? combine(c.state, load(guest).state) : c.state }, true);
  }
  function toggle<T>(items: T[], id: T) {
    return items.includes(id) ? items.filter((v) => v !== id) : [...items, id];
  }
  return {
    ...study,
    stats,
    rememberChapter,
    blocked,
    sync,
    importGuest,
    restore,
    needsChoice: !!uid && !cache.asked,
    synced: cache.synced,
    pending: count,
    status: blocked
      ? '本机存储异常'
      : !uid
        ? '游客 · 本机学习'
        : status || (count ? '待同步' : cache.synced ? '已同步' : '等待连接'),
    toggleBookmark: (id: number) => update((s) => ({ ...s, bookmarkedIds: toggle(s.bookmarkedIds, id) })),
    toggleStar: (id: string) => update((s) => ({ ...s, stars: toggle(s.stars, id) })),
    goal: (minutes: number) => update((s) => ({ ...s, minutes })),
    log: (a: Attempt) =>
      update((s) => (s.history.some((x) => x.id === a.id) ? s : { ...s, history: [...s.history, a] })),
    saveReport: (id: string, report: string, attempts: Attempt[]) =>
      update((s) => {
        const history = new Map([...s.history, ...attempts].map((a) => [a.id, a]));
        return {
          ...s,
          reports: { ...s.reports, [id]: report },
          history: [...history.values()].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id)),
        };
      }),
    clear: () => {
      restore(initial, false);
      for (const mode of ['mock', 'essay', 'score', 'listening'])
        localStorage.removeItem('odyssey-run:1:' + (uid ?? 'guest') + ':' + mode);
    },
    discard: () => {
      if (uid) {
        localStorage.removeItem(key);
        location.reload();
      }
    },
    exportStudy: () => download('odyssey-study', { version: 3, study }),
  };
}
const Context = createContext<ReturnType<typeof useStore> | null>(null);
export function StudyProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  return (
    <Context.Provider value={store}>
      {store.blocked && <p role="alert">本机记录读取或保存失败，请在 My Progress 导出备份。</p>}
      {children}
    </Context.Provider>
  );
}
export function useStudy() {
  const study = useContext(Context);
  if (!study) throw Error('StudyProvider required');
  return study;
}
