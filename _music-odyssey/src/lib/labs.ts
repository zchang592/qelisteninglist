import comparisons from '../data/comparisons.json';
import { z } from 'zod';
import { library, knowledge, eras, node, demonstration, relationships } from '../data';
import { rules, sections, type Ref } from '../data/model';
import { tasks, exact, shuffle, matches, type Attempt } from './practice';
import { tracks } from './recordings';
export type Kind = (typeof sections)[number];
export type Rules = z.output<typeof rules>;
export type Mode = 'listening' | 'score' | 'essay' | 'mock';
export const targets = [
  '作品',
  '作曲家',
  '时期',
  '体裁',
  '编制与音色',
  '调性与和声',
  '声音分析',
  'A/B 对照',
] as const;
export type Target = (typeof targets)[number];
type Clip = (typeof library.clips)[number];
export const recordings = library.clips.flatMap((c) => {
  const link = library.listening_links.find(
    (l) => l.id === c.linkId && l.mapping === 'confirmed' && l.catalog === 'qe',
  );
  if (!link || !tracks(link.catalogId)[c.part - 1]) return [];
  const work = node(link.workId);
  return [
    {
      ...c,
      qe: link.catalogId,
      work,
      excerpt: link.excerpt,
      composer: work.composerId ? node(work.composerId) : undefined,
    },
  ];
});
export function relatedAudio(id: string) {
  const neighbors = relationships.filter((r) => r.from === id || r.to === id).flatMap((r) => [r.from, r.to]);
  return recordings.find((r) => r.work.id === id || r.composer?.id === id || neighbors.includes(r.work.id));
}
const refSchema = z.object({
  sourceId: z.string(),
  locator: z.string().optional(),
  section: z.string().optional(),
  chapter: z.string().optional(),
  printPage: z.string().optional(),
  pdfPage: z.number().optional(),
  slide: z.number().optional(),
});
const audio = z.object({
  qe: z.int().min(1).max(160),
  part: z.int().positive(),
  start: z.number().nonnegative(),
  end: z.number().positive(),
  version: z.string(),
  clip: z.string(),
});
export type Audio = z.output<typeof audio>;
const problem = z.object({
  id: z.string(),
  kind: z.enum(sections),
  ids: z.array(z.string()).min(1),
  prompt: z.string(),
  answer: z.string(),
  why: z.string(),
  refs: z.array(refSchema),
  level: z.int(),
  aliases: z.array(z.string()).optional(),
  hints: z.array(z.string()).default([]),
  category: z.string(),
  audio: z.array(audio).default([]),
  asset: z
    .string()
    .regex(/^scores\/[\w-]+\.(png|jpg|webp|pdf)$/)
    .optional(),
  max: z.number().positive(),
  chapter: z.number(),
  era: z.string(),
  sources: z.array(z.string()),
  evidence: z.array(z.object({ title: z.string(), note: z.string() })).default([]),
  rubric: z.array(z.string()).default([]),
});
export type Problem = z.output<typeof problem>;
function make(
  q: Pick<Problem, 'id' | 'kind' | 'ids' | 'prompt' | 'answer' | 'why' | 'refs' | 'level'> & Partial<Problem>,
): Problem {
  const n = node(q.ids[0]);
  const sources = [
    ...new Set(
      q.refs.map((r) => {
        const s = library.sources.find((s) => s.id === r.sourceId);
        return [
          s?.title ?? r.sourceId,
          s?.edition,
          r.chapter && 'Ch. ' + r.chapter,
          r.printPage && 'p. ' + r.printPage,
          r.section,
          r.locator,
        ]
          .filter(Boolean)
          .join(' · ');
      }),
    ),
  ];
  return {
    ...q,
    evidence: q.ids.map((id) => ({ title: node(id).title, note: node(id).note })),
    max: 10,
    chapter: n.chapterIds[0],
    era: n.eraIds[0],
    sources,
    category: q.category ?? q.kind,
    audio: q.audio ?? [],
    hints: q.hints ?? [],
    rubric: q.rubric ?? [],
  };
}
function aliases(n: (typeof knowledge)[number]) {
  return [n.title, n.titleZh ?? '', ...(n.aliases ?? [])].filter(Boolean);
}
export function sound(c: Clip & { qe: number }, offset: number, duration: number): Audio | undefined {
  const track = tracks(c.qe)[c.part - 1];
  const start = c.start + offset,
    end = Math.min(c.end ?? track.duration, start + duration);
  if (start >= end) return;
  return {
    qe: c.qe,
    part: c.part,
    clip: c.id,
    start,
    end,
    version: track.src.split('/assets/audio/')[0].split('/').pop()!,
  };
}
export function listeningBank(target: Target, offset: number, duration: number, nawm: boolean) {
  const result: Problem[] = [];
  for (const c of recordings) {
    if (nawm && !c.nawmLinkId) continue;
    const audio = sound(c, offset, duration);
    if (!audio) continue;
    const w = c.work,
      author = c.composer;
    const era = eras.find((e) => w.eraIds.includes(e.id))!;
    const track = tracks(c.qe)[c.part - 1];
    const title = w.title + ' · ' + c.excerpt + (track.name ? ' · ' + track.name : '');
    const why = [author?.title, title, era.titleZh, '全曲提示（可能在片段之外）', c.cue ?? w.listening]
      .filter(Boolean)
      .join(' · ');
    const common = {
      ids: [w.id, ...(author ? [author.id] : [])],
      audio: [audio],
      refs: c.refs,
      why,
      level: c.difficulty,
      category: c.feature ?? 'Listening',
      hints: [c.cue ?? w.listening ?? w.note],
    };
    let answer = w.title,
      names: string[] | undefined = [...aliases(w), ...(track.titleAliases ?? []), c.excerpt];
    if (target === '作曲家') {
      if (!author) continue;
      answer = author.title;
      names = aliases(author);
    }
    if (target === '时期') {
      answer = era.title;
      names = [era.title, era.titleZh, era.shortTitle];
    }
    if (target === '体裁' || target === '编制与音色' || target === '调性与和声') {
      const point = target === '体裁' ? c.genre : target === '编制与音色' ? c.forces : c.harmony;
      if (!point) continue;
      answer = point;
      names = undefined;
      common.category = target;
    }
    if (target === '声音分析') {
      if (!c.cue && !w.listening) continue;
      answer = c.cue ?? w.listening!;
      names = undefined;
    }
    if (target === 'A/B 对照') continue;
    result.push(
      make({
        ...common,
        id: 'audio/' + target + '/' + c.id,
        kind: 'Listening',
        answer,
        aliases: names,
        prompt:
          !names && target !== '声音分析'
            ? '分析这段音乐的' + target + '，写出听到的证据和仍需查证的判断。'
            : target === '声音分析'
              ? '用两项可听证据说明你的判断，指出片段中实际听到的节奏、织体、编制或声部关系。'
              : '请辨认' + target + (target === '时期' ? '（按教材六大时期）' : '') + '。',
      }),
    );
  }
  if (target === 'A/B 对照') {
    for (const [a, b] of comparisons) {
      const pair = shuffle(recordings.filter((c) => [a, b].includes(c.id) && (!nawm || c.nawmLinkId)));
      const audio = pair.flatMap((c) => sound(c, offset, duration) ?? []);
      if (audio.length !== 2) continue;
      result.push(
        make({
          id: 'pair/' + a + '/' + b,
          kind: 'Listening',
          ids: [...new Set(pair.map((c) => c.work.id))],
          prompt: '分别辨认 A、B，比较节奏、音色或织体。哪项证据最能区分两者？',
          audio,
          level: 3,
          category: 'A/B',
          refs: pair.flatMap((c) => c.refs),
          answer: pair.map((c) => c.work.title + ' · ' + c.excerpt).join(' / '),
          why: pair.map((c) => c.cue).join(' / '),
        }),
      );
    }
  }
  return result;
}
export function scoreBank() {
  return library.scores.map((s) => {
    const c = recordings.find((r) => r.id === s.clipId);
    return make({
      id: 'score/' + s.id,
      kind: 'Score',
      category: s.asset ? 'Score' : 'Score Clues',
      prompt: s.prompt,
      ids: s.knowledgeIds,
      level: s.difficulty,
      answer: s.answer,
      why: [s.location, s.credit, s.license].filter(Boolean).join(' · '),
      asset: s.asset,
      hints: s.clues,
      refs: s.refs,
      audio: c ? [sound(c, 0, 30)!] : [],
    });
  });
}
export function writingBank() {
  const manual = library.questions
    .filter((q) => !['Listening', 'Score', 'Identification'].includes(q.type))
    .map((q) => {
      const kind =
        q.type === 'Why' || q.type === 'How' || q.type === 'Short answer' ? 'Short Answer' : (q.type as Kind);
      return make({
        id: 'manual/' + q.id,
        kind,
        category: q.type,
        ids: q.knowledgeIds,
        prompt: q.prompt,
        answer: q.answer,
        why: q.explanation,
        level: q.difficulty,
        refs: q.refs,
        rubric: q.rubric,
        hints: q.clues,
      });
    });
  const definitions = knowledge
    .filter((n) => ['Genre', 'Technique', 'Concept'].includes(n.type))
    .map((n) =>
      make({
        id: 'define/' + n.id,
        kind: 'Definition',
        ids: [n.id],
        prompt: '界定 ' + n.title + '，并说明它在音乐史上的应用或语境。',
        answer: n.note,
        why: n.points?.join(' · ') ?? n.titleZh ?? '',
        refs: n.refs,
        level: n.difficulty,
      }),
    );
  return [...manual, ...definitions];
}
export function bank(seconds: number, target: Target = '作品', offset = 0, nawm = false) {
  const memory = tasks
    .filter((q) => q.id.startsWith('author/') || q.id.startsWith('date/'))
    .map((q) => {
      const isDate = q.id.startsWith('date/');
      return make({
        id: q.id,
        kind: isDate ? 'Recall' : 'Matching',
        ids: q.ids,
        prompt: q.prompt,
        answer: q.answer,
        why: q.explanation,
        refs: q.refs,
        aliases: isDate ? [q.answer] : aliases(node(q.ids[1])),
        level: q.difficulty,
      });
    });
  return [...memory, ...writingBank(), ...scoreBank(), ...listeningBank(target, offset, seconds, nawm)];
}
export function chronology(pool: typeof knowledge) {
  const result: Problem[] = [];
  for (const kind of ['birth', 'composition', 'premiere', 'event', 'publication'] as const) {
    const items = shuffle(pool.filter((n) => exact(n)?.kind === kind));
    while (items.length > 1) {
      const a = items.pop()!,
        idx = items.findIndex((n) => exact(n)!.year !== exact(a)!.year);
      if (idx < 0) break;
      const b = items.splice(idx, 1)[0];
      const first = exact(a)!.year < exact(b)!.year ? a : b;
      result.push(
        make({
          id: 'chronology/' + [a.id, b.id].sort().join('/'),
          kind: 'Chronology',
          ids: [a.id, b.id],
          level: Math.max(a.difficulty, b.difficulty),
          prompt:
            '按' +
            { birth: '出生', composition: '创作', premiere: '首演', event: '发生', publication: '出版' }[
              kind
            ] +
            '年判断哪项更早？ A · ' +
            a.title +
            '   B · ' +
            b.title,
          answer: first.title,
          aliases: [first === a ? 'A' : 'B', ...aliases(first)],
          why: [a, b].map((n) => n.title + ' · ' + exact(n)!.year).join(' / '),
          refs: [...a.refs, ...b.refs],
        }),
      );
    }
  }
  return result;
}
export function eligible(q: Problem) {
  return (
    !q.ids.some((id) => !node(id) || demonstration(node(id))) &&
    !q.refs.some((r) => library.sources.find((s) => s.id === r.sourceId)?.type === 'demo')
  );
}
const response = z.object({
  text: z.string().default(''),
  plays: z.array(z.int()).default([]),
  elapsed: z.number().default(0),
  skip: z.boolean().optional(),
  reveal: z.boolean().optional(),
  score: z.number().min(0).optional(),
  comment: z.string().optional(),
  ratings: z.array(z.string()).optional(),
  hints: z.number().default(0),
});
export type Response = z.output<typeof response>;
export const blank = () => response.parse({});
export const paperSchema = z
  .object({
    id: z.uuid(),
    version: z.literal(1),
    catalog: z.string(),
    mode: z.enum(['mock', 'listening', 'score', 'essay']),
    practice: z.boolean(),
    demo: z.boolean(),
    started: z.number(),
    until: z.number(),
    paused: z.number().optional(),
    ended: z.number().optional(),
    final: z.number().optional(),
    index: z.int().nonnegative(),
    questions: z.array(problem).min(1),
    answers: z.array(response),
    rules,
    plan: z.boolean().default(false),
  })
  .refine((p) => p.questions.length === p.answers.length && p.index < p.questions.length);
export type Paper = z.output<typeof paperSchema>;
export function decode(text: string) {
  try {
    return paperSchema.parse(JSON.parse(text));
  } catch {
    return undefined;
  }
}
export function grade(q: Problem, a: Response) {
  if (a.skip) return undefined;
  if (a.score !== undefined) return Math.min(q.max, a.score);
  if (q.aliases) return matches(a.text, q.aliases) ? q.max : 0;
  return undefined;
}
export function totals(p: Paper) {
  let max = 0,
    earned = 0,
    pending = 0,
    graded = 0;
  p.questions.forEach((q, i) => {
    const a = p.answers[i];
    if (a.skip) return;
    max += q.max;
    const value = grade(q, a);
    if (value === undefined) pending++;
    else {
      earned += value;
      graded += q.max;
    }
  });
  return { max, earned, pending, graded };
}
export function attempts(p: Paper): Attempt[] {
  if (!p.final) return [];
  return p.questions.flatMap((q, i) => {
    const a = p.answers[i],
      score = grade(q, a);
    if (score === undefined) return [];
    const ratio = score / q.max;
    return [
      {
        id: p.id.slice(0, -4) + i.toString(16).padStart(4, '0'),
        ids: q.ids,
        item: q.id,
        grade: ratio >= 0.9 ? 'Easy' : ratio >= 0.65 ? 'Good' : ratio > 0 ? 'Hard' : 'Again',
        at: p.ended! + i,
        seconds: Math.min(86400, Math.round(a.elapsed / 1000)),
        points: Math.round(100 * ratio),
        game: p.mode,
        demo: p.demo,
      } as Attempt,
    ];
  });
}
export const words = (s: string) =>
  (s.match(/[\u3400-\u9fff]/g)?.length ?? 0) +
  (s.replace(/[\u3400-\u9fff]/g, ' ').match(/[\p{L}\p{N}]+/gu)?.length ?? 0);
export function reportText(p: Paper, missed = false) {
  const t = totals(p);
  return [
    '# Music Odyssey · ' + p.mode + ' · ' + new Date(p.started).toLocaleString(),
    p.catalog +
      ' · ' +
      (p.final ? '已确认' : '待确认') +
      ' · ' +
      t.earned +
      ' / ' +
      t.graded +
      ' · 待评 ' +
      t.pending,
    ...p.questions.flatMap((q, i) => {
      const a = p.answers[i],
        value = grade(q, a);
      if (missed && (value === undefined || value === q.max)) return [];
      return [
        '## ' + (i + 1) + ' · ' + q.kind + ' · ' + q.prompt,
        a.text,
        '参考要点 · ' + q.answer,
        q.why,
        q.sources.join(' / '),
        '得分 · ' + (a.skip ? '跳过' : (value ?? '待评')) + ' / ' + q.max,
        (a.ratings ?? []).join(' · '),
        a.comment ?? '',
      ];
    }),
  ].join('\n\n');
}
