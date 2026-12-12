import { tracks } from '../lib/recordings';
import { z } from 'zod';
import { packSchema, entities, type Pack } from './model';
import eras from './eras.json';
import bundled from './catalog.json';
import demoPack from './demo.json';

export type Section = keyof typeof entities;
export type Row = Pack[Section][number];
export const groups = Object.keys(entities) as Section[];
export const published = packSchema.parse(bundled);
export const demo = packSchema.parse(demoPack);
export const keyOf = (group: Section, row: Row) => group+'/'+row.id;
export const allRows = (pack: Pack) => groups.flatMap(group =>
  pack[group].map(row => ({ group, row, key: keyOf(group,row) })));
export const emptyPack = () => packSchema.parse({schema_version:'1.0',package_id:'local'});
export const localKey = 'music-odyssey:studio:1';
// Never reuse a private preview when the QE account changes in this tab.
export const previewKey = 'music-odyssey:preview:1';
export function previewOwner(){
  try{
    const raw=JSON.parse(localStorage.getItem('dmus-qe-admin-session-v1')??'null');
    if(!raw)return 'guest';
    return z.uuid().parse(JSON.parse(atob(raw.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).sub);
  }catch{return undefined}
}

export function merge(base: Pack, incoming: Pack, replace = true) {
  const result = emptyPack();
  result.package_id = incoming.package_id;
  for (const group of groups) {
    const records = new Map<string|number,Row>();
    for (const row of [...base[group],...incoming[group]]) {
      if (replace || !records.has(row.id)) records.set(row.id,row);
    }
    const output: Row[] = result[group];
    output.push(...records.values());
  }
  return result;
}
export function changes(base: Pack, incoming: Pack) {
  const old = new Map(allRows(base).map(r=>[r.key,r.row]));
  const report = { added:0, same:0, updates:0, conflicts:[] as string[] };
  for (const {key,row} of allRows(incoming)) {
    const prior = old.get(key);
    if (!prior) report.added++;
    else if (JSON.stringify(prior) === JSON.stringify(row)) report.same++;
    else {
      report.updates++;
      report.conflicts.push(key);
    }
  }
  return report;
}

export function validate(value: unknown, base: Pack = emptyPack(), release = false): Pack {
  const parsed = packSchema.safeParse(value);
  if (!parsed.success) {
    const issues = parsed.error.issues;
    const count = new Set(issues.map(i=>i.path.slice(0,2).join('.'))).size;
    throw Error('无效记录 '+count+' · '+issues.map(i=>i.path.join('.')+' '+i.message).join('\n'));
  }
  const batch = parsed.data;
  const errors = new Map<string,string[]>();
  function error(key:string, note:string) {
    errors.set(key,[...errors.get(key) ?? [],note]);
  }
  const seen = new Set<string>();
  for (const {key,row,group} of allRows(batch)) {
    if (seen.has(key)) error(key,'重复 ID');
    seen.add(key);
    const previous = base[group].find(n=>n.id===row.id);
    if (previous && 'type' in previous && 'type' in row && previous.type!==row.type) error(key,'同 ID 类型冲突');
    if (release && row.status==='draft') error(key,'须先审核');
  }
  const full = merge(base,batch);
  const sources = new Set(full.sources.map(s=>s.id));
  const nodes = new Map(full.knowledge.map(n=>[n.id,n]));
  for (const {key,row} of allRows(full)) {
    if ('refs' in row) {
      const refs = [...row.refs,...('context' in row ? row.sections?.flatMap(s=>s.refs) ?? [] : [])];
      for (const ref of refs) if (!sources.has(ref.sourceId)) error(key,'缺少来源 '+ref.sourceId);
    }
    if (release && 'visibility' in row && (row.visibility!=='public' || row.type==='demo')) error(key,'不可公开或演示来源');
  }
  for (const n of full.knowledge) {
    const key='knowledge/'+n.id;
    if (n.eraIds.some(id=>!eras.some(e=>e.id===id))) error(key,'时期 ID 无效');
    if (n.composerId && (n.type!=='Work' || nodes.get(n.composerId)?.type!=='Composer')) error(key,'作曲家引用无效');
    const d=n.date;
    if (d?.precision==='range' && d.end<d.year) error(key,'起止年份颠倒');
    if (d && !({birth:['Composer','Performer'],death:['Composer','Performer'],event:['Event','Institution'],composition:['Work'],premiere:['Work'],publication:['Work']}[d.kind].includes(n.type))) error(key,'日期类型与实体不符');
  }
  for (const e of full.relationships) {
    if (!nodes.has(e.from) || !nodes.has(e.to) || e.from===e.to) error('relationships/'+e.id,'关系端点无效');
  }
  for (const q of full.questions) {
    if (q.knowledgeIds.some(id=>!nodes.has(id))) error('questions/'+q.id,'知识引用无效');
    if (q.type==='Identification' && !q.clues) error('questions/'+q.id,'缺少推理线索');
    if (q.aliases && q.type!=='Identification') error('questions/'+q.id,'开放题请使用自评');
  }
  for (const link of full.listening_links) {
    if (nodes.get(link.workId)?.type!=='Work' || link.catalogId>(link.catalog==='qe'?160:229)) error('listening_links/'+link.id,'作品或曲库编号无效');
  }
  for(const c of full.clips){
    const key='clips/'+c.id;
    const link=full.listening_links.find(l=>l.id===c.linkId&&l.catalog==='qe');
    const recording=link&&tracks(link.catalogId)[c.part-1];
    if(!link||!recording||!recording.duration||c.start>=(c.end??recording.duration)||(c.end??0)>recording.duration)error(key,'录音或时间范围无效');
    if(c.nawmLinkId&&!full.listening_links.some(l=>l.id===c.nawmLinkId&&l.catalog==='nawm8'&&l.workId===link?.workId&&l.mapping==='confirmed'))error(key,'选段关联无效');
  }
  for(const s of full.scores){
    if(s.knowledgeIds.some(id=>!nodes.has(id))||s.clipId&&!full.clips.some(c=>c.id===s.clipId))error('scores/'+s.id,'谱例关联无效');
    if(s.asset&&(!s.license||!s.credit))error('scores/'+s.id,'须填写公开授权与署名');
  }
  for(const t of full.templates){
    if(t.eraIds?.some(id=>!eras.some(e=>e.id===id))||new Set(t.sections.map(s=>s.kind)).size!==t.sections.length)error('templates/'+t.id,'范围无效或题型重复');
  }
  if (errors.size) throw Error('无效记录 '+errors.size+'\n'+Array.from(errors,([key,issues])=>key+' · '+issues.join(' / ')).join('\n'));
  return batch;
}
export function releasePack(draft: Pack, selected: string[], base: Pack) {
  const batch = emptyPack();
  batch.package_id=draft.package_id;
  for (const {key,row,group} of allRows(draft)) {
    if (!selected.includes(key)) continue;
    if (row.status==='draft') throw Error(key+' 待审核');
    const records: Row[] = batch[group];
    records.push({...row,status:'published'});
  }
  if (!allRows(batch).length) throw Error('请先选入已审核的记录');
  return validate(batch,base,true);
}
export let previewActive = false;
export function loadLibrary() {
  try {
    if(sessionStorage.getItem(previewKey+'-owner')!==previewOwner())sessionStorage.removeItem(previewKey);
    const preview=sessionStorage.getItem(previewKey);
    if (preview) {
      const merged=merge(published,validate(JSON.parse(preview),published,true));
      previewActive=true;
      return merged;
    }
  } catch { /* A stale preview must not prevent access to the published catalogue. */ }
  return published.knowledge.length ? published : demo;
}
export const schema = () => z.toJSONSchema(packSchema,{io:'input'});
