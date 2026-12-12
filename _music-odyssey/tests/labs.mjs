import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
const base = 'http://127.0.0.1:8093/qelisteninglist/music-odyssey/';
const p = await b.newPage({
  ignoreHTTPSErrors: process.env.TEST_PROXY === '1',
  viewport: { width: 390, height: 820 },
});
p.setDefaultTimeout(6500);
p.on('dialog', (d) => d.accept());
const errors = [],
  audio = [];
p.on('pageerror', (e) => {
  console.error(e.message);
  errors.push(e.message);
});
p.on('request', (r) => {
  if (r.url().includes('/assets/audio/')) audio.push(r.url());
});
const go = (route) => p.goto(base + '#/' + route);
const button = (name) => p.getByRole('button', { name, exact: true }).first();
const run = (mode) => p.evaluate((m) => JSON.parse(localStorage.getItem('odyssey-run:1:guest:' + m)), mode);
try {
  if (!process.env.SKIP_AUDIO) {
    await go('listening?qe=55');
    await p.locator('audio').waitFor({ state: 'attached' });
    await p.waitForTimeout(350);
    assert.equal(audio.length, 0);
    const sound = p.locator('audio');
    await sound.evaluate((el) => el.play());
    await p.waitForFunction(() => document.querySelector('audio').currentTime > 0);
    console.log('On-demand QE playback OK');
  }
  await go('labs/mock');
  await button('开始自定义练习 →').click();
  const input = p.getByLabel('独立作答');
  await input.fill('Draft');
  const paper = await run('mock');
  assert.equal(await p.locator('.answer').count(), 0);
  assert.equal(await p.getByText('揭晓并锁定本题').count(), 0);
  await p.reload();
  assert.equal(await input.inputValue(), 'Draft');
  assert.equal((await run('mock')).until, paper.until);
  await button('暂停').click();
  await p.waitForTimeout(120);
  await button('继续作答').click();
  assert((await run('mock')).until > paper.until);
  for (const [i, q] of paper.questions.entries()) {
    await input.fill(q.answer);
    if (i < paper.questions.length - 1) await button('下一题 →').click();
  }
  await button('交卷').click();
  await p.getByText('已判分', { exact: false }).first().waitFor();
  assert(await button('确认并记录成绩').isDisabled());
  for (const item of await p.getByLabel(/自评或教师评分/).all()) await item.fill('8');
  await button('确认并记录成绩').click();
  await p.getByText('最终确认', { exact: false }).first().waitFor();
  const study = await p.evaluate(() => JSON.parse(localStorage.getItem('music-odyssey:study:v1')));
  assert.equal(study.history.length, paper.questions.length);
  assert(study.history.every((a) => a.grade === 'Good' || a.grade === 'Easy'));
  assert.equal(Object.keys(study.reports).length, 1);
  console.log('Snapshot, clock, hidden answers, score separation, unified history OK');
  await p.route('**/assets/audio/**', (r) => r.abort());
  await go('labs/listening');
  await button('开始训练 →').click();
  await button('播放片段').click();
  await p.getByText('录音不可用', { exact: false }).waitFor();
  await button('录音失败 · 跳过不计分').click();
  await button('确认并记录成绩').click();
  assert.equal(
    (await p.evaluate(() => JSON.parse(localStorage.getItem('music-odyssey:study:v1')))).history.length,
    study.history.length,
  );
  console.log('Audio failure unscored OK');
  await go('labs/score');
  await p.getByText('私有谱例', { exact: false }).last().click();
  const blank = await b.newPage();
  await blank.setContent('<p>PDF render check</p>');
  await p
    .locator('input[type=file]')
    .setInputFiles({ name: 'local.pdf', mimeType: 'application/pdf', buffer: await blank.pdf() });
  await p.getByText('PDF · 1 / 1').waitFor();
  console.log('Private PDF renderer OK');
  await go('labs/essay');
  await button('开始训练 →').click();
  await input.fill('essay 作品');
  await p.reload();
  assert.equal(await input.inputValue(), 'essay 作品');
  await button('揭晓并锁定本题').click();
  await p.locator('.answer').waitFor();
  assert.equal(await p.evaluate(() => document.body.scrollWidth > innerWidth), false);
  assert.deepEqual(errors, []);
  console.log('Essay draft, reveal and mobile width OK');
} finally {
  await b.close();
}
