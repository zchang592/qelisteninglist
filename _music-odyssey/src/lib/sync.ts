import { z } from 'zod';
import { attemptSchema } from './practice';
const chapter = z.int().min(1).max(39);
export const stateSchema = z.strictObject({
  lastChapterId: chapter.nullable().default(null),
  bookmarkedIds: z.array(chapter).default([]),
  viewed: z.array(chapter).default([]),
  history: z.array(attemptSchema).default([]),
  stars: z.array(z.string()).default([]),
  section: z.string().default('context'),
  minutes: z.int().min(1).max(180).default(15),
  epoch: z.string().default('initial'),
  reports: z.record(z.uuid(), z.string()).default({}),
  version: z.literal(3).default(3),
});
export type State = z.output<typeof stateSchema>;
export const initial = stateSchema.parse({});
export const baseline = (s: State) => ({
  ...s,
  history: s.history.map((a) => a.id),
  reports: Object.keys(s.reports),
});
type Base = ReturnType<typeof baseline>;
export function pending(base: Base, s: State) {
  const seen = new Set(base.history);
  return (
    s.history.filter((a) => !seen.has(a.id)).length +
    Object.keys(s.reports).filter((k) => !base.reports.includes(k)).length +
    (['lastChapterId', 'section', 'minutes', 'viewed', 'stars', 'bookmarkedIds', 'epoch'] as const).filter(
      (k) => JSON.stringify(s[k]) !== JSON.stringify(base[k]),
    ).length
  );
}
function patchSet<T>(old: T[], mine: T[], remote: T[]) {
  const merged = new Set(remote);
  for (const key of old) if (!mine.includes(key)) merged.delete(key);
  for (const key of mine) if (!old.includes(key)) merged.add(key);
  return [...merged];
}
// Three-way merge. An unchanged stale device never re-adds a removed favorite.
export function reconcile(base: Base, mine: State, remote: State): State {
  if (mine.epoch !== base.epoch) {
    if (remote.epoch !== base.epoch && remote.epoch !== mine.epoch)
      throw Error('云端也已重置，请导出本机备份后重新读取。');
    return mine;
  }
  if (remote.epoch !== base.epoch) {
    if (pending(base, mine)) throw Error('云端已重置，待上传资料已保留。请先导出备份。');
    return remote;
  }
  const history = new Map([...mine.history, ...remote.history].map((a) => [a.id, a]));
  const moved = mine.lastChapterId !== base.lastChapterId || mine.section !== base.section;
  return {
    ...remote,
    history: [...history.values()].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id)),
    bookmarkedIds: patchSet(base.bookmarkedIds, mine.bookmarkedIds, remote.bookmarkedIds),
    stars: patchSet(base.stars, mine.stars, remote.stars),
    viewed: [...new Set([...remote.viewed, ...mine.viewed])],
    lastChapterId: moved ? mine.lastChapterId : remote.lastChapterId,
    section: moved ? mine.section : remote.section,
    minutes: mine.minutes !== base.minutes ? mine.minutes : remote.minutes,
    reports: { ...mine.reports, ...remote.reports },
  };
}
export function combine(current: State, incoming: State) {
  const combined = reconcile(
    baseline(initial),
    { ...current, epoch: initial.epoch },
    { ...incoming, epoch: initial.epoch },
  );
  return { ...combined, epoch: current.epoch };
}
