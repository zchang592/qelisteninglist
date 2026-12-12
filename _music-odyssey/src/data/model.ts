import { z } from 'zod';

const text = z.string().trim().min(1);
const id = text.regex(/^[a-z0-9][a-z0-9._-]*$/);
const chapterId = z.int().min(1).max(39);
const year = z.int().min(-50000).max(9999);
const status = z.enum(['draft','reviewed','published']);
const ref = z.strictObject({
  sourceId: id, chapter: text.optional(), section: text.optional(), printPage: text.optional(),
  pdfPage: z.int().positive().optional(), slide: z.int().positive().optional(), locator: text.optional(),
});
const metadata = { status, refs: z.array(ref).min(1) };
const dateKind = z.enum(['birth','death','composition','premiere','publication','event']);
const date = z.discriminatedUnion('precision', [
  z.strictObject({ kind: dateKind, precision: z.literal('exact'), year }),
  z.strictObject({ kind: dateKind, precision: z.literal('circa'), year }),
  z.strictObject({ kind: dateKind, precision: z.literal('range'), year, end: year }),
  z.strictObject({ kind: dateKind, precision: z.literal('unknown') }),
]);
export const sections=['Recall','Definition','Chronology','Matching','Comparison','Listening','Score','Short Answer','Essay'] as const;
export const sectionSpec=z.strictObject({kind:z.enum(sections),count:z.int().min(1).max(40),weight:z.int().min(1).max(100)});
export const rules=z.strictObject({
  minutes:z.int().min(1).max(240),plays:z.int().min(1).max(10),
  seconds:z.int().min(5).max(300),back:z.boolean(),pause:z.boolean(),
});
export const entities = {
  sources: z.strictObject({
    id, status, title: text, type: z.enum(['course','textbook','listening','supplement','demo']),
    visibility: z.enum(['public','private']), authors: text.optional(), edition: text.optional(),
    year: year.optional(), url: z.url({ protocol: /^https$/ }).optional(),
  }),
  chapters: z.strictObject({
    id: chapterId, ...metadata, title: text.optional(), titleZh: text.optional(), context: text,
    sections: z.array(z.strictObject({ heading: text, body: text, refs: metadata.refs })).optional(),
  }),
  knowledge: z.strictObject({
    id, ...metadata, type: z.enum(['Composer','Performer','Work','Genre','Technique','Concept','Event','Institution']),
    title: text, titleZh: text.optional(), aliases: z.array(text).optional(), note: text,
    chapterIds: z.array(chapterId).min(1), eraIds: z.array(id).min(1), tags: z.array(text).optional(),
    priority: z.enum(['remember','understand','identify','extend']).optional(), points: z.array(text).optional(),
    composerId: id.optional(), genre: text.optional(), instrumentation: text.optional(), dates: text.optional(),
    date: date.optional(), disputed: z.boolean().optional(), difficulty: z.int().min(1).max(3),
    clues: z.array(text).min(2).optional(), listening: text.optional(),
  }),
  relationships: z.strictObject({
    id, ...metadata, from: id, to: id, kind: text, note: text, basis: z.enum(['historical','study']),
  }),
  questions: z.strictObject({
    id, ...metadata, type: z.enum(['Recall','Definition','Identification','Comparison','Why','How','Listening','Score','Short answer','Essay']),
    rubric:z.array(text).optional(), prompt: text, answer: text, aliases: z.array(text).optional(), explanation: text,
    knowledgeIds: z.array(id).min(1), difficulty: z.int().min(1).max(3), clues: z.array(text).min(2).optional(),
  }),
  clips:z.strictObject({
    id,...metadata,linkId:id,part:z.int().positive(),nawmLinkId:id.optional(),
    start:z.number().nonnegative().default(0),end:z.number().positive().optional(),
    feature:text.optional(),cue:text.optional(),genre:text.optional(),forces:text.optional(),harmony:text.optional(),difficulty:z.int().min(1).max(3),
  }),
  scores:z.strictObject({
    id,...metadata,knowledgeIds:z.array(id).min(1),prompt:text,answer:text,clues:z.array(text),
    asset:text.regex(/^scores\/[a-zA-Z0-9_-]+\.(png|jpg|webp|pdf)$/).optional(),
    license:z.enum(['public-domain','CC0','CC-BY']).optional(),credit:text.optional(),
    location:text,clipId:id.optional(),difficulty:z.int().min(1).max(3),
  }),
  templates:z.strictObject({
    id,...metadata,title:text,sections:z.array(sectionSpec).min(1),rules,
    chapterIds:z.array(chapterId).optional(),eraIds:z.array(id).optional(),level:z.int().min(1).max(3).optional()
  }),
  listening_links: z.strictObject({
    id, ...metadata, workId: id, catalog: z.enum(['qe','nawm8']), catalogId: z.int().positive(),
    mapping: z.enum(['pending','confirmed','unmatched']), excerpt: text, recordingRef: text.optional(),
  }),
};
export const packSchema = z.strictObject({
  schema_version: z.literal('1.0'), package_id: id,
  sources: z.array(entities.sources).default([]), chapters: z.array(entities.chapters).default([]),
  knowledge: z.array(entities.knowledge).default([]), relationships: z.array(entities.relationships).default([]),
  clips:z.array(entities.clips).default([]),scores:z.array(entities.scores).default([]),
  templates:z.array(entities.templates).default([]),
  questions: z.array(entities.questions).default([]), listening_links: z.array(entities.listening_links).default([]),
});
export type Pack = z.output<typeof packSchema>;
export type Knowledge = Pack['knowledge'][number];
export type Ref = z.output<typeof ref>;
export type Edge = Pack['relationships'][number];
