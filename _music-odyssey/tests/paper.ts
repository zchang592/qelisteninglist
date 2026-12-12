import assert from 'node:assert/strict';
import {
  attempts,
  blank,
  decode,
  grade,
  listeningBank,
  scoreBank,
  totals,
  writingBank,
  type Paper,
} from '../src/lib/labs';
import { validate, published, emptyPack } from '../src/data/import';
import { initial, baseline, reconcile } from '../src/lib/sync';
import example from '../public/practice-example.json';
validate(published, emptyPack(), true);
validate(example, published, true);
const audio = listeningBank('作品', 0, 30, false);
assert.equal(audio.length, 33);
assert.equal(listeningBank('作品', 0, 30, true).length, 3);
assert.equal(listeningBank('作品', 99999, 30, false).length, 0);
assert.equal(listeningBank('A/B 对照', 0, 30, false).length, 4);
const questions = [audio[0], scoreBank()[0], writingBank()[0]];
const paper: Paper = {
  id: crypto.randomUUID(),
  catalog: published.package_id,
  version: 1,
  practice: false,
  demo: false,
  mode: 'mock',
  index: 0,
  started: 1,
  until: 1000,
  ended: 500,
  plan: false,
  questions,
  rules: published.templates[0].rules,
  answers: questions.map(blank),
};
paper.answers[0].text = 'Messe de Notre Dame';
paper.answers[2].skip = true;
assert.equal(grade(questions[0], paper.answers[0]), 10);
assert.deepEqual(totals(paper), { max: 20, earned: 10, pending: 1, graded: 10 });
assert.equal(attempts(paper).length, 0);
paper.answers[1].score = 4;
paper.final = 600;
const snapshot = JSON.stringify(paper);
const events = attempts(decode(snapshot)!);
assert.equal(events.length, 2);
assert.equal(events[1].grade, 'Hard');
const a = { ...initial, history: events, reports: { [paper.id]: snapshot }, stars: ['q'] };
const b = { ...a, history: attempts(paper), stars: [] };
const merged = reconcile(baseline(a), a, b);
assert.equal(merged.history.length, 2);
assert.equal(Object.keys(merged.reports).length, 1);
assert.deepEqual(merged.stars, []);
console.log('Playback boundaries, packs, scoring, report deduplication and favorites OK');
