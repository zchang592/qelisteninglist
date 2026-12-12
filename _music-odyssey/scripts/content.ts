import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { allRows, changes, merge, published, schema, validate } from '../src/data/import';
const args = process.argv.slice(2);
if (args.includes('--schema')) {
  writeFileSync('public/schema.json',JSON.stringify(schema(),null,2)+'\n');
} else {
  let next = published;
  for (const file of args.filter(name=>!name.startsWith('--'))) {
    const batch = validate(JSON.parse(readFileSync(file,'utf8')),next,args.includes('--publish'));
    const report = changes(next,batch);
    console.log(file, report.added,'new,',report.same,'unchanged,',report.updates,'updates');
    if (report.updates && !args.includes('--replace')) throw Error('Conflicts: '+report.conflicts.join(', '));
    if (args.includes('--publish') && allRows(batch).some(r=>r.row.status!=='published')) throw Error('Export a release package first');
    next = merge(next,batch);
  }
  if (args.includes('--publish')) {
    const target = 'src/data/catalog.json';
    writeFileSync(target+'.tmp',JSON.stringify(next,null,2)+'\n');
    renameSync(target+'.tmp',target);
  }
}
