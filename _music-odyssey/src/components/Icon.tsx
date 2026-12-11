import type { ReactNode } from 'react';

const strokes = {
  right: <><path d="M4 12h15"/><path d="m13 6 6 6-6 6"/></>,
  left: <><path d="M20 12H5"/><path d="m11 6-6 6 6 6"/></>,
  external: <><path d="M7 17 17 7M7 7h10v10"/></>,
  up: <path d="M12 19V5m-5 5 5-5 5 5"/>,
  down: <path d="M12 5v14m-5-5 5 5 5-5"/>,
  menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  search: <><circle cx="10.8" cy="10.8" r="5.8"/><path d="m15 15 4 4"/></>,
  book: <><path d="M12 6c-2-2-5-2-9-1v13c4-1 7-1 9 1 2-2 5-2 9-1V5c-4-1-7-1-9 1Z"/><path d="M12 6v13"/></>,
  compass: <><circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/></>,
  arena: <><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/></>,
  record: <><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/><path d="M6.8 11.2a5.4 5.4 0 0 1 4.4-4.4"/></>,
  progress: <><path d="M4 19h16M6 15v-3m6 3V8m6 7V4"/></>,
  bookmark: <path d="M6 4h12v16l-6-4-6 4Z"/>,
  clock: <><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5l3 2"/></>,
  headphones: <><path d="M4 14v-3a8 8 0 0 1 16 0v3"/><rect x="4" y="12" width="4" height="7" rx="1"/><rect x="16" y="12" width="4" height="7" rx="1"/></>,
  network: <><circle cx="5" cy="12" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="m7 11 9-4m-9 6 9 4"/></>,
  cards: <><rect x="4" y="7" width="13" height="12" rx="1"/><path d="M8 4h11a1 1 0 0 1 1 1v10M8 13h5"/></>,
  play: <path d="m8 5 11 7-11 7Z"/>,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof strokes;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {strokes[name]}
    </svg>
  );
}

export function Lyre({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke="currentColor"
      strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 32c-7 0-11-3.9-11-9.4V11c0-4 5.1-4.5 7.2-1.5l3.8 5.7 3.8-5.7C25.9 6.5 31 7 31 11v11.6C31 28.1 27 32 20 32Z"/>
      <path d="M12 15.4h16m-13 0v10m5-10v13m5-13v10m-11.2 8.5h12.4"/>
      <path d="M20 3v4m-2-2h4"/>
    </svg>
  );
}
