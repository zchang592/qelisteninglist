import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
const db = new PGlite();
const a = crypto.randomUUID(),
  b = crypto.randomUUID();
await db.exec(`create role anon; create role authenticated; create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users values ('${a}'),('${b}');
create function auth.uid() returns uuid language sql stable as $$ select current_setting('app.uid')::uuid $$;
create function public.am_i_qe_admin() returns boolean language sql stable as $$ select auth.uid()='${a}'::uuid $$;
grant usage on schema public,auth to authenticated,anon;`);
await db.exec(await readFile('../supabase/migrations/202612120006_odyssey.sql', 'utf8'));
await db.exec(`set role authenticated; set app.uid='${a}';
insert into odyssey_study(payload) values ('{"history":[]}');
insert into odyssey_drafts(payload) values ('{"schema_version":"1.0"}');`);
const patch = 'update odyssey_study set payload=payload where revision=1 returning revision';
assert.equal((await db.query(patch)).rows[0].revision, 2);
assert.equal((await db.query(patch)).rows.length, 0);
await db.exec(`set app.uid='${b}'`);
for (const table of ['odyssey_study', 'odyssey_drafts']) {
  assert.equal((await db.query('select * from ' + table)).rows.length, 0);
  assert.equal((await db.query('update ' + table + ' set payload=payload returning *')).rows.length, 0);
}
await assert.rejects(
  db.exec(`insert into odyssey_study(user_id,payload) values ('${a}','{"history":[]}')`),
  /permission/,
);
await assert.rejects(
  db.exec(`insert into odyssey_drafts(payload) values ('{"schema_version":"1.0"}')`),
  /row-level/,
);
await db.exec(`insert into odyssey_study(payload) values ('{"history":[]}');reset role;set role anon;`);
await assert.rejects(db.exec('select * from odyssey_study'), /permission/);
await db.close();
console.log('RLS, admin policies, revision conflicts OK');
