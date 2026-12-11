import type { Work } from '../data';

const qeSite = new URL('https://zchang592.github.io/qelisteninglist/');

export const listening = {
  archive: { title: 'Listening Archive', href: qeSite.href },
  room: { title: 'Listening Room', href: new URL('index.html?view=player', qeSite).href },
  challenge: { title: 'Listening Challenge', href: new URL('quiz.html', qeSite).href },
};

interface WorkListeningLink {
  title: string;
  href: string;
  qeWorkId?: number;
}

// The legacy player has no per-work URL. Keep its catalogue ID available for lookup
// and future recording resolution without mixing it with an anthology number.
export function listeningForWork(work: Work): WorkListeningLink {
  return work.qeWorkId === undefined
    ? listening.archive
    : { ...listening.room, qeWorkId: work.qeWorkId };
}
