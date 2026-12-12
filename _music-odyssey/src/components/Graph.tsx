import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { chapterPath, knowledge, node, relationships, type Era } from '../data';
import type { Knowledge } from '../data/model';
import { mastery, normalize, progressKey } from '../lib/practice';
import { useStudy } from '../lib/study';
import { relatedAudio } from '../lib/labs';
import { Sources } from './Sources';

export function Graph({ pool, eras, initial }: { initial: string; pool: Knowledge[]; eras: Era[] }) {
  const [term,setTerm] = useState('');
  const [focus,setFocus] = useState(initial);
  const [zoom,setZoom] = useState(1);
  const [pan,setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const { stats } = useStudy();
  const found = pool.filter(n => normalize([n.title,n.titleZh,...n.aliases ?? [],...n.tags ?? []].join(' ')).includes(normalize(term)));
  const center = found.find(n => n.id === focus) ?? found[0];
  const edges = relationships.filter(edge => [edge.from,edge.to].includes(center?.id));
  const connected = new Set(edges.flatMap(e => [e.from,e.to]));
  for (const n of knowledge) {
    if (center && (n.composerId === center.id || n.id === center.composerId)) connected.add(n.id);
  }
  const neighbors = knowledge.filter(n => connected.has(n.id) && n.id !== center?.id);
  function select(id: string) {
    setFocus(id);
    setTerm('');
    setPan({ x: 0, y: 0 });
  }
  function label(n: Knowledge) {
    return mastery(stats.nodes.get(progressKey(n)));
  }
  const height = Math.max(290, neighbors.length*80);
  return <div className="graph">
    <div className="controls">
      <label>查找节点<input type="search" value={term} onChange={e => setTerm(e.target.value)}/></label>
      <label>展开节点<select value={center?.id ?? ''} onChange={e => select(e.target.value)}>
        {eras.map(era => <optgroup key={era.id} label={era.shortTitle}>
          {found.filter(n => n.eraIds[0] === era.id).map(n => <option key={n.id} value={n.id}>{n.title} · {label(n)}</option>)}
        </optgroup>)}
      </select></label>
    </div>
    {center ? <>
      <div className="controls">
        <button className="icon-button" aria-label="缩小" onClick={() => setZoom(Math.max(.45,zoom-.15))}>−</button>
        <button className="icon-button" aria-label="放大" onClick={() => setZoom(Math.min(2,zoom+.15))}>+</button>
        <button className="button button-outline" onClick={() => { setPan({x:0,y:0}); setZoom(1); }}>复位</button>
        <small>拖动探索 · 实线为史实关联，虚线为学习关联</small>
      </div>
      <div className="map" onPointerDown={e => {
        if ((e.target as Element).closest('button')) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = {x:e.clientX-pan.x,y:e.clientY-pan.y};
      }} onPointerMove={e => {
        if (drag.current) setPan({x:e.clientX-drag.current.x,y:e.clientY-drag.current.y});
      }} onLostPointerCapture={() => { drag.current = null; }}>
        <div style={{height, transform:'translate('+pan.x+'px,'+pan.y+'px) scale('+zoom+')'}}>
          <svg width="100%" height={height} aria-hidden="true">
            {neighbors.map((n,i) => <line key={n.id} x1="25%" x2="75%" y1="50%" y2={(i+.5)*height/neighbors.length}
              stroke="currentColor" strokeDasharray={edges.some(e => e.basis === 'study' && [e.from,e.to].includes(n.id)) ? '5 4' : undefined}/>)}
          </svg>
          <div className="map-center">{center.title}<small>{label(center)}</small></div>
          {neighbors.map((n,i) => <button key={n.id} style={{top:(i+.5)*height/neighbors.length}}
            onClick={() => pool.includes(n) ? select(n.id) : location.hash='/training/civilization?node='+n.id}>
            {n.title}<small>{label(n)}</small>
          </button>)}
        </div>
      </div>
      <section className="practice-result">
        <small>{center.type} · {label(center)}</small>
        <h2>{center.title}</h2>
        <p>{center.note}</p>
        {center.composerId && <p>作曲家 · {node(center.composerId).title}</p>}
        {neighbors.length===0 && <p>尚无已核对的直接关联，可切换节点或阅读本章。</p>}
        <Sources refs={center.refs}/>
        {relatedAudio(center.id)&&<Link className="text-link" to={'/listening?qe='+relatedAudio(center.id)?.qe}>相关聆听 →</Link>}
        {edges.map(edge => <div key={edge.id}>
          <p>{edge.basis === 'study' ? '学习关联' : '历史关联'} · {node(edge.from).title} / {edge.kind} / {node(edge.to).title}</p>
          <p>{edge.note}</p><Sources refs={edge.refs}/>
        </div>)}
        <div className="controls">
          <Link className="button" to={'/training/memory?node='+center.id}>训练此节点</Link>
          <Link className="text-link" to={chapterPath(center.chapterIds[0])}>阅读章节 →</Link>
        </div>
      </section>
    </> : <p>找不到符合条件的节点。</p>}
  </div>;
}
