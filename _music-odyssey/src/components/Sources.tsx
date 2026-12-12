import { library } from '../data';
import type { Ref } from '../data/model';

export function Sources({ refs }: { refs: Ref[] }) {
  return <details className="sources">
    <summary>Sources · 来源</summary>
    {Array.from(new Map(refs.map(ref => [JSON.stringify(ref),ref])).values()).map((ref,i) => {
      const source = library.sources.find(entry => entry.id === ref.sourceId)!;
      return <p key={i}>
        {source.type === 'supplement' && '【补充知识】'}
        {source.url ? <a href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a> : source.title}
        {' · '}{[source.authors,source.edition,source.year,ref.chapter && 'Ch. '+ref.chapter,ref.section,
          ref.printPage && '印刷页 '+ref.printPage,ref.pdfPage && 'PDF 页序 '+ref.pdfPage,
          ref.slide && '幻灯片 '+ref.slide,ref.locator].filter(Boolean).join(' · ')}
      </p>;
    })}
  </details>;
}
