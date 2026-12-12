import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
const url = 'http://127.0.0.1:8093/qelisteninglist/music-odyssey/';
const uid = crypto.randomUUID(),
  other = crypto.randomUUID(),
  rows = new Map();
const errors = [];
async function client() {
  const ctx = await b.newContext();
  const p = await ctx.newPage();
  p.setDefaultTimeout(5500);
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('https://*.supabase.co/**', async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname;
    const token = req.headers().authorization?.split('.')[1];
    const id = token ? JSON.parse(Buffer.from(token, 'base64url')).sub : uid;
    if (path.endsWith('/token')) {
      const sub = req.postDataJSON().email.startsWith('b@') ? other : uid;
      return route.fulfill({
        json: {
          access_token: 'test.' + Buffer.from(JSON.stringify({ sub })).toString('base64url') + '.test',
          refresh_token: 'mock',
          expires_in: 3600,
        },
      });
    }
    if (path.endsWith('/user'))
      return route.fulfill({ json: { id, user_metadata: { display_name: id === uid ? 'Alice' : 'Bob' } } });
    if (!path.endsWith('/odyssey_study')) return route.fulfill({ json: false });
    const row = rows.get(id);
    if (req.method() !== 'GET') {
      assert(!row || req.url().includes('revision=eq.' + row.revision));
      rows.set(id, {
        revision: (row?.revision || 0) + 1,
        payload: req.postDataJSON().payload,
        updated_at: new Date().toISOString(),
      });
    }
    return route.fulfill({ json: rows.has(id) ? [rows.get(id)] : [] });
  });
  await p.goto(url + '#/progress');
  return p;
}
async function login(p, email) {
  await p.locator('[name=email]').fill(email + '@example.com');
  await p.locator('[name=password]').fill('fixture');
  await p.getByRole('button', { name: '登录', exact: true }).click();
  await p.getByText('保持独立').waitFor();
}
try {
  const a = await client(),
    c = await client();
  await a.evaluate(() =>
    localStorage.setItem(
      'music-odyssey:study:v1',
      JSON.stringify({ bookmarkedIds: [5], viewed: [5], history: [], lastChapterId: 5 }),
    ),
  );
  await login(a, 'a');
  await a.getByText('合并并去重').first().click();
  await a.getByText('立即同步').click();
  await a.waitForFunction(() => document.querySelector('.od-panel').innerText.includes('已同步'));
  assert.deepEqual(rows.get(uid).payload.bookmarkedIds, [5]);
  await login(c, 'a');
  await c.getByText('保持独立').click();
  await c.locator('.bookmark-list li').waitFor();
  await c.locator('.bookmark-list button').click();
  await c.getByText('立即同步').click();
  await c.waitForFunction(() => document.querySelector('.od-panel').innerText.includes('已同步'));
  await a.getByText('立即同步').click();
  await a.locator('.bookmark-list li').waitFor({ state: 'detached' });
  await a.getByText('退出共享账号').click();
  await login(a, 'b');
  await a.getByText('保持独立').click();
  assert.equal(await a.locator('.bookmark-list li').count(), 0);
  assert(!rows.has(other));
  assert.deepEqual(rows.get(uid).payload.bookmarkedIds, []);
  const worker = await c.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  assert.equal(worker, url);
  await c.waitForFunction(() => !!navigator.serviceWorker.controller);
  console.log(
    await c.evaluate(async () => [
      navigator.serviceWorker.controller.scriptURL,
      !!(await caches.match(location.pathname + 'index.html')),
    ]),
  );
  await c.context().setOffline(true);
  await c.goto(url + '#/chapters/1');
  await c.reload();
  await c.getByRole('heading', { name: 'Music in Antiquity' }).waitFor();
  assert.deepEqual(errors, []);
  console.log('Mock auth, merge, sync, account switch, scoped worker and offline reload OK');
} finally {
  await b.close();
}
