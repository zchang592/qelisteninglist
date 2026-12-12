import { CloudDraft } from '../components/CloudDraft';
import { useAccount } from '../lib/account';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageIntro, useTitle } from '../components/Elements';
import { allRows, changes, demo, emptyPack, groups, localKey, merge, previewKey,
  published, releasePack, validate, type Row, type Section } from '../data/import';
import type { Pack } from '../data/model';
import { download } from '../lib/study';
import { eras, chapters } from '../data';

const format = (value: unknown) => JSON.stringify(value,null,2);
function loadDraft(localKey:string) {
  try {
    return { pack:validate(JSON.parse(localStorage.getItem(localKey) ?? 'null') ?? emptyPack(),published), error:'' };
  } catch { return { pack:emptyPack(), error:'本地数据读取失败，请从备份恢复。' }; }
}
function title(row: Row) {
  if ('prompt' in row) return row.prompt;
  if ('from' in row) return row.from+' → '+row.to;
  if ('catalog' in row) return row.catalog+':'+String(row.catalogId).padStart(3,'0')+' · '+row.excerpt;
  if ('linkId' in row) return row.linkId+' · 分段 '+row.part;
  return row.title ?? 'Ch. '+row.id;
}
export function Studio() {
  useTitle('Content Studio');
  const {user}=useAccount();
  const workspace=user?localKey+':'+user.id:localKey;
  const [initial]=useState(()=>loadDraft(workspace));
  const [draft,setDraft]=useState(initial.pack);
  const [message,setMessage]=useState(initial.error);
  const [pending,setPending]=useState<Pack>();
  const [dataset,setDataset]=useState('local');
  const [group,setGroup]=useState('');
  const [status,setStatus]=useState('');
  const [query,setQuery]=useState('');
  const [selected,setSelected]=useState<string[]>([]);
  const [current,setCurrent]=useState('');
  const [editor,setEditor]=useState('');
  const base=merge(published,draft);
  const data=dataset==='local'?draft:dataset==='demo'?demo:published;
  const rows=allRows(data);
  const filtered=rows.filter(r=>(!group || group===r.group) && (!status || status===r.row.status)
    && JSON.stringify(r.row).toLowerCase().includes(query.trim().toLowerCase()));
  const active=rows.find(r=>r.key===current);
  const diff=pending && changes(base,pending);
  function act(fn:()=>void) {
    try { fn(); } catch(err) { setMessage(String(err)); }
  }
  function save(pack: Pack) {
    validate(pack,published);
    localStorage.setItem(workspace,format(pack));
    setDraft(pack);
    setPending(undefined);
    setSelected([]);
    setDataset('local');
    setCurrent('');
    setMessage('本地工作区已保存。请重新选入要发布的记录。');
  }
  async function read(file?: File) {
    setPending(undefined);
    if (!file) return;
    try {
      const batch=validate(JSON.parse(await file.text()),base);
      setPending(batch);
      setMessage('校验通过，请检查变更。');
    } catch(err) { setMessage(String(err)); }
  }
  function edit(group: Section, row: Row) {
    const batch=validate({...emptyPack(),[group]:[row]},base);
    save(merge(draft,{...batch,package_id:draft.package_id}));
  }
  function output(preview=false) {
    const pack=releasePack(draft,selected,published);
    if (preview) {
      sessionStorage.setItem(previewKey+'-owner',user?.id??'guest');
      sessionStorage.setItem(previewKey,format(pack));
      location.href='#/explore';
      location.reload();
    } else {
      download(pack.package_id+'-release',pack);
      setMessage('发布包已导出，需通过仓库构建上线。');
    }
  }
  return <div className="container simple-page studio">
    <PageIntro title="Content Studio" label="本机内容工作区" description="在此浏览器整理、审核和预览资料。公开发布需导出已审核的内容包，再通过仓库构建。"/>
    <CloudDraft draft={draft} stage={setPending}/>
    <div className="drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();read(e.dataTransfer.files[0]);}}>
      <label>拖入或选择 JSON 内容包 <input type="file" accept=".json" onChange={e=>{read(e.target.files?.[0]);e.target.value='';}}/></label>
      <p><a href={import.meta.env.BASE_URL+'minimal.json'} download>最小示例 ↓</a> · <a href={import.meta.env.BASE_URL+'example.json'} download>完整示例 ↓</a> · <a href={import.meta.env.BASE_URL+'practice-example.json'} download>训练扩展示例 ↓</a> · <a href={import.meta.env.BASE_URL+'schema.json'} download>Schema ↓</a></p>
    </div>
    <p role="status" className="notice">{message}</p>
    {pending && diff && <div className="panel">
      <p>{pending.package_id} · 新增 {diff.added} · 拟更新 {diff.updates} · 重复 {diff.same} · 冲突 {diff.conflicts.length} · 无效 0</p>
      <details><summary>检查内容与同 ID 冲突</summary>
        {allRows(pending).map(r=><details key={r.key}><summary>{r.key} · {title(r.row)}</summary>
          {diff.conflicts.includes(r.key) && <pre>现有 {format(allRows(base).find(old=>old.key===r.key)?.row)}</pre>}
          <pre>导入 {format(r.row)}</pre>
        </details>)}
      </details>
      <div className="controls">
        <button className="button" onClick={()=>act(()=>save(merge(draft,pending)))}>{diff.updates?'采用导入版本并合并':'合并到本地'}</button>
        {!!diff.updates && <button className="button button-outline" onClick={()=>act(()=>save(merge(draft,validate({...pending,...Object.fromEntries(groups.map(g=>[g,pending[g].filter(row=>!diff.conflicts.includes(g+'/'+row.id))]))},base))))}>保留已有版本</button>}
        <button className="plain" onClick={()=>setPending(undefined)}>取消</button>
      </div>
    </div>}
    <div className="controls">
      <button className="button button-outline" onClick={()=>download('odyssey-studio-backup',draft)}>备份本地工作区</button>
      <button className="button button-outline" onClick={()=>act(()=>output(true))}>本机预览选中内容</button>
      <button className="button" onClick={()=>act(()=>output())}>导出发布包 · {selected.length}</button>
    </div>
    <div className="controls">
      <label>数据集<select value={dataset} onChange={e=>{setDataset(e.target.value);setCurrent('');}}>
        <option value="local">本地工作区</option><option value="public">已发布</option><option value="demo">演示</option>
      </select></label>
      <label>实体<select value={group} onChange={e=>setGroup(e.target.value)}><option value="">全部</option>
        {groups.map(g=><option key={g}>{g}</option>)}</select></label>
      <label>状态<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">全部</option>
        {['draft','reviewed','published'].map(v=><option key={v}>{v}</option>)}</select></label>
      <label>搜索<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    </div>
    <p>目录 {eras.length} 个时期 · {chapters.length} 章 · {groups.map(g=>g+' '+data[g].length).join(' · ')}</p>
    <p>{['Composer','Performer','Work','Concept','Technique','Genre','Institution','Event'].map(t=>t+' '+data.knowledge.filter(n=>n.type===t).length).join(' · ')}</p>
    <p>{['draft','reviewed','published'].map(t=>t+' '+rows.filter(r=>r.row.status===t).length).join(' · ')}</p>
    {dataset==='local' && <button className="plain" onClick={()=>setSelected(filtered.filter(r=>r.row.status!=='draft').map(r=>r.key))}>仅选入当前筛选中已审核的记录</button>}
    <div className="studio-grid">
      <section className="studio-list">
        {filtered.map(({key,row})=><div className="studio-row" key={key}>
          {dataset==='local' && <input type="checkbox" aria-label={'选入 '+key} checked={selected.includes(key)} disabled={row.status==='draft'}
            onChange={e=>setSelected(e.target.checked?[...selected,key]:selected.filter(v=>v!==key))}/>}
          <button className="plain" onClick={()=>{setCurrent(key);setEditor(format(row));}}>
            <small>{key} · {row.status}</small><br/>{title(row)}
          </button>
        </div>)}
        {!filtered.length && <p>暂无匹配记录。可先选择示例包。</p>}
      </section>
      {active && <section>
        <h2>{title(active.row)}</h2>
        {'context' in active.row && <p>{active.row.context}</p>}
        {'note' in active.row && <p>{active.row.note}</p>}
        {'answer' in active.row && <details><summary>查看答案</summary>{active.row.answer} · {'explanation' in active.row?active.row.explanation:active.row.location}</details>}
        <textarea aria-label="编辑记录" rows={16} value={editor} onChange={e=>setEditor(e.target.value)} readOnly={dataset==='demo'}/>
        {dataset!=='demo' && <div className="controls">{(['draft','reviewed'] as const).map(state=>
          <button key={state} className="button button-outline" onClick={()=>act(()=>edit(active.group,{...JSON.parse(editor),id:active.row.id,status:state}))}>
            {state==='draft'?'保存为本地草稿':'确认已审核并保存'}
          </button>)}</div>}
      </section>}
    </div>
    <Link className="text-link" to="/explore">Explore →</Link>
  </div>;
}
