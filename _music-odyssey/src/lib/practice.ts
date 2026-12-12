import { z } from 'zod';
import { demonstration, knowledge, library, node, relationships } from '../data';
import type { Knowledge, Ref } from '../data/model';

export const grades = ['Again','Hard','Good','Easy'] as const;
export type Grade = typeof grades[number];
export const labels = { Again: '完全不会', Hard: '部分掌握', Good: '基本掌握', Easy: '稳定掌握' };
export const modes = { memory: 'Memory Cards', detective: 'Music Detective', timeline: 'Timeline Challenge' };
const timestamp = z.int().min(0).max(8640000000000000);
export const attemptSchema = z.strictObject({
  id: z.uuid(), ids: z.array(z.string().min(1)).min(1), item: z.string().min(1),
  grade: z.enum(grades), at: timestamp, seconds: z.int().min(0).max(86400),
  points: z.int().min(0).max(100), game: z.enum(['memory','detective','timeline']),
  demo: z.boolean(), daily: z.uuid().optional(),
});
export type Attempt = z.infer<typeof attemptSchema>;
export interface Recall {
  at: number; due: number; streak: number; lapses: number; days: number; grade: Grade;
}
export const day = 86400000;
export const passed = (grade: Grade) => grade === 'Good' || grade === 'Easy';
export function schedule(previous: Recall | undefined, grade: Grade, at: number): Recall {
  const last = previous?.days ?? 0;
  const days = {
    Again: 0, Hard: Math.max(1, Math.floor(last / 2)),
    Good: Math.max(1, Math.ceil(last * 2)), Easy: Math.max(3, Math.ceil(last * 3)),
  }[grade];
  return {
    at, due: at + (days ? days * day : 600000), grade, days,
    streak: passed(grade) ? (previous?.streak ?? 0) + 1 : 0,
    lapses: (previous?.lapses ?? 0) + Number(grade === 'Again'),
  };
}
export function summarize(history: Attempt[]) {
  const nodes = new Map<string, Recall>();
  const items = new Map<string, Recall>();
  for (const event of history) {
    const prefix = event.demo ? 'demo/' : 'study/';
    for (const id of new Set(event.ids)) {
      const key = prefix + id;
      nodes.set(key, schedule(nodes.get(key), event.grade, event.at));
    }
    const key = prefix + event.item;
    items.set(key, schedule(items.get(key), event.grade, event.at));
  }
  return { nodes, items };
}
export function progressKey(item: Knowledge) {
  return (demonstration(item) ? 'demo/' : 'study/') + item.id;
}
export function mastery(record?: Recall) {
  if (!record) return '未学习';
  return record.streak >= 3 && record.due > Date.now() ? '已掌握' : '学习中';
}
export function risk(record?: Recall) {
  if (!record) return '未训练';
  if (record.grade === 'Again' || record.due <= Date.now()) return '高风险';
  return mastery(record) === '已掌握' ? '低风险' : '待巩固';
}
export function normalize(value: string) {
  return value.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{P}\p{Z}\s]/gu, '');
}
export function matches(input: string, names: string[]) {
  return !!normalize(input) && names.some(name => normalize(name) === normalize(input));
}
export function shuffle<T>(entries: T[]) {
  const copy = [...entries];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export type Task = {
  id: string; ids: string[]; prompt: string; answer: string; explanation: string; difficulty: number;
  refs: Ref[]; aliases?: string[]; clues?: string[];
};
export const dates = { birth: '出生', composition: '创作', premiere: '首演', publication: '出版', event: '事件', death: '逝世' };
export function exact(item: Knowledge) {
  return !item.disputed && item.date?.precision === 'exact' ? item.date : undefined;
}
export function generateTasks() {
  const tasks: Task[] = library.questions.map(q => ({...q, id: 'manual/'+q.id, ids: q.knowledgeIds}));
  for (const item of knowledge) {
    const { id, title, difficulty, refs, note, clues } = item;
    const common = { ids: [id], difficulty, refs, explanation: note };
    tasks.push({ ...common, id: 'define/'+id, prompt: '回忆要点 · '+title, answer: note,
      explanation: item.points?.join(' · ') ?? '' });
    if (clues) tasks.push({ ...common, id: 'identify/'+id, prompt: '根据线索辨认 '+item.type, clues,
      answer: title, aliases: [item.titleZh ?? '', ...item.aliases ?? []] });
    const date = exact(item);
    if (date) tasks.push({ ...common, id: 'date/'+id, prompt: title+' · '+dates[date.kind]+'年份？', answer: String(date.year) });
    if (item.composerId) {
      const person = node(item.composerId);
      const link = { ...common, ids: [item.id,person.id], refs: [...refs,...person.refs] };
      tasks.push({ ...link, id: 'author/'+id, prompt: title+' 的作曲家？', answer: person.title });
      tasks.push({ ...link, id: 'work/'+id, prompt: person.title+' · '+note+' 请回忆作品名。', answer: title });
    }
  }
  for (const edge of relationships) {
    const from = node(edge.from);
    const to = node(edge.to);
    tasks.push({ id: 'edge/'+edge.id, ids: [from.id,to.id], difficulty: Math.max(from.difficulty,to.difficulty),
      prompt: from.title+' 与 '+to.title+' 如何联系？', answer: edge.note, refs: edge.refs,
      explanation: (edge.basis === 'study' ? '学习关联 · ' : '史实关联 · ')+edge.kind });
  }
  return tasks;
}
export const tasks = generateTasks();
export function rank(record?: Recall) {
  if (!record) return 2;
  if (!passed(record.grade)) return 0;
  return record.due <= Date.now() ? 1 : 3;
}
export function ordered(items: Task[], stats: ReturnType<typeof summarize>['items']) {
  return shuffle(items).sort((a,b) => {
    const score = (q: Task) => rank(stats.get((demonstration(node(q.ids[0])) ? 'demo/' : 'study/')+q.id));
    return score(a)-score(b);
  });
}
