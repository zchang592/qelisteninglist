import eraRecords from './eras.json';
import chapterRecords from './chapters.json';
import { loadLibrary, previewActive } from './import';
import type { Knowledge, Pack } from './model';

export interface Era {
  id: string;
  roman: string;
  title: string;
  shortTitle: string;
  titleZh: string;
  dates: string;
  firstChapter: number;
  lastChapter: number;
  summary: string;
}

export interface Reference {
  label: string;
  pages?: string;
}

export interface HistoricalEvent {
  date: string;
  title: string;
  note: string;
}

export interface Chapter {
  id: number;
  eraId: string;
  title: string;
  context?: string;
  events?: HistoricalEvent[];
  references?: Reference[];
}

export const library: Pack = loadLibrary();
export const eras: Era[] = eraRecords;
export const knowledge = library.knowledge;
export const composers = knowledge.filter(item => item.type === 'Composer');
export const concepts = knowledge.filter(item => ['Genre','Technique','Concept'].includes(item.type))
  .map(item => ({ ...item, kind: item.type === 'Technique' ? 'Technique' : 'Concept' }));
export const works = knowledge.filter(item => item.type === 'Work').map(item => {
  const links = library.listening_links.filter(link => link.workId === item.id && link.mapping === 'confirmed');
  return { ...item, qeWorkId: links.find(link => link.catalog === 'qe')?.catalogId,
    nawmNumber: links.find(link => link.catalog === 'nawm8')?.catalogId };
});
export type Work = typeof works[number];
export const relationships = library.relationships;
export const chapters: Chapter[] = chapterRecords.map(chapter => ({
  ...chapter,
  ...library.chapters.find(record => record.id === chapter.id),
  events: knowledge.filter(item => item.type === 'Event' && item.chapterIds.includes(chapter.id))
    .map(item => ({ date: item.dates ?? '待确认', title: item.title, note: item.note })),
}));
export function node(id: string): Knowledge {
  return knowledge.find(item => item.id === id)!;
}
export function demonstration(entry: Pick<Knowledge,'refs'>) {
  return previewActive || entry.refs.some(ref => ref.sourceId === 'demo');
}
export function chaptersIn(era: Era) {
  return chapters.filter((chapter) => chapter.eraId === era.id);
}

export function chapterAt(id: number) {
  return chapters.find((chapter) => chapter.id === id);
}

export const chapterPath = (id: number) => '/chapters/' + id;
export const eraPath = (era: Era) => '/eras/' + era.id;
export const chapterNumber = (id: number) => String(id).padStart(2, '0');
