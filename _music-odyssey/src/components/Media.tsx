import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { data } from '../../../assets/data.js';
import { workBackgrounds } from '../../../assets/work-backgrounds.js';
import { tracks } from '../lib/recordings';
import { recordings, type Audio as Segment } from '../lib/labs';
import { normalize } from '../lib/practice';
import { Sources } from './Sources';
import { works, demonstration } from '../data';
import { useAccount } from '../lib/account';
import { useStudy } from '../lib/study';

const list = (data as [string, [string, [number, string][]][]][]).flatMap(([era, groups]) =>
  groups.flatMap(([composer, items]) => items.map(([id, title]) => ({ era, composer, id, title }))),
);
const notes = workBackgrounds as Record<
  number,
  { zh: { year: string; description: string }; source: string }
>;
export function ArchivePlayer() {
  const [params] = useSearchParams();
  const [search, set] = useState(''),
    [period, filter] = useState('');
  const [chosen, choose] = useState(Number(params.get('qe')) || 0);
  const [part, change] = useState(Math.max(0, Number(params.get('part') ?? 1) - 1));
  const results = list.filter(
    (w) =>
      (!period || w.era === period) &&
      normalize(w.id + ' ' + w.title + ' ' + w.composer).includes(normalize(search)),
  );
  const selected = results.find((w) => w.id === chosen) ?? results[0];
  const id = selected?.id,
    all = tracks(id),
    track = all[part] ?? all[0],
    info = notes[id];
  const clip = recordings.find((c) => c.qe === id && c.part === part + 1);
  const [error, fail] = useState(false);
  useEffect(() => fail(false), [id, part]);
  return (
    <section className="od-panel">
      <p className="eyebrow">
        Guided Listening · {results.length} / {list.length}
      </p>
      <div className="controls">
        <label>
          时期
          <select
            value={period}
            onChange={(e) => {
              filter(e.target.value);
              change(0);
            }}
          >
            <option value="">全部时期</option>
            {[...new Set(list.map((w) => w.era))].map((e) => (
              <option key={e}>{e}</option>
            ))}
          </select>
        </label>
        <label>
          标题、作者或编号
          <input
            type="search"
            value={search}
            onChange={(e) => {
              set(e.target.value);
              change(0);
            }}
          />
        </label>
        <label>
          QE 曲库
          <select
            value={id ?? ''}
            onChange={(e) => {
              choose(+e.target.value);
              change(0);
            }}
          >
            {results.map((w) => (
              <option key={w.id} value={w.id}>
                {w.id} · {w.title}
              </option>
            ))}
          </select>
        </label>
        {all.length > 1 && (
          <label>
            录音分段
            <select value={part} onChange={(e) => change(+e.target.value)}>
              {all.map((r, i) => (
                <option key={i} value={i}>
                  {r.name ?? 'Part ' + (i + 1)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {selected ? (
        <>
          <h2>{selected.title}</h2>
          <p>
            {selected.era} · {info?.zh.year} · {track?.credit}
          </p>
          {track && (
            <audio key={track.src} controls preload="none" src={track.src} onError={() => fail(true)} />
          )}
          {error && <p role="status">音频未加载，请检查网络或更换浏览器。</p>}
          {info && (
            <p>
              {info.zh.description}{' '}
              <a className="text-link" href={info.source} rel="noreferrer" target="_blank">
                QE 资料来源 ↗
              </a>
            </p>
          )}
          {clip ? (
            <>
              <p>全曲听辨提示 · {clip.cue}</p>
              <p>{[clip.genre, clip.forces, clip.harmony].filter(Boolean).join(' · ')}</p>
              <Sources refs={clip.refs} />
              <Link className="text-link" to={'/chapters/' + clip.work.chapterIds[0] + '?section=listening'}>
                教材章节 →
              </Link>
            </>
          ) : (
            <p>当前选段暂无核对过的教材关联，仅供导听。</p>
          )}
          <div className="controls">
            <Link to="/labs/listening" className="button">
              Blind Listening →
            </Link>
          </div>
        </>
      ) : (
        <p>没有匹配的曲目。</p>
      )}
    </section>
  );
}
export function Player({
  clip,
  limit,
  used,
  played,
  failed,
}: {
  clip: Segment;
  limit: number;
  used: number;
  played: () => void;
  failed: () => void;
}) {
  const [playing, set] = useState(false),
    [loading, wait] = useState(false),
    [error, fail] = useState(false);
  const [time, seek] = useState(0);
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const el = ref.current!;
    return () => {
      el.pause();
      el.removeAttribute('src');
      el.load();
    };
  }, []);
  const fresh = useRef(true);
  const track = tracks(clip.qe)[clip.part - 1];
  const length = clip.end - clip.start;
  const unavailable = !track || !track.src.includes('/' + clip.version + '/');
  function reset() {
    ref.current?.pause();
    fresh.current = true;
    set(false);
    seek(0);
    wait(false);
  }
  function problem() {
    reset();
    fail(true);
    failed();
  }
  async function toggle() {
    const el = ref.current!;
    if (playing) {
      el.pause();
      return;
    }
    if (fresh.current && used >= limit) return;
    fail(false);
    wait(true);
    if (!el.src || el.error) el.src = track.src;
    if (fresh.current) el.currentTime = clip.start;
    try {
      await el.play();
    } catch {
      if (el.isConnected) problem();
    }
  }
  return (
    <div className="sound">
      <audio
        ref={ref}
        preload="none"
        onError={problem}
        onPause={() => set(false)}
        onEnded={reset}
        onPlaying={() => {
          set(true);
          wait(false);
          if (fresh.current) {
            fresh.current = false;
            played();
          }
        }}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime - clip.start;
          if (t >= length) reset();
          else seek(Math.max(0, t));
        }}
      />
      <button
        className="button"
        disabled={unavailable || loading || (fresh.current && used >= limit)}
        onClick={() => void toggle()}
      >
        {loading ? '加载中…' : playing ? '暂停' : fresh.current ? '播放片段' : '继续播放'}
      </button>
      <progress value={time} max={length} />
      <small>
        {Math.floor(time)} / {Math.ceil(length)} s · {used} / {limit} 次
      </small>
      {(error || unavailable) && <p role="alert">录音不可用，可跳过本题，不计入错题。</p>}
    </div>
  );
}
function PdfPage({ url, page }: { url: string; page: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [info, show] = useState('');
  useEffect(() => {
    let stopped = false,
      close = () => {};
    void (async () => {
      const pdf = await import('pdfjs-dist');
      const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
      if (stopped) return;
      pdf.GlobalWorkerOptions.workerSrc = worker.default;
      const task = pdf.getDocument({ url, enableXfa: false });
      close = () => {
        void task.destroy();
      };
      const doc = await task.promise;
      if (stopped) return;
      const sheet = await doc.getPage(Math.min(doc.numPages, page));
      if (stopped) return;
      const size = sheet.getViewport({ scale: 1 });
      const viewport = sheet.getViewport({ scale: Math.min(3, 2500 / Math.max(size.width, size.height)) });
      const target = canvas.current!;
      target.width = viewport.width;
      target.height = viewport.height;
      await sheet.render({ canvas: target, viewport }).promise;
      if (!stopped) show('PDF · ' + sheet.pageNumber + ' / ' + doc.numPages);
    })().catch(() => {
      if (!stopped) show('PDF 无法读取，请使用无密码文件或图片。');
    });
    return () => {
      stopped = true;
      close();
    };
  }, [url, page]);
  return (
    <>
      <small>{info}</small>
      <canvas ref={canvas} />
    </>
  );
}
export function ScoreView({ url, pdf }: { url: string; pdf: boolean }) {
  const [zoom, set] = useState(100),
    [page, go] = useState(1),
    [mask, hide] = useState(0);
  return (
    <>
      <div className="controls">
        <label>
          缩放 {zoom}%
          <input
            type="range"
            min={75}
            max={350}
            step={5}
            value={zoom}
            onChange={(e) => set(+e.target.value)}
          />
        </label>
        <label>
          遮住顶部 {mask}%<input type="range" max={70} value={mask} onChange={(e) => hide(+e.target.value)} />
        </label>
        {pdf && (
          <label>
            页码
            <input
              type="number"
              min={1}
              value={page}
              onChange={(e) => go(Math.max(1, Math.floor(+e.target.value)))}
            />
          </label>
        )}
      </div>
      <div className="sheet">
        <div style={{ width: zoom + '%', position: 'relative' }}>
          {pdf ? <PdfPage url={url} page={page} /> : <img src={url} alt="谱例" />}
          <div
            style={{
              position: 'absolute',
              inset: '0 0 auto',
              height: mask + '%',
              background: 'var(--paper-light)',
            }}
          />
        </div>
      </div>
    </>
  );
}
export function PrivateScore() {
  const [file, set] = useState<File>(),
    [url, change] = useState('');
  const [work, choose] = useState(''),
    [test, start] = useState(false),
    [open, show] = useState(false);
  const [answer, write] = useState('');
  const { admin } = useAccount(),
    { log } = useStudy();
  const [saved, save] = useState(false);
  const w = works.find((n) => n.id === work),
    clip = recordings.find((c) => c.work.id === work);
  useEffect(() => {
    if (!file) return;
    const src = URL.createObjectURL(file);
    change(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return (
    <details className="od-panel">
      <summary>私有谱例 · 本机图片或 PDF</summary>
      {!test && (
        <div className="controls">
          <label>
            选择已裁去答案的谱例（仅本机）
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) set(f);
              }}
            />
          </label>
          <label>
            关联作品
            <select value={work} onChange={(e) => choose(e.target.value)}>
              <option value="">独立分析</option>
              {works.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title}
                </option>
              ))}
            </select>
          </label>
          <button
            className="button"
            disabled={!url}
            onClick={() => {
              start(true);
              show(false);
              save(false);
              write('');
            }}
          >
            隐藏资料 · 开始辨认
          </button>
        </div>
      )}
      {url && <ScoreView url={url} pdf={file?.type === 'application/pdf'} />}
      {test && (
        <>
          <p>判断时期、作曲家与作品。列出记谱、编制、音高组织、节奏、织体或形式证据。</p>
          <textarea
            className="writer"
            value={answer}
            onChange={(e) => write(e.target.value)}
            aria-label="谱例分析"
          />
          <button className="button" onClick={() => show(true)}>
            查看自评要点
          </button>
          {open && (
            <>
              <p>
                {w?.title} · {w?.note} 请检查证据能否支持结论，并解释至少一个其他可能性。
              </p>
              {w && <Sources refs={w.refs} />}
              {clip && (
                <Link className="text-link" to={'/listening?qe=' + clip.qe}>
                  对照聆听 →
                </Link>
              )}
              <div className="controls">
                {w &&
                  !saved &&
                  ['Again', 'Hard', 'Good', 'Easy'].map((g, i) => (
                    <button
                      key={g}
                      className="button button-outline"
                      onClick={() => {
                        log({
                          id: crypto.randomUUID(),
                          ids: [w.id],
                          grade: g as 'Again' | 'Hard' | 'Good' | 'Easy',
                          item: 'private/' + w.id,
                          game: 'score',
                          at: Date.now(),
                          demo: demonstration(w),
                          seconds: 0,
                          points: [0, 40, 75, 100][i],
                        });
                        save(true);
                      }}
                    >
                      {g}
                    </button>
                  ))}
                <button className="plain" onClick={() => start(false)}>
                  重新设置
                </button>
              </div>
            </>
          )}
        </>
      )}
      {admin && <p>可在 Content Studio 导入带授权、署名和页码的 scores 包。私有文件不会随包上传。</p>}
    </details>
  );
}
