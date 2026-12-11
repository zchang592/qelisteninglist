import eraRecords from './eras.json';
import chapterRecords from './chapters.json';
import composerRecords from './composers.json';
import workRecords from './works.json';
import conceptRecords from './concepts.json';
import relationshipRecords from './relationships.json';
import questionRecords from './questions.json';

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

interface KnowledgeEntry {
  id: string;
  title: string;
  note: string;
  chapterIds: number[];
  references?: Reference[];
}

export interface Composer extends KnowledgeEntry {
  dates: string;
}

export interface Work extends KnowledgeEntry {
  composerId: string;
  dates: string;
  qeWorkId?: number;
  nawmNumber?: string;
}

export interface Concept extends KnowledgeEntry {
  kind: 'Technique' | 'Concept';
}

export interface Relationship {
  id: string;
  from: string;
  to: string;
  kind: string;
  note: string;
}

export const eras: Era[] = eraRecords;
export const chapters: Chapter[] = chapterRecords;
export const composers: Composer[] = composerRecords;
export const works: Work[] = workRecords;
export const concepts: Concept[] = conceptRecords.map((entry) => ({
  ...entry,
  kind: entry.kind === 'Technique' ? 'Technique' : 'Concept',
}));
export const relationships: Relationship[] = relationshipRecords;
export const questions = questionRecords;

export function chaptersIn(era: Era) {
  return chapters.filter((chapter) => chapter.eraId === era.id);
}

export function chapterAt(id: number) {
  return chapters.find((chapter) => chapter.id === id);
}

export const chapterPath = (id: number) => '/chapters/' + id;
export const eraPath = (era: Era) => '/eras/' + era.id;
export const chapterNumber = (id: number) => String(id).padStart(2, '0');
