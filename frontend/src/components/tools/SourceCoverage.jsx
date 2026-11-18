export default function SourceCoverage({ content }) {
  const source=content?.source;
  if(!source) return null;
  const failed=source.failedPages || [];
  return <details className="document-library" open={failed.length>0}>
    <summary>{failed.length ? 'Partial result — some page groups failed' : 'Source coverage'}</summary>
    <p className="metric-detail">Selected PDF pages: {(source.pages || []).join(', ')}</p>
    {source.analyzedPages && <p className="metric-detail">Analysis returned for page groups: {source.analyzedPages.join(', ')}. This does not establish that every page or formula was readable.</p>}
    {failed.length>0 && <p className="error-text">Failed or skipped pages: {failed.join(', ')}. Use Retry incomplete in Recent generations to create a new result using completed analysis.</p>}
    {source.reportedUnreadablePages?.length>0 && <p className="card-review-flag">Aria reported unreadable pages: {source.reportedUnreadablePages.join(', ')}.</p>}
    <p className="metric-detail">{content.sourceCoverage || 'Source readings and citations need checking against your PDF.'}</p>
  </details>;
}
