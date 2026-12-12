import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { z } from 'zod';
import { attemptSchema, summarize, type Attempt } from './practice';

const key = 'music-odyssey:study:v1';
const chapter = z.int().min(1).max(39);
const stateSchema = z.strictObject({
  lastChapterId: chapter.nullable(), bookmarkedIds: z.array(chapter),
  viewed: z.array(chapter), history: z.array(attemptSchema),
});
type State = z.output<typeof stateSchema>;
const initial: State = { lastChapterId: null, bookmarkedIds: [], viewed: [], history: [] };
const backup = z.strictObject({ version: z.literal(2), study: stateSchema });
export function parseBackup(input: string) {
  const { study } = backup.parse(JSON.parse(input));
  if (new Set(study.history.map(a => a.id)).size !== study.history.length) throw Error('重复作答 ID');
  return { ...study, history: study.history.sort((a,b) => a.at-b.at) };
}
function readStudy() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}');
    return { data: stateSchema.parse({ ...initial, ...saved }), failed: false };
  } catch {
    return { data: initial, failed: true };
  }
}
function combine(current: State, incoming: State): State {
  const history = new Map([...incoming.history,...current.history].map(a => [a.id,a]));
  return {
    lastChapterId: current.lastChapterId ?? incoming.lastChapterId,
    bookmarkedIds: [...new Set([...current.bookmarkedIds,...incoming.bookmarkedIds])],
    viewed: [...new Set([...current.viewed,...incoming.viewed])],
    history: [...history.values()].sort((a,b) => a.at-b.at),
  };
}
export function download(name: string, value: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value,null,2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name+'.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
const StudyContext = createContext<(State & {
  stats: ReturnType<typeof summarize>;
  rememberChapter(id: number): void;
  toggleBookmark(id: number): void;
  log(attempt: Attempt): void;
  restore(state: State, merge: boolean): void;
  exportStudy(): void;
}) | null>(null);

export function StudyProvider({ children }: { children: ReactNode }) {
  const [loaded] = useState(readStudy);
  const [study, setStudy] = useState(loaded.data);
  const [blocked, setBlocked] = useState(loaded.failed);
  const stats = useMemo(() => summarize(study.history), [study.history]);
  useEffect(() => {
    if (blocked) return;
    try { localStorage.setItem(key, JSON.stringify(study)); }
    catch { setBlocked(true); }
  }, [study,blocked]);
  const rememberChapter = useCallback((id: number) => {
    setStudy(current => ({ ...current, lastChapterId: id, viewed: [...new Set([...current.viewed,id])] }));
  }, []);
  function toggleBookmark(id: number) {
    setStudy(current => ({ ...current, bookmarkedIds: current.bookmarkedIds.includes(id)
      ? current.bookmarkedIds.filter(value => value !== id) : [...current.bookmarkedIds,id] }));
  }
  function log(attempt: Attempt) {
    setStudy(current => ({ ...current, history: [...current.history,attempt] }));
  }
  function restore(state: State, merge: boolean) {
    const next = merge ? combine(study,state) : state;
    localStorage.setItem(key, JSON.stringify(next));
    setStudy(next);
    setBlocked(false);
  }
  function exportStudy() { download('odyssey-study', { version: 2, study }); }
  return <StudyContext.Provider value={{ ...study, stats, rememberChapter, toggleBookmark, log, restore, exportStudy }}>
    {blocked && <p role="alert">本机记录读取或保存失败，本次变化仅保留在会话内。请在 My Progress 导出备份。</p>}
    {children}
  </StudyContext.Provider>;
}
export function useStudy() {
  const study = useContext(StudyContext);
  if (!study) throw new Error('StudyProvider is required');
  return study;
}
