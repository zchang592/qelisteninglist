import { recordingsForWork } from '../../../assets/local-recordings.js';
export type Recording = {
  src: string;
  duration: number;
  name?: string;
  credit?: string;
  titleAliases?: string[];
};
export function tracks(qe: number): Recording[] {
  return recordingsForWork(qe);
}
