import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { chapterAt } from '../data';

const key = 'music-odyssey:study:v1';

interface StudyState {
  lastChapterId: number | null;
  bookmarkedIds: number[];
}

function isChapterId(value: unknown): value is number {
  return typeof value === 'number' && Boolean(chapterAt(value));
}

function readStudy(): StudyState {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}');
    return {
      lastChapterId: isChapterId(saved?.lastChapterId) ? saved.lastChapterId : null,
      bookmarkedIds: Array.isArray(saved?.bookmarkedIds)
        ? [...new Set<number>(saved.bookmarkedIds.filter(isChapterId))]
        : [],
    };
  } catch {
    return { lastChapterId: null, bookmarkedIds: [] };
  }
}

const StudyContext = createContext<(StudyState & {
  rememberChapter(id: number): void;
  toggleBookmark(id: number): void;
}) | null>(null);

export function StudyProvider({ children }: { children: ReactNode }) {
  const [study, setStudy] = useState(readStudy);

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(study));
    } catch {
      // Reading and bookmarking remain available for the current session.
    }
  }, [study]);

  const rememberChapter = useCallback((id: number) => {
    setStudy((current) => current.lastChapterId === id ? current : { ...current, lastChapterId: id });
  }, []);

  function toggleBookmark(id: number) {
    setStudy((current) => ({
      ...current,
      bookmarkedIds: current.bookmarkedIds.includes(id)
        ? current.bookmarkedIds.filter((value) => value !== id)
        : [...current.bookmarkedIds, id],
    }));
  }

  return <StudyContext.Provider value={{ ...study, rememberChapter, toggleBookmark }}>
    {children}
  </StudyContext.Provider>;
}

export function useStudy() {
  const study = useContext(StudyContext);
  if (!study) throw new Error('StudyProvider is required');
  return study;
}
